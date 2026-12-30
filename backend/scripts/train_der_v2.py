"""Fit DER v2 on earlier requests, then calibrate and evaluate on separate time blocks.

    python -m scripts.train_der_v2 --exports-dir ../exports --out-dir models/der_v2_candidate

Historical exports lack the unserved pool. Normalize on all delivered rows of a
request before selecting labelled, visible outcomes. Prefer recorded inputs.
"""
from __future__ import annotations

import argparse
import os
from collections import Counter, defaultdict
from datetime import datetime, timezone
import json
import logging
import math
from pathlib import Path
import sys
import tempfile
from typing import Any, Optional

import numpy as np

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.der_v2_features import DER_V2_CAT_FEATURES, DER_V2_FEATURES, score_batch
from app.rec_features import SESSION_TTL_SECONDS
from app import genre_policy
from scripts.der_v2_data import (
    _graded_target as _graded_target,
    _load_audio_128d as _load_audio_128d,
    _parse_ts,
    build_der_v2_dataset,
)

logger = logging.getLogger("train_der_v2")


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


def _iso(ts):
    return datetime.fromtimestamp(ts, timezone.utc).isoformat()


def temporal_split(meta, test_from=None):
    """Select whole requests and UTC groups. Drop labels reaching into the next block."""
    eligible = [i for i, m in enumerate(meta) if m["visible"] and m["rel"] is not None]

    def boundary(rows, fraction):
        if not rows:
            raise ValueError("No visible labelled data before the requested boundary")
        ts = meta[rows[int(len(rows) * fraction)]]["batch_ts"]
        return int(ts // SESSION_TTL_SECONDS) * SESSION_TTL_SECONDS

    if test_from is None:
        test_from = boundary(eligible, 0.90)
    if test_from <= 0 or test_from % SESSION_TTL_SECONDS:
        raise ValueError("test_from must be a positive UTC two-hour boundary")

    def before(rows, ts):
        return [i for i in rows if meta[i]["outcome_ts"] < ts]

    def since(rows, ts):
        return [i for i in rows if meta[i]["batch_ts"] >= ts]

    past = before(eligible, test_from)
    calibrate_at = boundary(past, 0.90)
    refit = before(past, calibrate_at)
    validate_at = boundary(refit, 0.80)
    splits = {
        "train": before(refit, validate_at),
        "validation": since(refit, validate_at),
        "refit": refit,
        "calibration": since(past, calibrate_at),
        "test": since(eligible, test_from),
    }
    dates = {"validation": _iso(validate_at), "calibration": _iso(calibrate_at), "test": _iso(test_from)}
    return splits, dates


def schema(X):
    if len(X[0]) == len(DER_V2_FEATURES):
        return DER_V2_FEATURES
    return DER_V2_FEATURES + genre_policy.FEATURES


def _pool(X, **kwargs):
    from catboost import Pool
    return Pool(X, feature_names=schema(X), cat_features=DER_V2_CAT_FEATURES, **kwargs)


def _pools(X, meta, indices, *, weighted):
    indices = sorted(indices, key=lambda i: meta[i]["group_id"])
    data = [X[i] for i in indices]
    rows = [meta[i] for i in indices]
    counts = Counter(m["user_id"] for m in rows)
    weights = [1 / math.sqrt(max(10, counts[m["user_id"]])) for m in rows] if weighted else None
    ranking = _pool(data, label=[m["rel"] for m in rows], group_id=[m["group_id"] for m in rows],
                    group_weight=weights, baseline=[m["flow_z"] for m in rows])
    risk = _pool(data, label=[m["hazard"] for m in rows], weight=weights)
    return ranking, risk


def _models(rank_trees=400, hazard_trees=300):
    from catboost import CatBoostClassifier, CatBoostRanker
    opts = dict(learning_rate=0.05, depth=4, min_data_in_leaf=40, random_seed=42,
                thread_count=2, verbose=False, allow_writing_files=False)
    return (
        CatBoostRanker(loss_function="YetiRank", iterations=rank_trees, l2_leaf_reg=20.0, random_strength=2.0, **opts),
        CatBoostClassifier(loss_function="Logloss", iterations=hazard_trees, l2_leaf_reg=25.0, **opts),
    )


def fit_calibration(logits, labels):
    """Monotone Platt calibration on unweighted unseen impressions, shrunk toward identity."""
    from scipy.optimize import minimize
    from scipy.special import expit

    x = np.asarray(logits, dtype=float)
    y = np.asarray(labels, dtype=float)
    if x.shape != y.shape or x.ndim != 1 or not np.isfinite(x).all():
        raise ValueError("Invalid calibration data")
    if len(x) < 30 or set(y) != {0.0, 1.0}:
        raise ValueError("Calibration requires at least 30 visible outcomes and both classes")

    def objective(params):
        scale, bias = params
        z = scale * x + bias
        delta = params - np.array([1.0, 0.0])
        loss = (np.logaddexp(0.0, z) - y * z).sum() + 0.5 * (delta @ delta)
        err = expit(z) - y
        return float(loss), np.array([err @ x, err.sum()]) + delta

    result = minimize(objective, [1.0, 0.0], jac=True, method="L-BFGS-B",
                      bounds=[(0.01, None), (None, None)])
    if not result.success or not np.isfinite(result.x).all():
        raise RuntimeError(f"Platt fit failed: {result.message}")
    return tuple(map(float, result.x))


def hazard_metrics(labels, probs):
    labels = np.asarray(labels, dtype=float)
    p = np.clip(np.asarray(probs, dtype=float), 1e-10, 1 - 1e-10)
    return {
        "observed": float(labels.mean()),
        "predicted": float(p.mean()),
        "logloss": float(-(labels * np.log(p) + (1 - labels) * np.log1p(-p)).mean()),
        "brier": float(np.mean((labels - p) ** 2)),
    }


def predict_requests(pair, X, meta, *, beta=0.35, gamma=1.0):
    """Return scores and hazard for *all* rows, including unobserved positions."""
    pool = _pool(X)
    raw = np.asarray(pair[0].predict(pool, thread_count=2), dtype=np.float32)
    hazard = np.asarray(pair[1].predict_proba(pool, thread_count=2)[:, 1], dtype=np.float32)
    flow = np.asarray([row[0] for row in X], dtype=np.float32)
    scores = np.empty_like(flow)
    groups = defaultdict(list)
    for i, m in enumerate(meta):
        groups[m["user_id"], m["request_id"]].append(i)
    for ids in groups.values():
        scores[ids], _ = score_batch(flow[ids], raw[ids], hazard[ids], beta=beta, gamma=gamma)
    return scores, hazard


def passes_gate(new, baseline):
    return (new["non_founder_gauc"] >= baseline["non_founder_gauc"] + 0.015
            and new["ndcg_at_5"] >= baseline["ndcg_at_5"] + 0.010
            and new["hazard_at_5"] <= baseline["hazard_at_5"] + 0.005)


def train_candidate(
    X,
    meta,
    *,
    out_dir,
    founder_uid,
    test_from=None,
    beta=0.35,
    gamma=1.0,
    tune_blend=False,
    unwhitened_audio=False,
):
    splits, dates = temporal_split(meta, test_from)
    sizes = {k: len(v) for k, v in splits.items()}
    for key in ("train", "validation", "calibration", "test"):
        if not splits[key]:
            raise ValueError(f"No data in {key} block. Supply a longer history or adjust --test-from")
    if sizes["train"] < 100:
        raise ValueError("Insufficient training history for DER v2")
    logger.info("DER partitions %s, boundaries %s", sizes, dates)
    tr = _pools(X, meta, splits["train"], weighted=True)
    va = _pools(X, meta, splits["validation"], weighted=False)
    ranker, hazard = _models()
    ranker.fit(tr[0], eval_set=va[0], early_stopping_rounds=50)
    hazard.fit(tr[1], eval_set=va[1], early_stopping_rounds=40)

    # Refit on all pre-calibration examples after locking both tree counts.
    ranker, hazard = _models(ranker.tree_count_, hazard.tree_count_)
    full = _pools(X, meta, splits["refit"], weighted=True)
    ranker.fit(full[0])
    hazard.fit(full[1])
    cal = splits["calibration"]
    logits = hazard.predict(_pool([X[i] for i in cal]), prediction_type="RawFormulaVal")
    scale, bias = fit_calibration(logits, [meta[i]["hazard"] for i in cal])

    # Store calibration in the CBM. Serving predict_proba needs no second transform.
    old_scale, old_bias = hazard.get_scale_and_bias()
    hazard.set_scale_and_bias(old_scale * scale, old_bias * scale + bias)

    # The test set is isolated from model selection, fitting and calibration.
    first = _parse_ts(dates["test"])
    offset = next(i for i, m in enumerate(meta) if m["batch_ts"] >= first)

    if tune_blend:
        cal_start = _parse_ts(dates["calibration"])
        cal_offset = next(i for i, m in enumerate(meta) if m["batch_ts"] >= cal_start)
        cal_slice_x = X[cal_offset:offset]
        cal_slice_meta = meta[cal_offset:offset]
        cal_ix = [i - cal_offset for i in cal]
        cal_rows = [cal_slice_meta[i] for i in cal_ix]
        cal_base_scores = np.asarray([m["flow_z"] for m in cal_rows], dtype=np.float32)
        cal_base = evaluate_predictions(cal_rows, cal_base_scores, founder_uid=founder_uid)
        best_passing_obj = -1e9
        best_passing_pair = None
        best_any_obj = -1e9
        best_any_pair = (beta, gamma)
        for b_cand in (0.35, 0.45, 0.55):
            for g_cand in (1.0, 1.25, 1.5):
                cal_all_scores, _ = predict_requests(
                    (ranker, hazard), cal_slice_x, cal_slice_meta, beta=b_cand, gamma=g_cand
                )
                cm = evaluate_predictions(cal_rows, cal_all_scores[cal_ix], founder_uid=founder_uid)
                obj = (
                    cm["non_founder_gauc"]
                    + 0.35 * cm["founder_gauc"]
                    + 0.5 * cm["ndcg_at_5"]
                    - 0.5 * cm["hazard_at_5"]
                )
                if obj > best_any_obj:
                    best_any_obj = obj
                    best_any_pair = (b_cand, g_cand)
                if passes_gate(cm, cal_base) and obj > best_passing_obj:
                    best_passing_obj = obj
                    best_passing_pair = (b_cand, g_cand)
        if best_passing_pair is not None:
            beta, gamma = best_passing_pair
            logger.info(
                "Tuned blend on calibration split (gate passed): beta=%.2f gamma=%.2f (obj=%.4f)",
                beta, gamma, best_passing_obj,
            )
        else:
            beta, gamma = best_any_pair
            logger.info(
                "Tuned blend on calibration split (fallback): beta=%.2f gamma=%.2f (obj=%.4f)",
                beta, gamma, best_any_obj,
            )

    test_x, test_meta = X[offset:], meta[offset:]
    ix = [i - offset for i in splits["test"]]
    rows = [test_meta[i] for i in ix]
    outcomes = [m["hazard"] for m in rows]
    base = np.asarray([m["flow_z"] for m in rows], dtype=np.float32)
    # Compute pre-calibration scores with original scale/bias temporarily restored
    hazard.set_scale_and_bias(old_scale, old_bias)
    raw_scores, raw_hazard = predict_requests((ranker, hazard), test_x, test_meta, beta=beta, gamma=gamma)
    hazard.set_scale_and_bias(old_scale * scale, old_bias * scale + bias)
    scores, probs = predict_requests((ranker, hazard), test_x, test_meta, beta=beta, gamma=gamma)
    baseline = evaluate_predictions(rows, base, founder_uid=founder_uid)
    measured = evaluate_predictions(rows, scores[ix], founder_uid=founder_uid)
    result = {
        "version": "der-v2-genre-v1" if schema(X) != DER_V2_FEATURES else "der-v2-replay-platt-v1",
        "n_train": sizes["refit"], "n_val": sizes["validation"], "n_test": sizes["test"],
        "split_sizes": sizes, "starts_utc": dates,
        "last_refit_outcome": _iso(max(meta[i]["outcome_ts"] for i in splits["refit"])),
        "last_calibration_outcome": _iso(max(meta[i]["outcome_ts"] for i in cal)),
        "ranker_trees": ranker.tree_count_, "hazard_trees": hazard.tree_count_,
        "beta": beta, "gamma": gamma, "unwhitened_audio": bool(unwhitened_audio),
        "features": schema(X), "cat_features": DER_V2_CAT_FEATURES,
        "feature_sources": {k: dict(Counter(meta[i]["feature_source"] for i in splits[k]))
                            for k in ("refit", "calibration", "test")},
        "calibration": {"method": "platt", "embedded_in_cbm": True, "scale": scale, "bias": bias,
                        "original_scale": old_scale, "original_bias": old_bias,
                        "users": len({meta[i]["user_id"] for i in cal})},
        "hazard_before": hazard_metrics(outcomes, raw_hazard[ix]),
        "hazard_after": hazard_metrics(outcomes, probs[ix]),
        "baseline_metrics": baseline,
        "before_calibration": evaluate_predictions(rows, raw_scores[ix], founder_uid=founder_uid),
        "der_v2_metrics": measured,
        "offline_gate_passed": passes_gate(measured, baseline),
    }
    out_dir.mkdir(parents=True, exist_ok=True)
    ranker.save_model(str(out_dir / "der_v2_ranker.cbm"))
    hazard.save_model(str(out_dir / "der_v2_hazard.cbm"))
    (out_dir / "der_v2_meta.json").write_text(json.dumps(result, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description="Train DER v2 (Residual Pairwise CatBoost + Hazard Head)")
    parser.add_argument("--exports-dir", type=Path, default=BACKEND_DIR.parent.parent / "exports")
    parser.add_argument("--from-db", action="store_true", help="Export fresh logs directly from Postgres")
    parser.add_argument("--days", type=int, default=60)
    parser.add_argument("--audio-npz", type=Path, default=BACKEND_DIR / "models" / "audio_embeddings_128d.npz")
    parser.add_argument("--out-dir", type=Path, default=BACKEND_DIR / "models" / "der_v2_candidate")
    parser.add_argument("--founder-uid", type=str, default=os.getenv("BOLT_GENRE_ACTIVE_ID") or None)
    parser.add_argument("--beta", type=float, default=0.35, help="Residual ranker blend weight")
    parser.add_argument("--gamma", type=float, default=1.0, help="Hazard penalty weight")
    parser.add_argument("--tune-blend", action="store_true", help="Tune beta/gamma on calibration split")
    parser.add_argument("--test-from", type=_parse_ts, help="First test bucket in ISO 8601, e.g. 2026-12-27T14:00:00Z")
    parser.add_argument("--genre-index", type=Path)
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

    tmp_ctx = tempfile.TemporaryDirectory(prefix="der_v2_") if args.from_db else None
    try:
        if args.from_db and tmp_ctx is not None:
            from scripts.retrain_thunder import export_fresh_tables

            exp_dir = Path(tmp_ctx.name)
            counts = export_fresh_tables(exp_dir, args.days)
            logger.info("Exported fresh DB tables (%d days): %s", args.days, counts)
        else:
            exp_dir = args.exports_dir

        index = genre_policy.load_index(args.genre_index) if args.genre_index else None
        if args.genre_index and not index:
            raise ValueError("Missing genre index")
        X, meta = build_der_v2_dataset(exp_dir, audio_128d_npz=args.audio_npz, include_unlabelled=True, genre_index=index)
        unwhitened_audio = False
        if args.audio_npz and args.audio_npz.is_file():
            from app.der_v2_features import load_audio_embeddings_128d

            unwhitened_audio = bool(load_audio_embeddings_128d(args.audio_npz)[4])
        report = train_candidate(
            X, meta, out_dir=args.out_dir, founder_uid=args.founder_uid,
            beta=args.beta, gamma=args.gamma, test_from=args.test_from,
            tune_blend=args.tune_blend, unwhitened_audio=unwhitened_audio,
        )
        print(json.dumps(report, ensure_ascii=False, indent=2))
    finally:
        if tmp_ctx is not None:
            tmp_ctx.cleanup()


if __name__ == "__main__":
    main()
