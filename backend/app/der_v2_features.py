"""Shared, database-independent DER v2 feature and scoring contract."""
from __future__ import annotations

import math
import re
from typing import Any, Callable, Iterable, Sequence

import numpy as np

from app.rec_features import smoothed_rate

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
    "item_pop_quality_loo",  # Legacy CBM name. Global item history strictly before the request.
    "audio_sim_pos_z",
    "audio_sim_neg",
    "audio_sim_prev_z",
]
DER_V2_CAT_FEATURES: list[str] = ["origin", "script"]
DER_V2_CAT_IDX: list[int] = [DER_V2_FEATURES.index(c) for c in DER_V2_CAT_FEATURES]


SNAPSHOT_KEY = "der_features_v1"
_COMPONENTS = [name[2:] for name in DER_V2_FEATURES if name.startswith("c_")]


def normalize_batch(scores: Sequence[float] | np.ndarray) -> np.ndarray:
    values = np.asarray(scores, dtype=np.float32)
    return (values - float(values.mean())) / max(float(values.std()), 0.25)


def score_batch(flow_z, ranker_raw, hazard, *, beta: float, gamma: float):
    """The normalization domain is one candidate batch, never a set of labelled rows."""
    residual = np.clip(normalize_batch(ranker_raw), -2.5, 2.5)
    penalty = gamma * np.maximum(0.0, np.asarray(hazard, np.float32) - 0.35)
    return np.asarray(flow_z, np.float32) + beta * residual - penalty, residual


def load_audio_embeddings_128d(
    npz_path,
    *,
    unwhiten_power: float = 0.75,
) -> tuple[list[str], np.ndarray, float, float, bool]:
    """Load 128d audio embeddings, softly un-whitening PCA tail amplification when present."""
    with np.load(str(npz_path), allow_pickle=True) as data:
        raw_keys = [str(k) for k in data["item_keys"]]
        mat = np.asarray(data["audio_embs"], dtype=np.float32)
        if mat.ndim != 2 or len(raw_keys) == 0 or mat.shape[0] != len(raw_keys):
            return [], np.zeros((0, 0), dtype=np.float32), 0.18, 0.14, False
        pca_proj = np.asarray(data["pca_proj"], dtype=np.float32) if "pca_proj" in data.files else None

    pos_center, neg_center, unwhitened = 0.18, 0.14, False
    if pca_proj is not None and pca_proj.ndim == 2 and pca_proj.shape[1] == mat.shape[1] and unwhiten_power > 0.0:
        col_norms = np.linalg.norm(pca_proj, axis=0)
        min_norm = float(np.min(col_norms))
        max_norm = float(np.max(col_norms))
        if min_norm > 1e-6 and (max_norm / min_norm) > 2.0:
            inv_scale = (1.0 / np.maximum(col_norms, 1e-6)) ** float(unwhiten_power)
            mat = mat * inv_scale[None, :]
            pos_center, neg_center, unwhitened = 0.44, 0.39, True

    norms = np.linalg.norm(mat, axis=1, keepdims=True)
    mat = np.divide(mat, np.maximum(norms, 1e-6)).astype(np.float32)
    return raw_keys, mat, pos_center, neg_center, unwhitened


def centered_audio(
    item_keys: Sequence[str],
    pos_keys: Iterable[str],
    neg_keys: Iterable[str],
    get_vector: Callable[[str], np.ndarray | None],
    *,
    pos_center: float = 0.18,
    neg_center: float = 0.14,
) -> dict[str, tuple[float, float, float, bool]]:
    pos_vecs = [v for ik in pos_keys if (v := get_vector(ik)) is not None][:15]
    if not pos_vecs:
        return {}
    p_mat = np.vstack(pos_vecs)
    prev_vec = pos_vecs[0]

    neg_vecs = [v for ik in neg_keys if (v := get_vector(ik)) is not None]
    neg_mat = np.vstack(neg_vecs) if neg_vecs else None

    out: dict[str, tuple[float, float, float, bool]] = {}
    for ik in dict.fromkeys(item_keys):
        v = get_vector(ik)
        if v is None:
            out[ik] = (0.0, 0.0, 0.0, False)
            continue
        a_pos = float(np.max(p_mat @ v)) - pos_center
        a_prev = float(np.dot(prev_vec, v))
        a_neg = (max(0.0, float(np.max(neg_mat @ v))) - neg_center) if neg_mat is not None else 0.0
        out[ik] = (a_pos, a_neg, a_prev, True)
    return out


def feature_row(
    candidate: dict[str, Any],
    flow_z: float,
    *,
    origin: str,
    script: str,
    artist_stats: Sequence[float],
    fast_skips: float,
    origin_stats: Sequence[float],
    script_stats: Sequence[float],
    item_stats: Sequence[float],
    audio: Sequence[float],
) -> list[Any]:
    features = candidate.get("features") or {}
    components = features.get("components") or {}
    hit = features.get("hit")
    duration = float(candidate.get("duration") or 0.0)

    def rate(pair: Sequence[float], smoothing: int) -> float:
        return smoothed_rate(pair[1], pair[0], prior=0.35, m=smoothing)

    return [
        float(flow_z),
        *(float(components.get(name) or 0.0) for name in _COMPONENTS),
        float(features.get("proximity") or 0.0),
        math.log1p(duration) if duration > 0 else math.nan,
        float(bool(features.get("novel"))),
        1.0 if hit is True else (-1.0 if hit is False else 0.0),
        float(bool(_JUNK_VERSION_RE.search(str(candidate.get("title") or "")))),
        float(bool(features.get("fresh_cluster"))),
        origin,
        script,
        math.log1p(artist_stats[0]),
        rate(artist_stats, 3),
        math.log1p(max(0.0, fast_skips)),
        rate(origin_stats, 5),
        rate(script_stats, 5),
        rate(item_stats, 4) if item_stats[0] > 0 else math.nan,
        *audio[:3],
    ]


def snapshot(row: list[Any]) -> list[Any]:
    """Only numeric inputs and two categories. No account IDs or later feedback."""
    return [v if isinstance(v, str) or math.isfinite(v) else None for v in row]


def read_snapshot(detail: dict[str, Any]) -> list[Any] | None:
    values = detail.get(SNAPSHOT_KEY)
    if not isinstance(values, list) or len(values) != len(DER_V2_FEATURES):
        return None
    row = []
    for i, value in enumerate(values):
        if i in DER_V2_CAT_IDX:
            if not isinstance(value, str):
                return None
        elif value is None and DER_V2_FEATURES[i] in ("duration_log", "item_pop_quality_loo"):
            value = math.nan
        elif not isinstance(value, (int, float)) or not math.isfinite(value):
            return None
        row.append(value)
    return row
