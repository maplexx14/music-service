"""Единый контракт 37 признаков и QuantileTransformer для ансамбля (Этап 1).

Точно соответствует артефактам:
- ``models/catboost_ranker.cbm`` (37 признаков, категориальные индексы [33, 34, 35, 36])
- ``models/modern_rec_ranker.onnx`` (входы ``x_cont (B, 27)``, ``x_bin (B, 6)``, ``x_cat (B, 4)``)
- ``models/modern_rec_ranker_meta.json`` (``cont_cols``, ``bin_cols``, ``cat_cols``,
  ``prior``, ``cat_maps``, ``qt_references``, ``qt_quantiles``, ``qt_bounds_eps``).
"""
from __future__ import annotations

import math
import re
from typing import Any, Mapping, Optional, Sequence

import numpy as np

from app.artist_utils import artist_key
from app.lang import script_of

# Порядок колонок точно совпадает с modern_rec_ranker_meta.json
CONT_COLS: tuple[str, ...] = (
    "c_affinity",
    "c_content",
    "c_popularity",
    "c_freshness",
    "c_source",
    "c_novelty",
    "c_context",
    "c_population",
    "c_discovery",
    "c_repeat",
    "c_origin",
    "c_language",
    "proximity",
    "position",
    "duration",
    "hour",
    "u_prev_cnt",
    "u_prev_rate",
    "ua_prev_cnt",
    "ua_prev_rate",
    "uo_prev_rate",
    "item_prev_cnt",
    "item_prev_rate",
    "ug_prev_cnt",
    "ug_prev_rate",
    "sess_log_dt",
    "sess_step",
)

BIN_COLS: tuple[str, ...] = (
    "novel",
    "hit",
    "fresh_cluster",
    "relaxed",
    "prev_target_1",
    "prev_target_2",
)

CAT_COLS: tuple[str, ...] = (
    "origin",
    "surface",
    "genre",
    "script",
)

# Точный порядок 37 признаков в catboost_ranker.cbm (cat_feature_indices = [33, 34, 35, 36])
CATBOOST_FEATURE_NAMES: tuple[str, ...] = (
    "c_affinity",
    "c_content",
    "c_popularity",
    "c_freshness",
    "c_source",
    "c_novelty",
    "c_context",
    "c_population",
    "c_discovery",
    "c_repeat",
    "c_origin",
    "c_language",
    "novel",
    "hit",
    "fresh_cluster",
    "relaxed",
    "proximity",
    "position",
    "duration",
    "hour",
    "u_prev_cnt",
    "u_prev_rate",
    "ua_prev_cnt",
    "ua_prev_rate",
    "uo_prev_rate",
    "item_prev_cnt",
    "item_prev_rate",
    "ug_prev_cnt",
    "ug_prev_rate",
    "prev_target_1",
    "prev_target_2",
    "sess_log_dt",
    "sess_step",
    "origin",
    "surface",
    "genre",
    "script",
)

NUM_FEATURES = len(CATBOOST_FEATURE_NAMES)  # 37
SESSION_TTL_SECONDS = 7200  # 2 часа
RECENT_POS_MAXLEN = 20
RECENT_NEG_MAXLEN = 8
RECENT_NEG_TTL = SESSION_TTL_SECONDS
USER_PROFILE_TTL = 30 * 24 * 3600
OUTCOME_TRACKER_TTL = 24 * 3600

# Точные параметры сглаживания из modern_rec_ranker_meta.json
GLOBAL_PRIOR_DEFAULT = 0.3058632016181946
SMOOTH_M = 5.0

_COLLAB_SPLIT = re.compile(
    r"\s*,\s*|\s+(?:&|x|vs\.?|feat\.?|ft\.?)\s+", re.IGNORECASE
)


def canonical_artist_key(artist: Optional[str]) -> str:
    """Первичный ключ артиста (совпадает с diversity.primary_artist_key)."""
    primary = _COLLAB_SPLIT.split((artist or "").strip(), 1)[0].strip()
    return artist_key(primary) or "unknown"


def canonical_item_key(
    *,
    track_id: Optional[str] = None,
    source: Optional[str] = None,
    external_id: Optional[str] = None,
    artist: Optional[str] = None,
    title: Optional[str] = None,
) -> str:
    """Стабильный ключ трека до и после материализации в tracks."""
    src = (source or "").strip().lower()
    ext = (external_id or "").strip()
    if src and ext and src != "local":
        return f"{src}:{ext}"
    tid = (str(track_id) if track_id is not None else "").strip()
    if tid:
        return f"local:{tid}"
    if src and ext:
        return f"{src}:{ext}"
    a_key = artist_key(artist or "")
    t_key = re.sub(r"\s+", " ", (title or "").strip().lower())
    if a_key or t_key:
        return f"norm:{a_key}:{t_key}"
    return "unknown"


def canonical_origin_key(origin: Optional[str], source: Optional[str] = None) -> str:
    orig = (origin or "").strip().lower()
    if orig:
        return orig
    src = (source or "").strip().lower()
    return src if src else "unknown"


def canonical_genre_key(genre: Optional[str]) -> str:
    """Сырое имя жанра (как в ``cat_maps['genre']``) или ``'unknown'``."""
    raw = (genre or "").strip()
    return raw if raw else "unknown"


def smoothed_rate(pos_sum: float, cnt: int | float, prior: float = GLOBAL_PRIOR_DEFAULT, m: float = SMOOTH_M) -> float:
    return float(pos_sum + m * prior) / float(cnt + m)


def empty_user_profile() -> dict[str, Any]:
    """Схема JSONB-поля ``rec_user_profile.data`` и ключа ``rec:user:{id}``."""
    return {
        "u": [0, 0.0],
        "ua": {},
        "uo": {},
        "ug": {},
        "us": {},
        "ua_fskip": {},
        "prev_target_1": -1.0,
        "prev_target_2": -1.0,
    }


def parse_counter_pair(value: Any) -> tuple[int, float]:
    if isinstance(value, (list, tuple)) and len(value) >= 2:
        try:
            return max(0, int(value[0])), max(0.0, float(value[1]))
        except (TypeError, ValueError):
            return 0, 0.0
    if isinstance(value, Mapping):
        try:
            return max(0, int(value.get("cnt", 0))), max(0.0, float(value.get("pos_sum", 0.0)))
        except (TypeError, ValueError):
            return 0, 0.0
    if isinstance(value, (bytes, str)):
        text = value.decode("utf-8", "ignore") if isinstance(value, bytes) else value
        if ":" in text:
            left, right = text.split(":", 1)
            try:
                return max(0, int(left)), max(0.0, float(right))
            except (TypeError, ValueError):
                return 0, 0.0
    return 0, 0.0


def extract_candidate_features(
    *,
    features_dict: Optional[Mapping[str, Any]],
    artist: Optional[str],
    title: Optional[str],
    genre: Optional[str] = None,
    duration: Optional[float] = None,
    source: Optional[str] = None,
    surface: str = "flow",
    position: float = 0.0,
    hour: float = 12.0,
    sess_step: int = 0,
    sess_dt: Optional[float] = None,
    user_profile: Optional[Mapping[str, Any]] = None,
    item_cnt: int = 0,
    item_pos_sum: float = 0.0,
    prior: float = GLOBAL_PRIOR_DEFAULT,
    tt_score: float = 0.0,
) -> dict[str, Any]:
    """Собирает словарь всех 37 признаков + сырые ``raw_ua_prev_cnt`` и ``raw_item_prev_cnt``."""
    fdict = features_dict if isinstance(features_dict, Mapping) else {}
    comps = fdict.get("components")
    comps = comps if isinstance(comps, Mapping) else {}

    origin = canonical_origin_key(fdict.get("origin"), source)
    art_key = canonical_artist_key(artist)
    gen_key = canonical_genre_key(genre)

    script = fdict.get("script")
    if not script:
        script = script_of(artist or "", title or "") or "unknown"
    if script not in ("cyr", "lat"):
        script = "unknown"

    surf = "library" if (surface or "").strip().lower() == "library" else "flow"

    prof = user_profile if isinstance(user_profile, Mapping) else {}
    u_cnt, u_pos = parse_counter_pair(prof.get("u"))
    u_rate = smoothed_rate(u_pos, u_cnt, prior, SMOOTH_M)

    ua_map = prof.get("ua") if isinstance(prof.get("ua"), Mapping) else {}
    ua_cnt, ua_pos = parse_counter_pair(ua_map.get(art_key))
    ua_rate = smoothed_rate(ua_pos, ua_cnt, prior, SMOOTH_M)

    uo_map = prof.get("uo") if isinstance(prof.get("uo"), Mapping) else {}
    uo_cnt, uo_pos = parse_counter_pair(uo_map.get(origin))
    uo_rate = smoothed_rate(uo_pos, uo_cnt, prior, SMOOTH_M)

    ug_map = prof.get("ug") if isinstance(prof.get("ug"), Mapping) else {}
    ug_cnt, ug_pos = parse_counter_pair(ug_map.get(gen_key))
    ug_rate = smoothed_rate(ug_pos, ug_cnt, prior, SMOOTH_M)

    i_cnt = max(0, int(item_cnt))
    i_pos = max(0.0, float(item_pos_sum))
    i_rate = smoothed_rate(i_pos, i_cnt, prior, SMOOTH_M)

    pt1 = prof.get("prev_target_1")
    pt2 = prof.get("prev_target_2")
    prev_t1 = float(pt1) if pt1 is not None and float(pt1) >= 0.0 else float(prior)
    prev_t2 = float(pt2) if pt2 is not None and float(pt2) >= 0.0 else float(prior)

    sess_log_dt = -1.0 if (sess_dt is None or sess_dt < 0.0) else math.log1p(float(sess_dt))
    sess_step_log = math.log1p(max(0, int(sess_step)))

    return {
        "c_affinity": float(comps.get("affinity") or 0.0),
        "c_content": float(comps.get("content") or 0.0),
        "c_popularity": float(comps.get("popularity") or 0.0),
        "c_freshness": float(comps.get("freshness") or 0.0),
        "c_source": float(comps.get("source") or 0.0),
        "c_novelty": float(comps.get("novelty") or 0.0),
        "c_context": float(comps.get("context") or 0.0),
        "c_population": float(comps.get("population") or 0.0),
        "c_discovery": float(comps.get("discovery") or 0.0),
        "c_repeat": float(comps.get("repeat") or 0.0),
        "c_origin": float(comps.get("origin") or 0.0),
        "c_language": float(comps.get("language") or 0.0),
        "proximity": float(fdict.get("proximity") or 0.0),
        "position": float(position or 0.0),
        "duration": max(0.0, float(duration or 0.0)),
        "hour": float(int(hour) % 24),
        "u_prev_cnt": math.log1p(u_cnt),
        "u_prev_rate": u_rate,
        "ua_prev_cnt": math.log1p(ua_cnt),
        "ua_prev_rate": ua_rate,
        "uo_prev_rate": uo_rate,
        "item_prev_cnt": math.log1p(i_cnt),
        "item_prev_rate": i_rate,
        "ug_prev_cnt": math.log1p(ug_cnt),
        "ug_prev_rate": ug_rate,
        "sess_log_dt": sess_log_dt,
        "sess_step": sess_step_log,
        "tt_score": float(tt_score or 0.0),
        "novel": 1.0 if fdict.get("novel") else 0.0,
        "hit": 1.0 if fdict.get("hit") is True else 0.0,
        "fresh_cluster": 1.0 if fdict.get("fresh_cluster") else 0.0,
        "relaxed": 1.0 if fdict.get("relaxed") else 0.0,
        "prev_target_1": prev_t1,
        "prev_target_2": prev_t2,
        "origin": origin,
        "surface": surf,
        "genre": gen_key,
        "script": script,
        # Сырые целочисленные счётчики для квоты новизны Этапа 2 (ua_prev_cnt == 0, item_prev_cnt == 0)
        "_raw_ua_prev_cnt": ua_cnt,
        "_raw_item_prev_cnt": i_cnt,
    }


# ─── Точное векторное применение QuantileTransformer из JSON без scikit-learn ───

_ACKLAM_A = (
    -3.969683028665376e01,
    2.209460984245205e02,
    -2.759285104469687e02,
    1.383577518672690e02,
    -3.066479806614716e01,
    2.506628277459239e00,
)
_ACKLAM_B = (
    -5.447609879822406e01,
    1.615858368580409e02,
    -1.556989798598866e02,
    6.680131188771972e01,
    -1.328068155288572e01,
)
_ACKLAM_C = (
    -7.784894002430293e-03,
    -3.223964580411365e-01,
    -2.400758277161838e00,
    -2.549732539343734e00,
    4.374664141464968e00,
    2.938163982698783e00,
)
_ACKLAM_D = (
    7.784695709041462e-03,
    3.224671290700398e-01,
    2.445134137142996e00,
    3.754408661907416e00,
)


def _ndtri(p: np.ndarray, eps: float = 1e-7) -> np.ndarray:
    """Векторизованный norm.ppf(p) в чистом numpy (точность < 1e-8 относительно scipy)."""
    p = np.clip(p, eps, 1.0 - eps)
    out = np.empty_like(p, dtype=np.float64)
    p_low = 0.02425
    p_high = 1.0 - p_low

    low_mask = p < p_low
    high_mask = p > p_high
    mid_mask = ~(low_mask | high_mask)

    if np.any(low_mask):
        q = np.sqrt(-2.0 * np.log(p[low_mask]))
        num = (((((_ACKLAM_C[0] * q + _ACKLAM_C[1]) * q + _ACKLAM_C[2]) * q + _ACKLAM_C[3]) * q + _ACKLAM_C[4]) * q + _ACKLAM_C[5])
        den = ((((_ACKLAM_D[0] * q + _ACKLAM_D[1]) * q + _ACKLAM_D[2]) * q + _ACKLAM_D[3]) * q + 1.0)
        out[low_mask] = num / den

    if np.any(mid_mask):
        q = p[mid_mask] - 0.5
        r = q * q
        num = (((((_ACKLAM_A[0] * r + _ACKLAM_A[1]) * r + _ACKLAM_A[2]) * r + _ACKLAM_A[3]) * r + _ACKLAM_A[4]) * r + _ACKLAM_A[5]) * q
        den = (((((_ACKLAM_B[0] * r + _ACKLAM_B[1]) * r + _ACKLAM_B[2]) * r + _ACKLAM_B[3]) * r + _ACKLAM_B[4]) * r + 1.0)
        out[mid_mask] = num / den

    if np.any(high_mask):
        q = np.sqrt(-2.0 * np.log(1.0 - p[high_mask]))
        num = (((((_ACKLAM_C[0] * q + _ACKLAM_C[1]) * q + _ACKLAM_C[2]) * q + _ACKLAM_C[3]) * q + _ACKLAM_C[4]) * q + _ACKLAM_C[5])
        den = ((((_ACKLAM_D[0] * q + _ACKLAM_D[1]) * q + _ACKLAM_D[2]) * q + _ACKLAM_D[3]) * q + 1.0)
        out[high_mask] = -(num / den)

    return out


class QuantileNormalizer:
    """Чистый numpy-рантайм для sklearn QuantileTransformer из modern_rec_ranker_meta.json."""

    def __init__(
        self,
        qt_quantiles: Sequence[Sequence[float]],
        qt_references: Sequence[float],
        bounds_eps: float = 1e-7,
    ) -> None:
        # В modern_rec_ranker_meta.json форма qt_quantiles = (n_cont_features, n_quantiles)
        self.quantiles = np.asarray(qt_quantiles, dtype=np.float64)
        self.references = np.asarray(qt_references, dtype=np.float64)
        self.rev_neg_quantiles = -self.quantiles[:, ::-1]
        self.rev_neg_references = -self.references[::-1]
        self.bounds_eps = float(bounds_eps)

    @classmethod
    def from_meta(cls, meta: Mapping[str, Any]) -> "QuantileNormalizer":
        return cls(
            qt_quantiles=meta["qt_quantiles"],
            qt_references=meta["qt_references"],
            bounds_eps=float(meta.get("qt_bounds_eps", 1e-7)),
        )

    def transform(self, x_cont: np.ndarray) -> np.ndarray:
        """Преобразует матрицу (N, 27) -> float32 (N, 27) идентично sklearn QuantileTransformer(normal)."""
        arr = np.asarray(x_cont, dtype=np.float64)
        if arr.ndim == 1:
            arr = arr.reshape(1, -1)
        arr = np.nan_to_num(arr, nan=0.0, posinf=0.0, neginf=0.0)
        n_rows, n_cols = arr.shape
        out = np.empty((n_rows, n_cols), dtype=np.float64)

        refs = self.references
        rev_refs = self.rev_neg_references
        eps = self.bounds_eps

        for col_idx in range(n_cols):
            col = arr[:, col_idx]
            q_col = self.quantiles[col_idx]
            lower_bound = q_col[0]
            upper_bound = q_col[-1]
            lower_mask = (col - eps) < lower_bound
            upper_mask = (col + eps) > upper_bound

            fwd = np.interp(col, q_col, refs)
            bwd = -np.interp(-col, self.rev_neg_quantiles[col_idx], rev_refs)
            u = 0.5 * (fwd + bwd)
            u = np.where(upper_mask, 1.0, u)
            u = np.where(lower_mask, 0.0, u)
            out[:, col_idx] = _ndtri(u, eps=eps)

        return out.astype(np.float32)


def rank_average_scores(
    cb_scores: np.ndarray,
    nn_scores: np.ndarray,
    w_cb: float = 0.70,
    w_nn: float = 0.30,
) -> np.ndarray:
    """Rank Averaging: ``0.70 * r_cb + 0.30 * r_nn`` в диапазоне [0, 1]."""
    cb = np.asarray(cb_scores, dtype=np.float64).reshape(-1)
    nn = np.asarray(nn_scores, dtype=np.float64).reshape(-1)
    n = cb.shape[0]
    if n == 0:
        return np.empty(0, dtype=np.float64)
    if n == 1:
        return np.array([0.5], dtype=np.float64)

    def _percentile_ranks(values: np.ndarray) -> np.ndarray:
        order = np.argsort(values, kind="mergesort")
        ranks = np.empty(n, dtype=np.float64)
        sorted_vals = values[order]
        idx = 0
        while idx < n:
            end = idx + 1
            while end < n and sorted_vals[end] == sorted_vals[idx]:
                end += 1
            avg_rank = 0.5 * (idx + (end - 1)) / float(n - 1)
            ranks[order[idx:end]] = avg_rank
            idx = end
        return ranks

    return w_cb * _percentile_ranks(cb) + w_nn * _percentile_ranks(nn)
