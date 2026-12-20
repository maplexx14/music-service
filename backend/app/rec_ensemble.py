"""Singleton-рантайм ансамбля ранжирования (Этап 1: CatBoost + ModernRecRanker ONNX).

Загрузка моделей выполняется ОДИН раз при старте бэкенда / flow-warmer:
- ``catboost_ranker.cbm`` (``thread_count=2``)
- ``modern_rec_ranker.onnx`` (``intra_op_num_threads=2``, ``inter_op_num_threads=1``)
- ``modern_rec_ranker_meta.json`` (``QuantileTransformer``, ``cat_maps``, ``prior``)
с одним холостым прогоном (warmup) на фиктивном батче.

Инференс на запросе работает батчем по всем 100–200 кандидатам:
1. Один Redis pipeline забирает ``rec:user:{id}``, ``rec:sess:{sess_key}`` и
   ``HMGET rec:item_stats ...``.
2. ``QuantileNormalizer`` (из JSON) → один вызов ONNX + один вызов CatBoost.
3. Итоговый скор — Rank Averaging: ``0.70 * r_cb + 0.30 * r_nn``.
"""
from __future__ import annotations

from dataclasses import dataclass
import json
import logging
import os
from pathlib import Path
import threading
import time
from typing import Any, Mapping, Optional, Sequence

import numpy as np

from app.rec_features import (
    BIN_COLS,
    CAT_COLS,
    CATBOOST_FEATURE_NAMES,
    CONT_COLS,
    GLOBAL_PRIOR_DEFAULT,
    QuantileNormalizer,
    canonical_item_key,
    extract_candidate_features,
    rank_average_scores,
)
from app.rec_stats import fetch_batch_features_state

logger = logging.getLogger(__name__)

_DEFAULT_MODELS_DIR = Path(__file__).resolve().parents[1] / "models"
ENSEMBLE_CB_WEIGHT = float(os.getenv("REC_ENSEMBLE_CB_WEIGHT", "0.70"))
ENSEMBLE_NN_WEIGHT = float(os.getenv("REC_ENSEMBLE_NN_WEIGHT", "0.30"))
ENSEMBLE_THREADS = max(1, int(os.getenv("REC_ENSEMBLE_THREADS", "2")))
_CB_CAT_INDICES = [33, 34, 35, 36]


@dataclass
class EnsembleBatchResult:
    """Результат батч-инференса для списка кандидатов (сохраняет порядок входа)."""

    scores: list[float]
    cb_scores: list[float]
    nn_scores: list[float]
    ua_prev_cnt: list[int]
    item_prev_cnt: list[int]
    elapsed_ms: float


class RecEnsembleRanker:
    """Потокобезопасный синглтон ансамбля CatBoost + ONNX ModernRecRanker."""

    def __init__(
        self,
        models_dir: Optional[Path] = None,
        *,
        threads: int = ENSEMBLE_THREADS,
        w_cb: float = ENSEMBLE_CB_WEIGHT,
        w_nn: float = ENSEMBLE_NN_WEIGHT,
    ) -> None:
        self.models_dir = Path(models_dir or os.getenv("REC_MODELS_DIR") or _DEFAULT_MODELS_DIR)
        self.threads = max(1, int(threads))
        self.w_cb = float(w_cb)
        self.w_nn = float(w_nn)

        self.meta: Optional[dict[str, Any]] = None
        self.qt: Optional[QuantileNormalizer] = None
        self.cb_model: Any = None
        self.ort_session: Any = None
        self.prior: float = GLOBAL_PRIOR_DEFAULT
        self.cont_cols: tuple[str, ...] = CONT_COLS
        self.bin_cols: tuple[str, ...] = BIN_COLS
        self.cat_cols: tuple[str, ...] = CAT_COLS
        self.cb_feature_names: tuple[str, ...] = CATBOOST_FEATURE_NAMES
        self.cb_cat_indices: list[int] = list(_CB_CAT_INDICES)
        self.cat_maps: dict[str, dict[str, int]] = {}
        self.ready: bool = False
        self._load_error: Optional[str] = None

    def load_and_warmup(self) -> bool:
        """Загружает артефакты один раз и выполняет 1 холостой прогон (warmup)."""
        started = time.perf_counter()
        cb_path = self.models_dir / "catboost_ranker.cbm"
        onnx_path = self.models_dir / "modern_rec_ranker.onnx"
        meta_path = self.models_dir / "modern_rec_ranker_meta.json"

        missing = [p.name for p in (cb_path, onnx_path, meta_path) if not p.is_file()]
        if missing:
            self._load_error = f"missing artifacts in {self.models_dir}: {', '.join(missing)}"
            logger.warning("rec_ensemble disabled: %s", self._load_error)
            self.ready = False
            return False

        try:
            from catboost import CatBoostClassifier
            import onnxruntime as ort
        except Exception as exc:  # noqa: BLE001
            self._load_error = f"ML runtime unavailable: {exc}"
            logger.warning("rec_ensemble disabled: %s", self._load_error)
            self.ready = False
            return False

        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
            self.meta = meta
            self.cont_cols = tuple(meta.get("cont_cols") or CONT_COLS)
            self.bin_cols = tuple(meta.get("bin_cols") or BIN_COLS)
            self.cat_cols = tuple(meta.get("cat_cols") or CAT_COLS)
            self.prior = float(meta.get("prior", GLOBAL_PRIOR_DEFAULT))
            self.cat_maps = dict(meta.get("cat_maps") or {})
            self.qt = QuantileNormalizer.from_meta(meta)

            cb = CatBoostClassifier()
            cb.load_model(str(cb_path))
            raw_cb_names = [str(n) for n in (cb.feature_names_ or [])]
            if raw_cb_names and not all(n.isdigit() for n in raw_cb_names):
                self.cb_feature_names = tuple(raw_cb_names)
            elif "tt_score" in self.cont_cols:
                self.cb_feature_names = (
                    tuple(CATBOOST_FEATURE_NAMES[:33])
                    + ("tt_score",)
                    + tuple(CATBOOST_FEATURE_NAMES[33:])
                )
            else:
                self.cb_feature_names = CATBOOST_FEATURE_NAMES
            cb_cats = list(cb.get_cat_feature_indices())
            if cb_cats:
                self.cb_cat_indices = cb_cats
            self.cb_model = cb

            sess_opts = ort.SessionOptions()
            sess_opts.intra_op_num_threads = self.threads
            sess_opts.inter_op_num_threads = 1
            sess_opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
            self.ort_session = ort.InferenceSession(
                str(onnx_path),
                sess_options=sess_opts,
                providers=["CPUExecutionProvider"],
            )

            # Холостой прогон (warmup) на фиктивном батче из 8 кандидатов
            self._warmup(batch_size=8)
            self.ready = True
            self._load_error = None
            logger.info(
                "rec_ensemble loaded & warmed up in %.1f ms (threads=%d, dir=%s)",
                (time.perf_counter() - started) * 1000.0,
                self.threads,
                self.models_dir,
            )
            return True
        except Exception as exc:  # noqa: BLE001
            self._load_error = str(exc)
            logger.exception("rec_ensemble failed to load")
            self.ready = False
            return False

    def _warmup(self, batch_size: int = 8) -> None:
        dummy_rows = [
            extract_candidate_features(
                features_dict={"origin": "radio", "novel": True},
                artist="Warmup Artist",
                title="Warmup Track",
                genre="unknown",
                duration=180.0,
                source="ytmusic",
                surface="flow",
                hour=12.0,
                prior=self.prior,
            )
            for _ in range(batch_size)
        ]
        self._predict_feature_rows(dummy_rows)

    def _encode_cat_value(self, col: str, val: str) -> int:
        cmap = self.cat_maps.get(col) or {}
        if val in cmap:
            return int(cmap[val])
        if "unknown" in cmap:
            return int(cmap["unknown"])
        return 0

    def _predict_feature_rows(
        self, rows: Sequence[Mapping[str, Any]]
    ) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Один батч-вызов QuantileTransformer → ONNX + один батч-вызов CatBoost → Rank Averaging."""
        from catboost import Pool

        n = len(rows)
        if n == 0:
            empty = np.empty(0, dtype=np.float64)
            return empty, empty, empty

        # 1. Матрицы для ModernRecRanker ONNX
        x_cont_raw = np.empty((n, len(self.cont_cols)), dtype=np.float64)
        for j, col in enumerate(self.cont_cols):
            for i, row in enumerate(rows):
                x_cont_raw[i, j] = float(row.get(col, 0.0))

        x_cont = self.qt.transform(x_cont_raw)  # float32 (N, 27)

        x_bin = np.empty((n, len(self.bin_cols)), dtype=np.float32)
        for j, col in enumerate(self.bin_cols):
            for i, row in enumerate(rows):
                x_bin[i, j] = float(row.get(col, 0.0))

        x_cat = np.empty((n, len(self.cat_cols)), dtype=np.int64)
        for j, col in enumerate(self.cat_cols):
            for i, row in enumerate(rows):
                x_cat[i, j] = self._encode_cat_value(col, str(row.get(col) or "unknown"))

        # Один батч-вызов ONNX
        nn_logits = self.ort_session.run(
            None,
            {"x_cont": x_cont, "x_bin": x_bin, "x_cat": x_cat},
        )[0].reshape(-1).astype(np.float64)

        # 2. Один батч-вызов CatBoost (по точному порядку cb_feature_names)
        cat_set = set(self.cb_cat_indices)
        cb_data = [
            [
                str(row.get(fname) or "unknown") if idx in cat_set else float(row.get(fname, 0.0))
                for idx, fname in enumerate(self.cb_feature_names)
            ]
            for row in rows
        ]
        pool = Pool(cb_data, cat_features=self.cb_cat_indices)
        cb_probs = np.asarray(
            self.cb_model.predict_proba(pool, thread_count=self.threads),
            dtype=np.float64,
        )[:, 1]

        # 3. Rank Averaging: 0.70 * r_cb + 0.30 * r_nn
        ens = rank_average_scores(cb_probs, nn_logits, w_cb=self.w_cb, w_nn=self.w_nn)
        return ens, cb_probs, nn_logits

    def score_candidates_batch(
        self,
        *,
        user_id: str,
        candidates: Sequence[Mapping[str, Any]],
        surface: str = "flow",
        hour: float = 12.0,
        session_id: Optional[str] = None,
        now_ts: Optional[float] = None,
        db=None,
        redis_client=None,
    ) -> Optional[EnsembleBatchResult]:
        """Оценивает батч из 100–200 кандидатов за 1 Redis pipeline + 1 вызов ONNX + 1 вызов CatBoost.

        Каждый элемент ``candidates`` — dict с полями:
        ``track_id``, ``source``, ``external_id``, ``artist``, ``title``,
        ``genre``, ``duration``, ``features`` (словарь с ``components``, ``origin``, ``novel``, ``hit``, ...).
        """
        if not self.ready or not candidates:
            return None

        started = time.perf_counter()
        item_keys = [
            canonical_item_key(
                track_id=c.get("track_id"),
                source=c.get("source"),
                external_id=c.get("external_id"),
                artist=c.get("artist"),
                title=c.get("title"),
            )
            for c in candidates
        ]

        # 1 сетевой round-trip в Redis на всех 100–200 кандидатов
        user_profile, sess_step, sess_dt, item_pairs = fetch_batch_features_state(
            user_id,
            item_keys,
            session_id=session_id,
            now_ts=now_ts,
            db=db,
            client=redis_client,
        )

        rows = []
        raw_ua_counts: list[int] = []
        raw_item_counts: list[int] = []
        for cand, (i_cnt, i_pos) in zip(candidates, item_pairs):
            feat_row = extract_candidate_features(
                features_dict=cand.get("features"),
                artist=cand.get("artist"),
                title=cand.get("title"),
                genre=cand.get("genre"),
                duration=cand.get("duration"),
                source=cand.get("source"),
                surface=surface,
                position=float(cand.get("position") or 0.0),
                hour=hour,
                sess_step=sess_step,
                sess_dt=sess_dt,
                user_profile=user_profile,
                item_cnt=i_cnt,
                item_pos_sum=i_pos,
                prior=self.prior,
                tt_score=float(cand.get("tt_score") or 0.0),
            )
            raw_ua_counts.append(int(feat_row["_raw_ua_prev_cnt"]))
            raw_item_counts.append(int(feat_row["_raw_item_prev_cnt"]))
            rows.append(feat_row)

        ens, cb_probs, nn_logits = self._predict_feature_rows(rows)
        elapsed_ms = (time.perf_counter() - started) * 1000.0
        return EnsembleBatchResult(
            scores=ens.tolist(),
            cb_scores=cb_probs.tolist(),
            nn_scores=nn_logits.tolist(),
            ua_prev_cnt=raw_ua_counts,
            item_prev_cnt=raw_item_counts,
            elapsed_ms=elapsed_ms,
        )


_singleton_lock = threading.Lock()
_singleton_instance: Optional[RecEnsembleRanker] = None


def init_ensemble(models_dir: Optional[Path] = None, *, force: bool = False) -> RecEnsembleRanker:
    """Инициализирует (или возвращает) Singleton-ансамбль с warmup."""
    global _singleton_instance
    with _singleton_lock:
        if _singleton_instance is None or force:
            inst = RecEnsembleRanker(models_dir=models_dir)
            if os.getenv("REC_ENSEMBLE_DISABLED", "").lower() not in ("1", "true", "yes"):
                inst.load_and_warmup()
            _singleton_instance = inst
        return _singleton_instance


def get_ensemble() -> Optional[RecEnsembleRanker]:
    """Возвращает готовый Singleton-ансамбль (или None, если модели не загружены)."""
    if _singleton_instance is not None and _singleton_instance.ready:
        return _singleton_instance
    return None
