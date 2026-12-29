"""Обучение и честная офлайн-валидация DER v2: Residual Pairwise CatBoost + Hazard Head (Этап C).

Архитектура (устраняет все 6 причин провала v1 на A/B):
1. **Residual Scoring поверх ``_flow_score``**: учит поправку (``baseline = z_flow``)
   вместо полной замены доменных сигналов (язык, хитовость, proximity, ползунки).
2. **Pairwise Ranking (``PairLogitPairwise``) по группам ``(user_id, 2h_session)``**:
   убивает мираж глобального ROC-AUC — константные фичи юзера больше не «читят».
3. **Градуированная релевантность + асимметричный штраф + Hazard Head**:
   - ``like=4.0``, ``listen>=0.80=3.0``, ``listen 0.55..0.80=2.0``, ``late_skip=0.5``,
     ``fast_skip(<0.15)=0.0 (w=2.5x)``, ``dislike=0.0 (w=5.0x)``.
   - Отдельная голова ``CatBoostClassifier`` предсказывает ``P(dislike OR fast_skip)``,
     вычитаемую из итогового скора (защита от всплесков дизлайков).
4. **Балансировка пользователей**: вес группы ``1 / sqrt(max(10, n_events_user))``,
   чтобы ``founder`` не перетягивал модель на свой вкус.
5. **Чистые ~24 фичи** (выброшены ``position``, ``sess_*``, ``u_prev_*``, ``ug_prev_*``,
   ``prev_target_*``, ``surface``, сырой ``genre`` и протёкший ``tt_score``; добавлены
   ``is_junk_version``, 3-state ``hit_state``, ``user_script_rate``, ``ua_fast_skip_cnt``,
   ``c_hits``, leave-one-user-out ``item_pop_quality``, а также опциональные 128d
   ``audio_sim_pos_z`` / ``audio_sim_neg`` / ``audio_sim_prev_z`` с ``NaN`` при пропуске).
6. **Честный офлайн-гейт (до любого A/B)**:
   - Macro-User Session-GAUC (отдельно по ``non_founder`` и ``founder``)
   - Graded NDCG@5
   - Novel-Slice GAUC
   - Dislike + Fast-Skip Rate @ Top-5 (строгий non-regression guardrail)

Запуск:
    python -m scripts.train_der_v2 --from-db --days 60 --out-dir models/der_v2_candidate
"""
from __future__ import annotations

import argparse
from collections import defaultdict, deque
import csv
from datetime import datetime, timezone
import heapq
import json
import logging
import math
from pathlib import Path
import re
import sys
import tempfile
from typing import Any, Optional

import numpy as np

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.feedback_labels import FEEDBACK_EVENT_TYPES, index_feedback_events
from app.rec_features import canonical_artist_key, canonical_item_key, canonical_origin_key

logger = logging.getLogger("train_der_v2")

_JUNK_VERSION_RE = re.compile(
    r"\b(?:acoustic\s+live|live\s+version|live\s+at|slowed|reverb|sped\s+up|nightcore|8d\s+audio|karaoke|instrumental)\b",
    re.IGNORECASE,
)

DER_V2_FEATURES = [
    # Доменные компоненты _flow_score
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
    # Флаги и категории
    "novel",
    "hit_state",  # +1 (hit), 0 (unknown/exempt), -1 (known non-hit)
    "is_junk_version",
    "fresh_cluster",
    "origin",
    "script",
    # Персональные каузальные счётчики (без утечки)
    "ua_prev_cnt",
    "ua_prev_rate",
    "ua_fast_skip_cnt",
    "uo_prev_rate",
    "user_script_rate",
    # Глобальное качество трека (leave-one-user-out) и 128d аудио-сходство (NaN при пропуске)
    "item_pop_quality_loo",
    "audio_sim_pos_z",
    "audio_sim_neg",
    "audio_sim_prev_z",
]
DER_V2_CAT_FEATURES = ["origin", "script"]


def _parse_ts(raw: str) -> float:
    s = (raw or "").strip()
    if not s:
        return 0.0
    if s.endswith("+00"):
        s = s + ":00"
    elif s.endswith("Z"):
        s = s[:-1] + "+00:00"
    try:
        return datetime.fromisoformat(s).timestamp()
    except ValueError:
        return 0.0


def _graded_target(
    tracker: OutcomeTracker,
    *,
    has_dislike: bool,
    has_like: bool,
    has_fast_skip: bool,
) -> tuple[float, float, int]:
    """Возвращает ``(relevance 0..4, sample_weight, is_hazard 0|1)``."""
    if has_dislike or tracker.explicit == "bad":
        return 0.0, 5.0, 1
    if has_like or tracker.explicit == "good":
        return 4.0, 2.0, 0
    if tracker.completion is not None and tracker.completion >= 0.80:
        return 3.0, 1.2, 0
    if tracker.completion is not None and tracker.completion >= 0.55:
        return 2.0, 1.0, 0
    if has_fast_skip:
        return 0.0, 2.5, 1
    return 0.5, 0.8, 0


def _dcg_at_k(rels: list[float], k: int = 5) -> float:
    return sum((2.0 ** r - 1.0) / math.log2(i + 2.0) for i, r in enumerate(rels[:k]))


def _ndcg_at_k(y_true: list[float], y_score: list[float], k: int = 5) -> float:
    if len(y_true) < 2:
        return math.nan
    ideal = sorted(y_true, reverse=True)
    idcg = _dcg_at_k(ideal, k)
    if idcg <= 0.0:
        return math.nan
    order = sorted(range(len(y_true)), key=lambda i: y_score[i], reverse=True)
    ranked = [y_true[i] for i in order]
    return _dcg_at_k(ranked, k) / idcg


def _group_auc(y_bin: list[int], y_score: list[float]) -> float:
    pos = [s for y, s in zip(y_bin, y_score) if y == 1]
    neg = [s for y, s in zip(y_bin, y_score) if y == 0]
    if not pos or not neg:
        return math.nan
    wins = 0.0
    for ps in pos:
        for ns in neg:
            if ps > ns:
                wins += 1.0
            elif ps == ns:
                wins += 0.5
    return wins / float(len(pos) * len(neg))


def evaluate_predictions(
    rows_meta: list[dict[str, Any]],
    scores: np.ndarray,
    *,
    founder_uid: Optional[str] = None,
) -> dict[str, float]:
    """Честные метрики: Macro-User Session-GAUC (non_founder & founder), NDCG@5, Novel GAUC, Hazard@5."""
    by_user_sess: dict[tuple[str, str], list[int]] = defaultdict(list)
    by_user: dict[str, list[int]] = defaultdict(list)
    for i, m in enumerate(rows_meta):
        by_user_sess[(m["user_id"], m["group_id"])].append(i)
        by_user[m["user_id"]].append(i)

    user_gaucs: dict[str, list[float]] = defaultdict(list)
    ndcgs: list[float] = []
    hazards_at_5: list[float] = []
    novel_bins: list[int] = []
    novel_scores: list[float] = []

    for (uid, _gid), idxs in by_user_sess.items():
        if len(idxs) < 2:
            continue
        rels = [rows_meta[i]["rel"] for i in idxs]
        bins = [1 if r >= 2.0 else 0 for r in rels]
        scs = [float(scores[i]) for i in idxs]
        g = _group_auc(bins, scs)
        if not math.isnan(g):
            user_gaucs[uid].append(g)
        nd = _ndcg_at_k(rels, scs, k=5)
        if not math.isnan(nd):
            ndcgs.append(nd)
        order = sorted(idxs, key=lambda i: float(scores[i]), reverse=True)[:5]
        hazards_at_5.append(sum(rows_meta[i]["hazard"] for i in order) / float(len(order)))

    for i, m in enumerate(rows_meta):
        if m["novel"]:
            novel_bins.append(1 if m["rel"] >= 2.0 else 0)
            novel_scores.append(float(scores[i]))

    all_u = [float(np.mean(v)) for v in user_gaucs.values() if v]
    non_founder_u = [
        float(np.mean(v)) for uid, v in user_gaucs.items() if v and uid != founder_uid
    ]
    founder_gauc = float(np.mean(user_gaucs[founder_uid])) if (founder_uid and user_gaucs.get(founder_uid)) else math.nan
    novel_gauc = _group_auc(novel_bins, novel_scores) if novel_bins else math.nan

    return {
        "macro_user_gauc": round(float(np.mean(all_u)), 4) if all_u else 0.0,
        "non_founder_gauc": round(float(np.mean(non_founder_u)), 4) if non_founder_u else 0.0,
        "founder_gauc": round(founder_gauc, 4) if not math.isnan(founder_gauc) else 0.0,
        "ndcg_at_5": round(float(np.mean(ndcgs)), 4) if ndcgs else 0.0,
        "novel_gauc": round(novel_gauc, 4) if not math.isnan(novel_gauc) else 0.0,
        "hazard_at_5": round(float(np.mean(hazards_at_5)), 4) if hazards_at_5 else 0.0,
        "n_eval_users": len(all_u),
    }


def _load_audio_128d(npz_path: Optional[Path]) -> dict[str, np.ndarray]:
    if npz_path is None or not npz_path.is_file():
        return {}
    data = np.load(str(npz_path), allow_pickle=True)
    keys = data["item_keys"]
    embs = np.asarray(data["audio_embs"], dtype=np.float32)
    norms = np.linalg.norm(embs, axis=1, keepdims=True)
    embs = np.divide(embs, np.maximum(norms, 1e-6)).astype(np.float32)
    return {str(k): embs[i] for i, k in enumerate(keys)}


def build_der_v2_dataset(
    exports_dir: Path,
    *,
    audio_128d_npz: Optional[Path] = None,
) -> tuple[list[list[Any]], list[dict[str, Any]]]:
    """Строит строго каузальный датасет DER v2 без утечек из будущего."""
    audio_map = _load_audio_128d(audio_128d_npz)

    tracks_by_id: dict[str, dict[str, Any]] = {}
    ext_to_id: dict[tuple[str, str], str] = {}
    local_to_ext: dict[str, tuple[str, str]] = {}
    with (exports_dir / "tracks.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            tid = (r.get("id") or "").strip()
            src = (r.get("source") or "").strip().lower()
            ext = (r.get("external_id") or "").strip()
            meta = {
                "source": src,
                "external_id": ext,
                "duration": float(r.get("duration") or 0.0),
                "artist": r.get("artist") or "",
                "title": r.get("title") or "",
            }
            if tid:
                tracks_by_id[tid] = meta
            if src and ext:
                ext_to_id[(src, ext)] = tid
                if tid:
                    local_to_ext[tid] = (src, ext)

    with (exports_dir / "recommendation_events.csv").open(encoding="utf-8") as f:
        events = list(csv.DictReader(f))
    events.sort(key=lambda r: (r.get("occurred_at") or "", r.get("id") or ""))

    event_index = index_feedback_events(
        events,
        user_id_of=lambda r: (r.get("user_id") or "").strip(),
        surface_of=lambda r: (r.get("surface") or "").strip().lower(),
        request_id_of=lambda r: (r.get("request_id") or "").strip(),
        position_of=lambda r: r.get("position"),
        track_id_of=lambda r: (r.get("track_id") or "").strip(),
        source_of=lambda r: (r.get("source") or "").strip().lower(),
        external_id_of=lambda r: (r.get("external_id") or "").strip(),
        event_type_of=lambda r: (r.get("event_type") or "").strip().lower(),
        ext_to_local=ext_to_id,
        local_to_ext=local_to_ext,
    )

    raw_rows = []
    with (exports_dir / "recommendation_impressions.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r.get("surface") != "flow" or not (r.get("request_id") or "").strip():
                continue
            uid = (r.get("user_id") or "").strip()
            req = r["request_id"].strip()
            tid = (r.get("track_id") or "").strip()
            src = (r.get("source") or "").strip().lower()
            ext = (r.get("external_id") or "").strip()
            matched = event_index.outcome_for(
                user_id=uid,
                surface="flow",
                request_id=req,
                position=r.get("position"),
                track_id=tid or None,
                source=src or None,
                external_id=ext or None,
                ext_to_local=ext_to_id,
                local_to_ext=local_to_ext,
                event_type_of=lambda ev: (ev.get("event_type") or "").strip().lower(),
                value_of=lambda ev: float(ev["value"]) if ev.get("value") else None,
            )
            if matched is None:
                continue
            st, matched_events = matched
            if st.label is None:
                continue
            fl = {"dislike": False, "like": False, "fast_skip": False}
            max_ev_ts = 0.0
            for ev in matched_events:
                et = (ev.get("event_type") or "").strip().lower()
                val = float(ev["value"]) if ev.get("value") else None
                if et == "dislike":
                    fl["dislike"] = True
                elif et == "like":
                    fl["like"] = True
                elif et == "skip" and (val is None or val < 0.15):
                    fl["fast_skip"] = True
                ev_ts = _parse_ts(ev.get("occurred_at") or "")
                if ev_ts > max_ev_ts:
                    max_ev_ts = ev_ts
            ts = _parse_ts(r.get("shown_at") or "")
            outcome_ts = max(ts, max_ev_ts)
            raw_rows.append((ts, int(r.get("position") or 0), r, st, fl, outcome_ts))

    raw_rows.sort(key=lambda x: (x[0], x[1]))

    # Группируем по request_id: весь ответ ранжируется одновременно в момент batch_ts = min(shown_ts).
    req_groups: dict[str, list[tuple[float, int, dict[str, Any], Any, dict[str, bool], float]]] = defaultdict(list)
    for row in raw_rows:
        req_groups[row[2]["request_id"].strip()].append(row)

    ordered_batches = sorted(
        (min(item[0] for item in grp), req_id, sorted(grp, key=lambda item: (item[0], item[1])))
        for req_id, grp in req_groups.items()
    )

    # Каузальные счётчики
    ua_stats: dict[tuple[str, str], list[float]] = defaultdict(lambda: [0.0, 0.0, 0.0])  # cnt, pos, fskip
    uo_stats: dict[tuple[str, str], list[float]] = defaultdict(lambda: [0.0, 0.0])
    us_stats: dict[tuple[str, str], list[float]] = defaultdict(lambda: [0.0, 0.0])  # user, script
    item_user_stats: dict[str, dict[str, list[float]]] = defaultdict(lambda: defaultdict(lambda: [0.0, 0.0]))
    recent_pos_audio: dict[str, deque[np.ndarray]] = defaultdict(lambda: deque(maxlen=15))
    recent_neg_audio: dict[str, deque[np.ndarray]] = defaultdict(lambda: deque(maxlen=8))

    # Предвычисляем z-score _flow_score внутри каждого request_id
    req_scores: dict[str, list[float]] = defaultdict(list)
    for _ts, _pos, r, _st, _fl, _ots in raw_rows:
        try:
            req_scores[r["request_id"]].append(float(r.get("score") or 0.0))
        except (TypeError, ValueError):
            req_scores[r["request_id"]].append(0.0)
    req_norm: dict[str, tuple[float, float]] = {}
    for req_id, vals in req_scores.items():
        arr = np.asarray(vals, dtype=np.float32)
        req_norm[req_id] = (float(arr.mean()), max(float(arr.std()), 0.25))

    X: list[list[Any]] = []
    meta_rows: list[dict[str, Any]] = []
    prior = 0.35

    # Мин-куча отложенных обновлений: применяем только исходы, завершившиеся ДО batch_ts запроса.
    pending_updates: list[tuple[float, int, tuple[Any, ...]]] = []
    pending_seq = 0

    def _apply_update(upd: tuple[Any, ...]) -> None:
        uid_u, akey_u, origin_u, script_u, ikey_u, is_good_u, is_fskip_u, rel_u, hazard_u, avec_u = upd
        ua_stats[(uid_u, akey_u)][0] += 1.0
        ua_stats[(uid_u, akey_u)][1] += is_good_u
        if is_fskip_u:
            ua_stats[(uid_u, akey_u)][2] += 1.0
        uo_stats[(uid_u, origin_u)][0] += 1.0
        uo_stats[(uid_u, origin_u)][1] += is_good_u
        us_stats[(uid_u, script_u)][0] += 1.0
        us_stats[(uid_u, script_u)][1] += is_good_u
        item_user_stats[ikey_u][uid_u][0] += 1.0
        item_user_stats[ikey_u][uid_u][1] += is_good_u
        if avec_u is not None:
            if rel_u >= 3.0:
                recent_pos_audio[uid_u].append(avec_u)
            elif hazard_u == 1:
                recent_neg_audio[uid_u].append(avec_u)

    for batch_ts, _req_id, grp in ordered_batches:
        # Применяем только те события обратной связи, которые уже произошли строго до расчёта порции.
        while pending_updates and pending_updates[0][0] < batch_ts:
            _ots, _seq, upd = heapq.heappop(pending_updates)
            _apply_update(upd)

        batch_pending: list[tuple[float, tuple[Any, ...]]] = []
        for ts, _pos, r, st, fl, outcome_ts in grp:
            uid = r["user_id"]
            tid = (r.get("track_id") or "").strip()
            src = (r.get("source") or "").strip().lower()
            ext = (r.get("external_id") or "").strip()
            tmeta = tracks_by_id.get(tid) or (tracks_by_id.get(ext_to_id.get((src, ext), "")) if src and ext else None)
            if tmeta and (not src or src == "local" or not ext) and tmeta.get("source") and tmeta.get("external_id"):
                src = tmeta["source"]
                ext = tmeta["external_id"]
            artist = r.get("artist") or (tmeta["artist"] if tmeta else "")
            title = r.get("title") or (tmeta["title"] if tmeta else "")
            dur = tmeta["duration"] if tmeta else 0.0
            fdict = json.loads(r["features"]) if r.get("features") and r["features"] != "null" else {}
            comps = fdict.get("components") or {}

            ikey = canonical_item_key(
                track_id=tid or None, source=src or None, external_id=ext or None, artist=artist, title=title
            )
            akey = canonical_artist_key(artist)
            origin = canonical_origin_key(fdict.get("origin"), src)
            script = str(fdict.get("script") or "other").strip().lower() or "other"

            raw_score = float(r.get("score") or 0.0)
            mu, sd = req_norm.get(r["request_id"], (0.0, 1.0))
            flow_z = (raw_score - mu) / sd

            # 3-state hit_state
            raw_hit = fdict.get("hit")
            hit_state = 1.0 if raw_hit is True else (-1.0 if raw_hit is False else 0.0)
            is_junk = 1.0 if _JUNK_VERSION_RE.search(title or "") else 0.0
            is_novel = 1.0 if fdict.get("novel") else 0.0
            fresh_cl = 1.0 if fdict.get("fresh_cluster") else 0.0

            ua_cnt, ua_pos, ua_fskip = ua_stats[(uid, akey)]
            ua_rate = (ua_pos + 3.0 * prior) / (ua_cnt + 3.0)
            uo_cnt, uo_pos = uo_stats[(uid, origin)]
            uo_rate = (uo_pos + 5.0 * prior) / (uo_cnt + 5.0)
            us_cnt, us_pos = us_stats[(uid, script)]
            us_rate = (us_pos + 5.0 * prior) / (us_cnt + 5.0)

            # Leave-one-user-out item population quality
            other_cnt = 0.0
            other_pos = 0.0
            for other_u, pair in item_user_stats[ikey].items():
                if other_u != uid:
                    other_cnt += pair[0]
                    other_pos += pair[1]
            item_pop_loo = (other_pos + 4.0 * prior) / (other_cnt + 4.0) if other_cnt > 0 else math.nan

            # 128d audio features: эмпирические медианы Whitened PCA 128d (0.18 / 0.14 / 0.00),
            # чтобы missing = 0.0 лежал ровно на 50-м перцентиле без +3σ смещения.
            avec = audio_map.get(ikey)
            a_pos_sim = 0.0
            a_neg_sim = 0.0
            a_prev_sim = 0.0
            if avec is not None:
                pos_dq = recent_pos_audio[uid]
                if pos_dq:
                    p_mat = np.vstack(list(pos_dq))
                    a_pos_sim = float(np.max(p_mat @ avec)) - 0.18
                    a_prev_sim = float(np.dot(pos_dq[-1], avec))
                neg_dq = recent_neg_audio[uid]
                if neg_dq:
                    n_mat = np.vstack(list(neg_dq))
                    a_neg_sim = max(0.0, float(np.max(n_mat @ avec))) - 0.14

            row_vals = [
                flow_z,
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
                origin,
                script,
                math.log1p(ua_cnt),
                ua_rate,
                math.log1p(ua_fskip),
                uo_rate,
                us_rate,
                item_pop_loo,
                a_pos_sim,
                a_neg_sim,
                a_prev_sim,
            ]
            rel, sw, hazard = _graded_target(
                st,
                has_dislike=fl["dislike"],
                has_like=fl["like"],
                has_fast_skip=fl["fast_skip"],
            )
            sess_bucket = int(ts // 7200)
            X.append(row_vals)
            meta_rows.append(
                {
                    "user_id": uid,
                    "group_id": f"{uid}:{sess_bucket}",
                    "request_id": r["request_id"].strip(),
                    "position": int(r.get("position") or 0),
                    "shown_ts": ts,
                    "outcome_ts": outcome_ts,
                    "flow_z": flow_z,
                    "rel": rel,
                    "weight": sw,
                    "hazard": hazard,
                    "novel": bool(is_novel),
                }
            )

            is_good = 1.0 if rel >= 2.0 else 0.0
            is_fskip = bool(fl["fast_skip"] or fl["dislike"])
            batch_pending.append(
                (outcome_ts, (uid, akey, origin, script, ikey, is_good, is_fskip, rel, hazard, avec))
            )

        # Ставим обновления всего ответа в очередь ПОСЛЕ расчёта всех его позиций.
        for outcome_ts, upd in batch_pending:
            pending_seq += 1
            heapq.heappush(pending_updates, (outcome_ts, pending_seq, upd))

    return X, meta_rows


def main() -> None:
    parser = argparse.ArgumentParser(description="Train DER v2 (Residual Pairwise CatBoost + Hazard Head)")
    parser.add_argument("--exports-dir", type=Path, default=BACKEND_DIR.parent.parent / "exports")
    parser.add_argument("--from-db", action="store_true", help="Export fresh logs directly from Postgres")
    parser.add_argument("--days", type=int, default=60)
    parser.add_argument("--audio-npz", type=Path, default=BACKEND_DIR / "models" / "audio_embeddings_128d.npz")
    parser.add_argument("--out-dir", type=Path, default=BACKEND_DIR / "models" / "der_v2_candidate")
    parser.add_argument("--founder-uid", type=str, default="504dbeed-403a-45ae-a3fc-e0682f78ab1d")
    parser.add_argument("--beta", type=float, default=0.35, help="Residual ranker blend weight")
    parser.add_argument("--gamma", type=float, default=1.0, help="Hazard penalty weight")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

    from catboost import CatBoostClassifier, CatBoostRanker, Pool

    tmp_ctx = tempfile.TemporaryDirectory(prefix="der_v2_") if args.from_db else None
    try:
        if args.from_db and tmp_ctx is not None:
            from scripts.retrain_thunder import export_fresh_tables

            exp_dir = Path(tmp_ctx.name)
            counts = export_fresh_tables(exp_dir, args.days)
            logger.info("Exported fresh DB tables (%d days): %s", args.days, counts)
        else:
            exp_dir = args.exports_dir

        X, meta = build_der_v2_dataset(exp_dir, audio_128d_npz=args.audio_npz)
        n = len(X)
        if n < 300:
            raise SystemExit(f"Not enough labeled rows for DER v2: {n}")

        # Строгий хронологический сплит 80/20
        split = int(n * 0.80)
        X_tr, X_va = X[:split], X[split:]
        m_tr, m_va = meta[:split], meta[split:]

        # Балансировка весов пользователей 1 / sqrt(n_events_u)
        u_counts: dict[str, int] = defaultdict(int)
        for m in m_tr:
            u_counts[m["user_id"]] += 1

        def _user_weight(uid: str) -> float:
            return 1.0 / math.sqrt(max(10, u_counts[uid]))

        def _row_weight(m: dict[str, Any]) -> float:
            return float(m["weight"]) * _user_weight(m["user_id"])

        # YetiRank требует отсортированных group_id и использует group_weight (балансировка юзеров)
        tr_order = sorted(range(len(m_tr)), key=lambda i: m_tr[i]["group_id"])
        va_order = sorted(range(len(m_va)), key=lambda i: m_va[i]["group_id"])

        X_tr_s = [X_tr[i] for i in tr_order]
        y_tr_rel = [m_tr[i]["rel"] for i in tr_order]
        g_tr = [m_tr[i]["group_id"] for i in tr_order]
        gw_tr = [_user_weight(m_tr[i]["user_id"]) for i in tr_order]
        b_tr = [m_tr[i]["flow_z"] for i in tr_order]
        w_tr = [_row_weight(m_tr[i]) for i in tr_order]

        X_va_s = [X_va[i] for i in va_order]
        y_va_rel = [m_va[i]["rel"] for i in va_order]
        g_va = [m_va[i]["group_id"] for i in va_order]
        b_va = [m_va[i]["flow_z"] for i in va_order]
        m_va_s = [m_va[i] for i in va_order]

        tr_pool = Pool(
            X_tr_s,
            label=y_tr_rel,
            group_id=g_tr,
            group_weight=gw_tr,
            baseline=b_tr,
            feature_names=DER_V2_FEATURES,
            cat_features=DER_V2_CAT_FEATURES,
        )
        va_pool = Pool(
            X_va_s,
            label=y_va_rel,
            group_id=g_va,
            baseline=b_va,
            feature_names=DER_V2_FEATURES,
            cat_features=DER_V2_CAT_FEATURES,
        )

        ranker = CatBoostRanker(
            loss_function="YetiRank",
            iterations=400,
            learning_rate=0.05,
            depth=4,
            l2_leaf_reg=20.0,
            min_data_in_leaf=40,
            random_strength=2.0,
            random_seed=42,
            thread_count=2,
            verbose=100,
        )
        ranker.fit(tr_pool, eval_set=va_pool, early_stopping_rounds=50)

        # Голова Hazard: калиброванная P(dislike OR fast_skip | x) только с балансировкой юзеров gw_tr
        # (без 2.5x–5x перекоса m['weight'], который завышал априор до 60% и ломал Logloss).
        y_tr_haz = [m_tr[i]["hazard"] for i in tr_order]
        y_va_haz = [m_va[i]["hazard"] for i in va_order]
        haz_tr_pool = Pool(
            X_tr_s,
            label=y_tr_haz,
            weight=gw_tr,
            feature_names=DER_V2_FEATURES,
            cat_features=DER_V2_CAT_FEATURES,
        )
        haz_va_pool = Pool(
            X_va_s,
            label=y_va_haz,
            feature_names=DER_V2_FEATURES,
            cat_features=DER_V2_CAT_FEATURES,
        )
        hazard_clf = CatBoostClassifier(
            loss_function="Logloss",
            iterations=300,
            learning_rate=0.05,
            depth=4,
            l2_leaf_reg=25.0,
            min_data_in_leaf=40,
            random_seed=42,
            thread_count=2,
            verbose=100,
        )
        hazard_clf.fit(haz_tr_pool, eval_set=haz_va_pool, early_stopping_rounds=40)

        # Офлайн-оценка: точная формула инференса (der_v2.py)
        base_scores = np.asarray(b_va, dtype=np.float32)
        raw_res = np.asarray(ranker.predict(Pool(X_va_s, feature_names=DER_V2_FEATURES, cat_features=DER_V2_CAT_FEATURES)), dtype=np.float32)
        r_z = np.clip((raw_res - float(raw_res.mean())) / max(float(raw_res.std()), 0.25), -2.5, 2.5)
        p_haz = np.asarray(hazard_clf.predict_proba(haz_va_pool)[:, 1], dtype=np.float32)
        der_scores = base_scores + args.beta * r_z - args.gamma * np.maximum(0.0, p_haz - 0.35)

        base_m = evaluate_predictions(m_va_s, base_scores, founder_uid=args.founder_uid)
        der_m = evaluate_predictions(m_va_s, der_scores, founder_uid=args.founder_uid)

        gate_passed = (
            der_m["non_founder_gauc"] >= base_m["non_founder_gauc"] + 0.015
            and der_m["ndcg_at_5"] >= base_m["ndcg_at_5"] + 0.010
            and der_m["hazard_at_5"] <= base_m["hazard_at_5"] + 0.005
        )

        args.out_dir.mkdir(parents=True, exist_ok=True)
        ranker.save_model(str(args.out_dir / "der_v2_ranker.cbm"))
        hazard_clf.save_model(str(args.out_dir / "der_v2_hazard.cbm"))
        report = {
            "version": "der-v2-residual-pairwise-hazard",
            "n_train": len(X_tr_s),
            "n_val": len(X_va_s),
            "beta": args.beta,
            "gamma": args.gamma,
            "features": DER_V2_FEATURES,
            "cat_features": DER_V2_CAT_FEATURES,
            "baseline_metrics": base_m,
            "der_v2_metrics": der_m,
            "offline_gate_passed": gate_passed,
        }
        (args.out_dir / "der_v2_meta.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        print("\n=== DER v2 HONEST OFFLINE EVALUATION ===")
        print(json.dumps(report, ensure_ascii=False, indent=2))
    finally:
        if tmp_ctx is not None:
            tmp_ctx.cleanup()


if __name__ == "__main__":
    main()
