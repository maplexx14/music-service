"""DER v2 — Residual Pairwise CatBoost Ranker (YetiRank) + Hazard Head (Этап C).

Исправляет ошибки DER v1 (переобучение на ID/founder и ложный буст от tt_score):
- Предсказывает поправку поверх нормализованного ``_flow_score`` (``flow_score_z``),
  а не заменяет его с нуля.
- Использует 128-мерные CLAP аудио-признаки с нейтральным центрированием
  (отсутствие эмбеддинга == 0.0, чтобы не штрафовать свежие треки YT Music radio).
- Отдельная голова ``der_v2_hazard.cbm`` предсказывает ``P(dislike | fast_skip < 15%)``
  и мягко штрафует опасных кандидатов (``-gamma * max(0, p_hazard - 0.35)``).
"""
from __future__ import annotations

from dataclasses import dataclass
import json
import logging
import os
from pathlib import Path
import threading
from typing import Any, Optional, Sequence

import numpy as np

from app import genre_policy
from app.der_v2_features import (
    DER_V2_CAT_FEATURES as DER_V2_CAT_FEATURES,
    DER_V2_CAT_IDX,
    DER_V2_FEATURES as DER_V2_FEATURES,
    _JUNK_VERSION_RE as _JUNK_VERSION_RE,
    feature_row,
    normalize_batch,
    score_batch,
)
from app.rec_features import (
    canonical_artist_key,
    canonical_item_key,
    canonical_origin_key,
    parse_counter_pair,
)

logger = logging.getLogger(__name__)

_DEFAULT_DER_V2_DIR = Path(__file__).resolve().parents[1] / "models" / "der_v2"


@dataclass
class DERV2BatchResult:
    scores: list[float]
    ranker_scores: list[float]
    hazard_probs: list[float]
    ua_prev_cnt: list[int]
    item_prev_cnt: list[int]
    audio_hits: list[bool]
    feature_rows: list[list[Any]]
    shadow: Optional[list[dict]] = None


class DERV2Service:
    """In-memory инференс DER v2 (Residual YetiRank + Hazard)."""

    def __init__(self, model_dir: Optional[Path] = None) -> None:
        self.model_dir = Path(model_dir) if model_dir is not None else _DEFAULT_DER_V2_DIR
        self.ready = False
        self.with_genres = False
        self.unwhitened_audio = False
        self.shadow = None
        self.version = "der-v2"
        self.beta = 0.35
        self.gamma = 1.0
        self._ranker = None
        self._hazard = None
        self._lock = threading.Lock()

    def load(self) -> bool:
        ranker_path = self.model_dir / "der_v2_ranker.cbm"
        hazard_path = self.model_dir / "der_v2_hazard.cbm"
        meta_path = self.model_dir / "der_v2_meta.json"
        if not ranker_path.is_file() or not hazard_path.is_file():
            logger.info("der_v2: model files not found in %s (inactive)", self.model_dir)
            return False
        try:
            from catboost import CatBoostClassifier, CatBoostRanker

            ranker = CatBoostRanker()
            ranker.load_model(str(ranker_path))
            hazard = CatBoostClassifier()
            hazard.load_model(str(hazard_path))
            beta = 0.35
            gamma = 1.0
            version = "der-v2-residual-pairwise-hazard"
            unwhitened_audio = False
            if meta_path.is_file():
                meta = json.loads(meta_path.read_text(encoding="utf-8"))
                beta = float(meta.get("beta", beta))
                gamma = float(meta.get("gamma", gamma))
                version = str(meta.get("version", version))
                unwhitened_audio = bool(meta.get("unwhitened_audio", False))
            if (ranker.feature_names_ != hazard.feature_names_ or
                    ranker.feature_names_ not in (DER_V2_FEATURES, DER_V2_FEATURES + genre_policy.FEATURES)):
                raise ValueError("Incompatible DER feature schema")
            with self._lock:
                self.with_genres = ranker.feature_names_ != DER_V2_FEATURES
                self.unwhitened_audio = unwhitened_audio
                self._ranker = ranker
                self._hazard = hazard
                self.beta = beta
                self.gamma = gamma
                self.version = version
                self.ready = True
            logger.info(
                "der_v2 loaded (%s, beta=%.2f, gamma=%.2f, unwhitened_audio=%s) from %s",
                version, beta, gamma, unwhitened_audio, self.model_dir,
            )
            return True
        except Exception:  # noqa: BLE001
            logger.warning("der_v2 load failed from %s", self.model_dir, exc_info=True)
            return False

    def score_candidates_batch(
        self,
        *,
        user_id: str,
        candidates: Sequence[dict[str, Any]],
        flow_scores: Sequence[float],
        audio_svc=None,
        db=None,
        redis_client=None,
    ) -> Optional[DERV2BatchResult]:
        if not self.ready or self._ranker is None or self._hazard is None or not candidates:
            return None
        n = len(candidates)
        if len(flow_scores) != n:
            return None

        from catboost import Pool

        flow_z_arr = normalize_batch(flow_scores)

        # Собираем ключи для пакетного чтения счётчиков из Redis и 128d CLAP
        item_keys: list[str] = []
        artist_keys: list[str] = []
        origins: list[str] = []
        for c in candidates:
            fdict = c.get("features") or {}
            ik = canonical_item_key(
                track_id=c.get("track_id"),
                source=c.get("source"),
                external_id=c.get("external_id"),
                artist=c.get("artist"),
                title=c.get("title"),
            )
            ak = canonical_artist_key(c.get("artist"))
            orig = canonical_origin_key(fdict.get("origin"), c.get("source"))
            item_keys.append(ik)
            artist_keys.append(ak)
            origins.append(orig)

        ua_map: dict[str, tuple[int, float]] = {}
        uo_map: dict[str, tuple[int, float]] = {}
        us_map: dict[str, tuple[int, float]] = {}
        ua_fskip_map: dict[str, float] = {}
        item_map: dict[str, tuple[int, float]] = {}
        try:
            from app.rec_stats import fetch_batch_features_state

            uniq_ik = list(dict.fromkeys(item_keys))
            u_prof, _sess_step, _sess_dt, item_pairs = fetch_batch_features_state(
                user_id, uniq_ik, db=db, client=redis_client
            )
            if isinstance(u_prof, dict):
                for ak, raw_v in (u_prof.get("ua") or {}).items():
                    ua_map[str(ak)] = parse_counter_pair(raw_v)
                for orig_k, raw_v in (u_prof.get("uo") or {}).items():
                    uo_map[str(orig_k)] = parse_counter_pair(raw_v)
                for scr_k, raw_v in (u_prof.get("us") or {}).items():
                    us_map[str(scr_k)] = parse_counter_pair(raw_v)
                for ak, raw_v in (u_prof.get("ua_fskip") or {}).items():
                    try:
                        ua_fskip_map[str(ak)] = max(0.0, float(raw_v))
                    except (TypeError, ValueError):
                        continue
            for ik, pair in zip(uniq_ik, item_pairs):
                item_map[ik] = pair
        except Exception:  # noqa: BLE001
            logger.warning("der_v2 fetch_batch_features_state failed user=%s", user_id, exc_info=True)

        audio_scores: dict[str, tuple[float, float, float, bool]] = {}
        if audio_svc is not None and getattr(audio_svc, "ready", False):
            try:
                try:
                    audio_scores = audio_svc.score_candidates_audio_centered(
                        user_id, item_keys, redis_client=redis_client, unwhitened=self.unwhitened_audio
                    )
                except TypeError:
                    audio_scores = audio_svc.score_candidates_audio_centered(
                        user_id, item_keys, redis_client=redis_client
                    )
            except Exception:  # noqa: BLE001
                logger.warning("der_v2 audio scoring failed user=%s", user_id, exc_info=True)

        rows: list[list[Any]] = []
        ua_cnts: list[int] = []
        item_cnts: list[int] = []
        audio_hits: list[bool] = []

        for idx, c in enumerate(candidates):
            fdict = c.get("features") or {}
            ik = item_keys[idx]
            ak = artist_keys[idx]
            orig = origins[idx]
            script = str(fdict.get("script") or "other").strip().lower() or "other"
            artist_stats = ua_map.get(ak, (0, 0.0))
            item_stats = item_map.get(ik, (0, 0.0))
            audio = audio_scores.get(ik, (0.0, 0.0, 0.0, False))
            ua_cnts.append(int(artist_stats[0]))
            item_cnts.append(int(item_stats[0]))
            audio_hits.append(bool(audio[3]))
            rows.append(feature_row(
                c, flow_z_arr[idx], origin=orig, script=script,
                artist_stats=artist_stats, fast_skips=ua_fskip_map.get(ak, 0.0),
                origin_stats=uo_map.get(orig, (0, 0.0)), script_stats=us_map.get(script, (0, 0.0)),
                item_stats=item_stats, audio=audio,
            ))

        with self._lock:
            inputs = rows
            if self.with_genres:
                inputs = [row + ((c.get("features") or {}).get("style_inputs") or [0.] * len(genre_policy.FEATURES))
                          for row, c in zip(rows, candidates)]
            pool = Pool(data=inputs, cat_features=DER_V2_CAT_IDX)
            r_pred = np.asarray(self._ranker.predict(pool), dtype=np.float32)
            p_haz = np.asarray(self._hazard.predict_proba(pool)[:, 1], dtype=np.float32)
            beta = self.beta
            gamma = self.gamma

        final_scores, r_z = score_batch(flow_z_arr, r_pred, p_haz, beta=beta, gamma=gamma)
        return DERV2BatchResult(
            scores=[float(x) for x in final_scores],
            ranker_scores=[float(x) for x in r_z],
            hazard_probs=[float(x) for x in p_haz],
            ua_prev_cnt=ua_cnts,
            item_prev_cnt=item_cnts,
            audio_hits=audio_hits,
            feature_rows=rows,
            shadow=self._shadow_scores(
                rows,
                candidates,
                flow_z_arr,
                audio_svc=audio_svc,
                user_id=user_id,
                item_keys=item_keys,
                redis_client=redis_client,
            ),
        )


    def _shadow_scores(
        self,
        rows,
        candidates,
        flow_z,
        *,
        audio_svc=None,
        user_id=None,
        item_keys=None,
        redis_client=None,
    ):
        model = self.shadow
        if model is None:
            return None
        try:
            from catboost import Pool
            base_rows = rows
            if (
                model.unwhitened_audio != self.unwhitened_audio
                and audio_svc is not None
                and getattr(audio_svc, "ready", False)
                and user_id
                and item_keys
            ):
                try:
                    shadow_audio = audio_svc.score_candidates_audio_centered(
                        user_id, item_keys, redis_client=redis_client, unwhitened=model.unwhitened_audio
                    )
                    base_rows = [
                        row[:-3] + list(shadow_audio.get(ik, (0.0, 0.0, 0.0))[:3])
                        for row, ik in zip(rows, item_keys)
                    ]
                except Exception:  # noqa: BLE001
                    base_rows = rows
            features = [row + c["features"]["style_inputs"] for row, c in zip(base_rows, candidates)]
            data = Pool(features, cat_features=DER_V2_CAT_IDX, thread_count=1)
            raw = model._ranker.predict(data, thread_count=1)
            risk = model._hazard.predict_proba(data, thread_count=1)[:, 1]
            scores, residual = score_batch(flow_z, raw, risk, beta=model.beta, gamma=model.gamma)
            if not np.isfinite(scores).all() or not np.isfinite(risk).all():
                raise ValueError("Non-finite shadow score")
            positions = np.argsort(np.argsort(-scores, kind="stable"))
            return [dict(version=model.version, score=float(s), ranker=float(r),
                         hazard=float(p), position=int(i))
                    for s, r, p, i in zip(scores, residual, risk, positions)]
        except Exception:
            logger.warning("genre shadow failed", exc_info=True)
            return None


_SINGLETON: Optional[DERV2Service] = None


def init_der_v2(model_dir: Optional[Path] = None, *, force: bool = False) -> Optional[DERV2Service]:
    global _SINGLETON
    if _SINGLETON is not None and not force:
        return _SINGLETON if _SINGLETON.ready else None
    svc = DERV2Service(model_dir=model_dir)
    svc.load()
    shadow_path = os.getenv("BOLT_GENRE_SHADOW_DIR")
    if svc.ready and not svc.with_genres and shadow_path:
        candidate = DERV2Service(Path(shadow_path))
        if candidate.load() and candidate.with_genres:
            svc.shadow = candidate
            logger.info("genre shadow enabled: %s", candidate.version)
        else:
            logger.error("genre shadow unavailable")
    _SINGLETON = svc
    return svc if svc.ready else None


def get_der_v2() -> Optional[DERV2Service]:
    return _SINGLETON if (_SINGLETON is not None and _SINGLETON.ready) else None
