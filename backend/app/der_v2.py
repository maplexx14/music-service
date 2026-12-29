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
import math
from pathlib import Path
import re
import threading
from typing import Any, Optional, Sequence

import numpy as np

from app.rec_features import (
    canonical_artist_key,
    canonical_item_key,
    canonical_origin_key,
    parse_counter_pair,
)

logger = logging.getLogger(__name__)

_DEFAULT_DER_V2_DIR = Path(__file__).resolve().parents[1] / "models" / "der_v2"
_JUNK_VERSION_RE = re.compile(
    r"(?:\b(?:acoustic\s+live|live\s+version|live\s+at|live\s+from|dublin\s+live|"
    r"slowed|reverb|sped\s+up|nightcore|8d\s+audio|karaoke|instrumental|"
    r"orchestral\s+version|stripped\s+back|piano\s+version|guitar\s+version|"
    r"music\s+box|lullaby\s+version|tribute\s+to|cover\s+by|original\s+by|"
    r"the\s+voice|mashup|parody|кавер|перепевка|unplugged|tiny\s+desk|live\s+session)\b"
    r"|\(\s*live\s*\)|\[\s*live\s*\])",
    re.IGNORECASE,
)

DER_V2_FEATURES: list[str] = [
    "flow_score_z",
    "c_affinity",
    "c_content",
    "c_popularity",
    "c_freshness",
    "c_source",
    "c_context",
    "c_population",
    "c_repeat",
    "c_origin",
    "c_language",
    "c_hits",
    "proximity",
    "duration_log",
    "novel",
    "hit_state",
    "is_junk_version",
    "fresh_cluster",
    "origin",
    "script",
    "ua_prev_cnt",
    "ua_prev_rate",
    "ua_fast_skip_cnt",
    "uo_prev_rate",
    "user_script_rate",
    "item_pop_quality_loo",
    "audio_sim_pos_z",
    "audio_sim_neg",
    "audio_sim_prev_z",
]
DER_V2_CAT_FEATURES: list[str] = ["origin", "script"]
DER_V2_CAT_IDX: list[int] = [DER_V2_FEATURES.index(c) for c in DER_V2_CAT_FEATURES]


@dataclass
class DERV2BatchResult:
    scores: list[float]
    ranker_scores: list[float]
    hazard_probs: list[float]
    ua_prev_cnt: list[int]
    item_prev_cnt: list[int]
    audio_hits: list[bool]


class DERV2Service:
    """In-memory инференс DER v2 (Residual YetiRank + Hazard)."""

    def __init__(self, model_dir: Optional[Path] = None) -> None:
        self.model_dir = Path(model_dir) if model_dir is not None else _DEFAULT_DER_V2_DIR
        self.ready = False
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
            if meta_path.is_file():
                meta = json.loads(meta_path.read_text(encoding="utf-8"))
                beta = float(meta.get("beta", beta))
                gamma = float(meta.get("gamma", gamma))
                version = str(meta.get("version", version))
            with self._lock:
                self._ranker = ranker
                self._hazard = hazard
                self.beta = beta
                self.gamma = gamma
                self.version = version
                self.ready = True
            logger.info("der_v2 loaded (%s, beta=%.2f, gamma=%.2f) from %s", version, beta, gamma, self.model_dir)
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

        fs_arr = np.asarray(flow_scores, dtype=np.float32)
        mu = float(fs_arr.mean())
        sd = max(float(fs_arr.std()), 0.25)
        flow_z_arr = (fs_arr - mu) / sd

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
                audio_scores = audio_svc.score_candidates_audio_centered(
                    user_id, item_keys, redis_client=redis_client
                )
            except Exception:  # noqa: BLE001
                logger.warning("der_v2 audio scoring failed user=%s", user_id, exc_info=True)

        prior = 0.35
        rows: list[list[Any]] = []
        ua_cnts: list[int] = []
        item_cnts: list[int] = []
        audio_hits: list[bool] = []

        for idx, c in enumerate(candidates):
            fdict = c.get("features") or {}
            comps = fdict.get("components") or {}
            ik = item_keys[idx]
            ak = artist_keys[idx]
            orig = origins[idx]
            script = str(fdict.get("script") or "other").strip().lower() or "other"
            dur = float(c.get("duration") or 0.0)
            raw_hit = fdict.get("hit")
            hit_state = 1.0 if raw_hit is True else (-1.0 if raw_hit is False else 0.0)
            is_junk = 1.0 if _JUNK_VERSION_RE.search(str(c.get("title") or "")) else 0.0
            is_novel = 1.0 if fdict.get("novel") else 0.0
            fresh_cl = 1.0 if fdict.get("fresh_cluster") else 0.0

            ua_cnt, ua_pos = ua_map.get(ak, (0, 0.0))
            ua_rate = (ua_pos + 3.0 * prior) / (ua_cnt + 3.0)
            ua_fskip = ua_fskip_map.get(ak, 0.0)
            uo_cnt, uo_pos = uo_map.get(orig, (0, 0.0))
            uo_rate = (uo_pos + 5.0 * prior) / (uo_cnt + 5.0)
            us_cnt, us_pos = us_map.get(script, (0, 0.0))
            us_rate = (us_pos + 5.0 * prior) / (us_cnt + 5.0)
            it_cnt, it_pos = item_map.get(ik, (0, 0.0))
            item_pop = (it_pos + 4.0 * prior) / (it_cnt + 4.0) if it_cnt > 0 else math.nan

            a_pos, a_neg, a_prev, a_hit = audio_scores.get(ik, (0.0, 0.0, 0.0, False))

            ua_cnts.append(int(ua_cnt))
            item_cnts.append(int(it_cnt))
            audio_hits.append(bool(a_hit))

            rows.append(
                [
                    float(flow_z_arr[idx]),
                    float(comps.get("affinity") or 0.0),
                    float(comps.get("content") or 0.0),
                    float(comps.get("popularity") or 0.0),
                    float(comps.get("freshness") or 0.0),
                    float(comps.get("source") or 0.0),
                    float(comps.get("context") or 0.0),
                    float(comps.get("population") or 0.0),
                    float(comps.get("repeat") or 0.0),
                    float(comps.get("origin") or 0.0),
                    float(comps.get("language") or 0.0),
                    float(comps.get("hits") or 0.0),
                    float(fdict.get("proximity") or 0.0),
                    math.log1p(dur) if dur > 0.0 else math.nan,
                    is_novel,
                    hit_state,
                    is_junk,
                    fresh_cl,
                    orig,
                    script,
                    math.log1p(float(ua_cnt)),
                    ua_rate,
                    math.log1p(max(0.0, float(ua_fskip))),
                    uo_rate,
                    us_rate,
                    item_pop,
                    a_pos,
                    a_neg,
                    a_prev,
                ]
            )

        pool = Pool(data=rows, cat_features=DER_V2_CAT_IDX)
        with self._lock:
            r_pred = np.asarray(self._ranker.predict(pool), dtype=np.float32)
            p_haz = np.asarray(self._hazard.predict_proba(pool)[:, 1], dtype=np.float32)
            beta = self.beta
            gamma = self.gamma

        r_z = (r_pred - float(r_pred.mean())) / max(float(r_pred.std()), 0.25)
        r_z = np.clip(r_z, -2.5, 2.5)
        final_scores = flow_z_arr + beta * r_z - gamma * np.maximum(0.0, p_haz - 0.35)
        return DERV2BatchResult(
            scores=[float(x) for x in final_scores],
            ranker_scores=[float(x) for x in r_z],
            hazard_probs=[float(x) for x in p_haz],
            ua_prev_cnt=ua_cnts,
            item_prev_cnt=item_cnts,
            audio_hits=audio_hits,
        )


_SINGLETON: Optional[DERV2Service] = None


def init_der_v2(model_dir: Optional[Path] = None, *, force: bool = False) -> Optional[DERV2Service]:
    global _SINGLETON
    if _SINGLETON is not None and not force:
        return _SINGLETON if _SINGLETON.ready else None
    svc = DERV2Service(model_dir=model_dir)
    svc.load()
    _SINGLETON = svc
    return svc if svc.ready else None


def get_der_v2() -> Optional[DERV2Service]:
    return _SINGLETON if (_SINGLETON is not None and _SINGLETON.ready) else None
