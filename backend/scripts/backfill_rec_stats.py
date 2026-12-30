"""Разовый Backfill счётчиков рекомендаций из истории Postgres (Этап 1).

Прогоняет историю ``recommendation_impressions`` + ``recommendation_events``
(+ метаданные ``tracks``), собирает ``rec_item_stats (item_key, cnt, pos_sum)``
и ``rec_user_profile (user_id, data JSONB)`` (``u, ua, uo, ug, prev_target_1/2``),
записывает их в Postgres и прогревает Redis (``rec:item_stats``, ``rec:user:{id}``).

Запуск:
    python -m scripts.backfill_rec_stats [--no-redis] [--batch-size 500]
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import logging
from typing import Any, Optional

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.feedback_labels import FEEDBACK_EVENT_TYPES, index_feedback_events
from app.lang import script_of
from app.models import (
    Track,
    User,
    rec_item_stats,
    rec_user_profile,
    recommendation_events,
    recommendation_impressions,
)
from app.rec_features import (
    canonical_artist_key,
    canonical_genre_key,
    canonical_item_key,
    canonical_origin_key,
    empty_user_profile,
)
from app.rec_stats import (
    RECENT_POS_MAXLEN,
    USER_PROFILE_TTL,
    recent_pos_redis_key,
    warm_redis_from_postgres,
)

logger = logging.getLogger("backfill_rec_stats")


def _upsert(db: Session, table):
    return pg_insert(table) if db.get_bind().dialect.name == "postgresql" else sqlite_insert(table)


def _ident_aliases(track_id: Optional[str], source: Optional[str], external_id: Optional[str]) -> list[str]:
    aliases: list[str] = []
    src = (source or "").strip().lower()
    ext = (external_id or "").strip()
    if src and ext:
        aliases.append(f"{src}:{ext}")
    if track_id:
        aliases.append(f"local:{track_id}")
    return aliases


def run_backfill(
    db: Session,
    *,
    warm_redis: bool = True,
    redis_client=None,
    batch_size: int = 500,
) -> dict[str, int]:
    """Пересчитывает ``rec_item_stats`` и ``rec_user_profile`` из истории БД и прогревает Redis."""
    # 1. Справочник треков (для genre и двустороннего сопоставления external <-> local)
    tracks_by_id: dict[str, tuple[Optional[str], Optional[str], Optional[str], Optional[str], Optional[str]]] = {}
    ext_to_id: dict[tuple[str, str], str] = {}
    local_to_ext: dict[str, tuple[str, str]] = {}
    for tid, src, ext, genre, artist, title in db.execute(
        select(Track.id, Track.source, Track.external_id, Track.genre, Track.artist, Track.title)
    ).all():
        t_key = str(tid)
        tracks_by_id[t_key] = (src, ext, genre, artist, title)
        if src and ext:
            pair = (src.strip().lower(), ext.strip())
            ext_to_id[pair] = t_key
            local_to_ext[t_key] = pair

    # 2. Собираем события по позиции (и fallback без position) в хронологическом порядке
    ev_rows = db.execute(
        select(
            recommendation_events.c.user_id,
            recommendation_events.c.surface,
            recommendation_events.c.request_id,
            recommendation_events.c.position,
            recommendation_events.c.track_id,
            recommendation_events.c.source,
            recommendation_events.c.external_id,
            recommendation_events.c.event_type,
            recommendation_events.c.value,
        )
        .where(
            recommendation_events.c.request_id.is_not(None),
            recommendation_events.c.event_type.in_(FEEDBACK_EVENT_TYPES),
        )
        .order_by(recommendation_events.c.occurred_at, recommendation_events.c.id)
    ).all()

    event_index = index_feedback_events(
        ev_rows,
        user_id_of=lambda ev: ev[0],
        surface_of=lambda ev: ev[1],
        request_id_of=lambda ev: ev[2],
        position_of=lambda ev: ev[3],
        track_id_of=lambda ev: ev[4],
        source_of=lambda ev: ev[5],
        external_id_of=lambda ev: ev[6],
        event_type_of=lambda ev: ev[7],
        ext_to_local=ext_to_id,
        local_to_ext=local_to_ext,
    )

    # 3. Проходим все показы в хронологическом порядке и накапливаем счётчики
    imp_rows = db.execute(
        select(
            recommendation_impressions.c.user_id,
            recommendation_impressions.c.surface,
            recommendation_impressions.c.request_id,
            recommendation_impressions.c.position,
            recommendation_impressions.c.track_id,
            recommendation_impressions.c.source,
            recommendation_impressions.c.external_id,
            recommendation_impressions.c.artist,
            recommendation_impressions.c.title,
            recommendation_impressions.c.features,
        )
        .where(recommendation_impressions.c.request_id.is_not(None))
        .order_by(recommendation_impressions.c.shown_at, recommendation_impressions.c.position)
    ).all()

    valid_users = set(str(u) for u in db.scalars(select(User.id)).all())
    item_agg: dict[str, list[float]] = {}
    user_profiles: dict[str, dict[str, Any]] = {}
    recent_pos_by_user: dict[str, list[str]] = {}
    labeled_count = 0

    for user_id, surface, req_id, position, track_id, source, external_id, artist, title, features in imp_rows:
        uid = str(user_id)
        if uid not in valid_users:
            continue
        tid = str(track_id) if track_id else None
        src = (source or "").strip().lower() or None
        ext = (external_id or "").strip() or None
        tmeta = tracks_by_id.get(tid) if tid else None
        if tmeta is None and src and ext:
            mapped_id = ext_to_id.get((src, ext))
            if mapped_id:
                tmeta = tracks_by_id.get(mapped_id)
        if tmeta and (not src or src == "local") and tmeta[0] and tmeta[1]:
            src, ext = tmeta[0].strip().lower(), tmeta[1].strip()

        matched = event_index.outcome_for(
            user_id=uid,
            surface=surface,
            request_id=req_id,
            position=position,
            track_id=tid,
            source=src,
            external_id=ext,
            ext_to_local=ext_to_id,
            local_to_ext=local_to_ext,
            event_type_of=lambda ev: ev[7],
            value_of=lambda ev: ev[8],
        )
        if matched is None:
            continue
        tracker, matched_events = matched
        if tracker.label is None:
            continue

        labeled_count += 1
        y = 1.0 if tracker.good else 0.0
        art = artist or (tmeta[3] if tmeta else "")
        ttl = title or (tmeta[4] if tmeta else "")
        gen = tmeta[2] if tmeta else None
        fdict = features if isinstance(features, dict) else {}

        item_key = canonical_item_key(
            track_id=tid,
            source=src,
            external_id=ext,
            artist=art,
            title=ttl,
        )
        ist = item_agg.setdefault(item_key, [0, 0.0])
        ist[0] += 1
        ist[1] += y

        prof = user_profiles.setdefault(uid, empty_user_profile())
        prof["u"][0] += 1
        prof["u"][1] = round(prof["u"][1] + y, 4)

        ak = canonical_artist_key(art)
        ua = prof["ua"].setdefault(ak, [0, 0.0])
        ua[0] += 1
        ua[1] = round(ua[1] + y, 4)

        ok = canonical_origin_key(fdict.get("origin"), src)
        uo = prof["uo"].setdefault(ok, [0, 0.0])
        uo[0] += 1
        uo[1] = round(uo[1] + y, 4)

        gk = canonical_genre_key(gen)
        ug = prof["ug"].setdefault(gk, [0, 0.0])
        ug[0] += 1
        ug[1] = round(ug[1] + y, 4)

        raw_script = str(fdict.get("script") or "").strip().lower()
        if raw_script not in ("cyr", "lat"):
            raw_script = str(script_of(art, ttl) or "other").strip().lower() or "other"
        us = prof.setdefault("us", {}).setdefault(raw_script, [0, 0.0])
        us[0] += 1
        us[1] = round(us[1] + y, 4)

        has_fskip = any(
            (ev[7] == "dislike")
            or (ev[7] == "skip" and (ev[8] is None or float(ev[8]) < 0.15))
            for ev in matched_events
        )
        if has_fskip and ak and ak != "unknown":
            ua_fskip = prof.setdefault("ua_fskip", {})
            ua_fskip[ak] = int(ua_fskip.get(ak, 0)) + 1

        prof["prev_target_2"] = float(prof["prev_target_1"])
        prof["prev_target_1"] = y
        if y >= 0.5:
            rec_list = recent_pos_by_user.setdefault(uid, [])
            rec_list.append(item_key)
            if len(rec_list) > RECENT_POS_MAXLEN:
                del rec_list[:-RECENT_POS_MAXLEN]

    # 4. Записываем батчами в Postgres
    now = datetime.now(timezone.utc)
    item_rows = [
        {"item_key": k, "cnt": int(v[0]), "pos_sum": float(v[1]), "updated_at": now}
        for k, v in item_agg.items()
    ]
    for start in range(0, len(item_rows), batch_size):
        chunk = item_rows[start : start + batch_size]
        stmt = _upsert(db, rec_item_stats).values(chunk)
        stmt = stmt.on_conflict_do_update(
            index_elements=[rec_item_stats.c.item_key],
            set_={
                "cnt": stmt.excluded.cnt,
                "pos_sum": stmt.excluded.pos_sum,
                "updated_at": stmt.excluded.updated_at,
            },
        )
        db.execute(stmt)

    user_rows = [
        {"user_id": uid, "data": data, "updated_at": now}
        for uid, data in user_profiles.items()
    ]
    for start in range(0, len(user_rows), batch_size):
        chunk = user_rows[start : start + batch_size]
        stmt = _upsert(db, rec_user_profile).values(chunk)
        stmt = stmt.on_conflict_do_update(
            index_elements=[rec_user_profile.c.user_id],
            set_={
                "data": stmt.excluded.data,
                "updated_at": stmt.excluded.updated_at,
            },
        )
        db.execute(stmt)

    db.commit()

    warmed = {"items": 0, "users": 0}
    if warm_redis:
        warmed = warm_redis_from_postgres(db, client=redis_client)
        if recent_pos_by_user:
            from app.cache import redis_client as default_redis

            r = redis_client or default_redis
            for uid, items_seq in recent_pos_by_user.items():
                # Список собран от старых к новым. LPUSH развернёт его при записи.
                # Не оставляем хвост от прошлого пересчёта у коротких историй.
                seq = items_seq[-RECENT_POS_MAXLEN:]
                if not seq:
                    continue
                rkey = recent_pos_redis_key(uid)
                pipe = r.pipeline(transaction=True)
                for ik in seq:
                    pipe.lpush(rkey, ik)
                pipe.ltrim(rkey, 0, len(seq) - 1)
                pipe.expire(rkey, USER_PROFILE_TTL)
                pipe.execute()

    stats = {
        "labeled_impressions": labeled_count,
        "pg_items": len(item_rows),
        "pg_users": len(user_rows),
        "redis_items": warmed["items"],
        "redis_users": warmed["users"],
    }
    logger.info("backfill complete: %s", stats)
    return stats


def main() -> None:
    parser = argparse.ArgumentParser(description="Backfill rec_item_stats & rec_user_profile and warm Redis")
    parser.add_argument("--no-redis", action="store_true", help="Не прогревать Redis после записи в Postgres")
    parser.add_argument("--batch-size", type=int, default=500, help="Размер батча upsert в Postgres")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    with SessionLocal() as db:
        result = run_backfill(db, warm_redis=not args.no_redis, batch_size=args.batch_size)
    print(result)


if __name__ == "__main__":
    main()
