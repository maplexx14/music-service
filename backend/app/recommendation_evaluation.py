"""Small, read-only quality aggregates for recommendation telemetry."""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
from typing import Any, Optional

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.feedback_labels import FEEDBACK_EVENT_TYPES, OutcomeTracker
from app.models import recommendation_events, recommendation_impressions


def _load_meta(model_dir: Optional[Path]) -> dict[str, Any]:
    if not model_dir:
        return {}
    meta_path = Path(model_dir) / "der_v2_meta.json"
    if not meta_path.is_file():
        return {}
    try:
        data = json.loads(meta_path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:  # noqa: BLE001
        return {}


def _model_info(svc: Any) -> Optional[dict[str, Any]]:
    if svc is None:
        return None
    meta = _load_meta(getattr(svc, "model_dir", None))
    hazard_after = meta.get("hazard_after") or {}
    return {
        "ready": bool(getattr(svc, "ready", False)),
        "version": str(getattr(svc, "version", meta.get("version") or "unknown")),
        "beta": round(float(getattr(svc, "beta", meta.get("beta", 0.35))), 3),
        "gamma": round(float(getattr(svc, "gamma", meta.get("gamma", 1.0))), 3),
        "with_genres": bool(getattr(svc, "with_genres", False)),
        "unwhitened_audio": bool(getattr(svc, "unwhitened_audio", meta.get("unwhitened_audio", False))),
        "n_train": meta.get("n_train"),
        "n_val": meta.get("n_val"),
        "n_test": meta.get("n_test"),
        "offline_gate_passed": meta.get("offline_gate_passed"),
        "metrics": meta.get("der_v2_metrics") or {},
        "baseline_metrics": meta.get("baseline_metrics") or {},
        "hazard_logloss": hazard_after.get("logloss"),
        "hazard_brier": hazard_after.get("brier"),
    }


def _rate(num: int, den: int) -> float:
    return round(num / den, 4) if den else 0.0


def _bucket_stats_row(key: tuple[str, str, str], acc: dict[str, Any]) -> dict[str, Any]:
    vis = int(acc["visible"])
    haz_cnt = int(acc["hazard_cnt"])
    return {
        "model": key[0],
        "bucket": key[1],
        "mode": key[2],
        "users": len(acc["users"]),
        "visible": vis,
        "good": int(acc["good"]),
        "bad": int(acc["bad"]),
        "fast_skips": int(acc["fast_skips"]),
        "likes": int(acc["likes"]),
        "dislikes": int(acc["dislikes"]),
        "good_rate": _rate(acc["good"], vis),
        "skip_rate": _rate(acc["bad"], vis),
        "fast_skip_rate": _rate(acc["fast_skips"], vis),
        "like_rate": _rate(acc["likes"], vis),
        "dislike_rate": _rate(acc["dislikes"], vis),
        "novel_share": _rate(acc["novel"], vis),
        "audio_hit_share": _rate(acc["audio_hit"], vis),
        "mean_hazard": round(acc["hazard_sum"] / haz_cnt, 4) if haz_cnt else None,
    }


def _new_acc() -> dict[str, Any]:
    return {
        "users": set(),
        "visible": 0,
        "good": 0,
        "bad": 0,
        "fast_skips": 0,
        "likes": 0,
        "dislikes": 0,
        "novel": 0,
        "audio_hit": 0,
        "hazard_sum": 0.0,
        "hazard_cnt": 0,
    }


def admin_model_metrics(db: Session, days: int = 7) -> dict[str, Any]:
    """Return runtime model status, offline meta, and online flow outcomes for admins."""
    from app.audio_knn import get_audio_knn
    from app.der_v2 import get_der_v2

    days = max(1, min(int(days), 90))
    since = datetime.now(timezone.utc) - timedelta(days=days)

    der_svc = get_der_v2()
    audio_svc = get_audio_knn()

    audio_info = None
    if audio_svc is not None:
        mat = getattr(audio_svc, "_mat", None)
        audio_info = {
            "ready": bool(getattr(audio_svc, "ready", False)),
            "dim": int(getattr(audio_svc, "dim", 0) or 0),
            "vectors_count": int(mat.shape[0]) if mat is not None else 0,
            "unwhitened": bool(getattr(audio_svc, "_unwhitened", False)),
            "dual_space": getattr(audio_svc, "_raw_mat", None) is not None,
            "pos_center": getattr(audio_svc, "_pos_center", 0.18),
            "neg_center": getattr(audio_svc, "_neg_center", 0.14),
        }

    imp_stmt = (
        select(
            recommendation_impressions.c.user_id,
            recommendation_impressions.c.request_id,
            recommendation_impressions.c.position,
            recommendation_impressions.c.algorithm_version,
            recommendation_impressions.c.features,
        )
        .where(
            recommendation_impressions.c.surface == "flow",
            recommendation_impressions.c.visible.is_(True),
            recommendation_impressions.c.shown_at >= since,
        )
    )
    impressions: dict[tuple[str, str, int], tuple[str, str, str, str, dict[str, Any]]] = {}
    for user_id, req_id, pos, algo_ver, raw_features in db.execute(imp_stmt):
        if not req_id or pos is None:
            continue
        fdict = raw_features if isinstance(raw_features, dict) else {}
        model = str(
            fdict.get("der_model_version")
            or fdict.get("ranker")
            or algo_ver
            or "unknown"
        )
        bucket = str(fdict.get("rec_v2_bucket") or "unknown")
        mode = str(fdict.get("rec_v2_mode") or "unknown")
        origin = str(fdict.get("origin") or "unknown")
        impressions[(str(user_id), str(req_id), int(pos))] = (model, bucket, mode, origin, fdict)

    trackers: dict[tuple[str, str, int], OutcomeTracker] = {}
    fast_skips: set[tuple[str, str, int]] = set()
    if impressions:
        ev_stmt = (
            select(
                recommendation_events.c.user_id,
                recommendation_events.c.request_id,
                recommendation_events.c.position,
                recommendation_events.c.event_type,
                recommendation_events.c.value,
            )
            .where(
                recommendation_events.c.surface == "flow",
                recommendation_events.c.occurred_at >= since,
                recommendation_events.c.event_type.in_(tuple(FEEDBACK_EVENT_TYPES)),
            )
            .order_by(recommendation_events.c.occurred_at, recommendation_events.c.id)
        )
        for user_id, req_id, pos, ev_type, ev_val in db.execute(ev_stmt):
            if not req_id or pos is None:
                continue
            slot = (str(user_id), str(req_id), int(pos))
            if slot not in impressions:
                continue
            tr = trackers.get(slot)
            if tr is None:
                tr = OutcomeTracker()
                trackers[slot] = tr
            et = str(ev_type or "").lower()
            val = float(ev_val) if ev_val is not None else None
            tr.add(et, val)
            if et == "skip" and (val is None or val < 0.15):
                fast_skips.add(slot)

    by_model: dict[tuple[str, str, str], dict[str, Any]] = defaultdict(_new_acc)
    by_origin: dict[str, dict[str, Any]] = defaultdict(_new_acc)
    total_users: set[str] = set()

    for slot, (model, bucket, mode, origin, fdict) in impressions.items():
        uid = slot[0]
        total_users.add(uid)
        tr = trackers.get(slot)
        is_good = bool(tr and tr.good)
        is_bad = bool(tr and tr.bad)
        is_fast_skip = slot in fast_skips
        is_like = bool(tr and tr.explicit == "good")
        is_dislike = bool(tr and tr.explicit == "bad")
        is_novel = bool(fdict.get("novel"))
        is_audio = bool(fdict.get("audio_hit"))
        haz_raw = fdict.get("hazard")
        haz_val: Optional[float] = None
        if isinstance(haz_raw, (int, float)) and not isinstance(haz_raw, bool):
            haz_val = float(haz_raw)

        for acc in (by_model[(model, bucket, mode)], by_origin[origin]):
            acc["users"].add(uid)
            acc["visible"] += 1
            if is_good:
                acc["good"] += 1
            if is_bad:
                acc["bad"] += 1
            if is_fast_skip:
                acc["fast_skips"] += 1
            if is_like:
                acc["likes"] += 1
            if is_dislike:
                acc["dislikes"] += 1
            if is_novel:
                acc["novel"] += 1
            if is_audio:
                acc["audio_hit"] += 1
            if haz_val is not None:
                acc["hazard_sum"] += haz_val
                acc["hazard_cnt"] += 1

    online_rows = sorted(
        (_bucket_stats_row(k, v) for k, v in by_model.items()),
        key=lambda r: (-r["visible"], r["model"], r["bucket"]),
    )
    origin_rows = sorted(
        (
            {
                "origin": origin,
                "users": len(acc["users"]),
                "visible": int(acc["visible"]),
                "good_rate": _rate(acc["good"], acc["visible"]),
                "skip_rate": _rate(acc["bad"], acc["visible"]),
                "fast_skip_rate": _rate(acc["fast_skips"], acc["visible"]),
                "like_rate": _rate(acc["likes"], acc["visible"]),
                "dislike_rate": _rate(acc["dislikes"], acc["visible"]),
            }
            for origin, acc in by_origin.items()
        ),
        key=lambda r: -r["visible"],
    )

    return {
        "days": days,
        "since": since.isoformat(),
        "total_visible": len(impressions),
        "total_users": len(total_users),
        "config": {
            "rec_v2_mode": os.getenv("REC_V2_MODE", "shadow"),
            "rec_v2_active_usernames": os.getenv("REC_V2_ACTIVE_USERNAMES", "founder"),
            "bolt_genre_mode": os.getenv("BOLT_GENRE_MODE", "shadow"),
            "bolt_genre_active_id": os.getenv("BOLT_GENRE_ACTIVE_ID", ""),
            "bolt_genre_shadow_dir": os.getenv("BOLT_GENRE_SHADOW_DIR", ""),
        },
        "models": {
            "base": _model_info(der_svc),
            "shadow": _model_info(getattr(der_svc, "shadow", None)) if der_svc is not None else None,
            "audio_knn": audio_info,
        },
        "online": online_rows,
        "origins": origin_rows[:12],
    }


def user_metrics(db: Session, user_id: str, days: int = 30) -> dict:
    """Return actionable funnel and diversity metrics for one user."""
    days = max(1, min(int(days), 365))
    since = datetime.now(timezone.utc) - timedelta(days=days)
    deliveries = db.execute(
        select(
            func.count().label("delivered"),
            func.sum(case((recommendation_impressions.c.visible.is_(True), 1), else_=0)).label("visible"),
            func.count(func.distinct(recommendation_impressions.c.artist)).label("artists"),
        ).where(
            recommendation_impressions.c.user_id == user_id,
            recommendation_impressions.c.shown_at >= since,
        )
    ).one()
    events = db.execute(
        select(
            func.sum(case((recommendation_events.c.event_type.in_(["play", "listen"]), 1), else_=0)).label("plays"),
            func.sum(case((recommendation_events.c.event_type == "skip", 1), else_=0)).label("skips"),
            func.sum(case((recommendation_events.c.event_type == "like", 1), else_=0)).label("likes"),
            func.sum(case((recommendation_events.c.event_type == "dislike", 1), else_=0)).label("dislikes"),
        ).where(
            recommendation_events.c.user_id == user_id,
            recommendation_events.c.occurred_at >= since,
        )
    ).one()
    delivered = int(deliveries.delivered or 0)
    visible = int(deliveries.visible or 0)
    plays = int(events.plays or 0)
    skips = int(events.skips or 0)
    return {
        "days": days,
        "delivered": delivered,
        "visible": visible,
        "artists": int(deliveries.artists or 0),
        "plays": plays,
        "skips": skips,
        "likes": int(events.likes or 0),
        "dislikes": int(events.dislikes or 0),
        "visibility_rate": round(visible / delivered, 4) if delivered else 0.0,
        "play_rate_per_visible": round(plays / visible, 4) if visible else 0.0,
        "skip_rate_per_visible": round(skips / visible, 4) if visible else 0.0,
    }
