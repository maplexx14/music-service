"""Инфраструктура онлайн-счётчиков рекомендательной системы (Этап 1).

Хранилище в Redis:
- ``rec:item_stats`` — Hash ``{item_key: "cnt:pos_sum"}`` для всех треков каталога.
- ``rec:user:{user_id}`` — JSON профиля ``{u, ua, uo, ug, prev_target_1, prev_target_2}``.
- ``rec:sess:{sess_key}`` — JSON ``{step, ts}`` с TTL 2 часа (7200 с).
- ``rec:out:{user_id}:{scope}:{item_key}`` — идемпотентный трекер исхода позиции
  (``OutcomeTracker``), исключающий двойной инкремент при парных событиях
  фронта (например, ``skip`` + ``listen`` при уходе с трека).
- ``rec:dirty:users`` и ``rec:dirty:items`` — множества изменённых ключей для
  фонового батч-сброса в таблицы Postgres ``rec_user_profile`` и ``rec_item_stats``
  раз в 1–5 минут.

Чтение на инференсе:
- ``fetch_batch_features_state`` забирает профиль пользователя, состояние сессии
  и статистику всех 100–200 кандидатов ОДНИМ Redis pipeline (1 сетевой round-trip).
"""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import json
import logging
import os
import time
from typing import Any, Mapping, Optional, Sequence

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from app.cache import redis_client
from app.feedback_labels import FEEDBACK_EVENT_TYPES, OutcomeTracker
from app.lang import script_of
from app.models import Track, rec_item_stats, rec_user_profile
from app.rec_features import (
    SESSION_TTL_SECONDS,
    canonical_artist_key,
    canonical_genre_key,
    canonical_item_key,
    canonical_origin_key,
    empty_user_profile,
    parse_counter_pair,
)

logger = logging.getLogger(__name__)

ITEM_STATS_KEY = "rec:item_stats"
USER_KEY_FMT = "rec:user:{}"
RECENT_POS_KEY_FMT = "rec:user:recent_pos:{}"
RECENT_POS_MAXLEN = 20
RECENT_NEG_KEY_FMT = "rec:user:recent_neg:{}"
RECENT_NEG_MAXLEN = 8
RECENT_NEG_TTL = SESSION_TTL_SECONDS  # 2 часа: скипы влияют на текущую сессию, не банят жанр навсегда
FAST_SKIP_ARTISTS_KEY_FMT = "rec:user:fskip_artists:{}"
FAST_SKIP_ARTISTS_V2_KEY_FMT = "rec:user:fskip_artists:v2:{}"
FAST_SKIP_ITEMS_KEY_FMT = "rec:user:fskip_items:v2:{}"
PROTECTED_ARTIST_SKIP_LIMIT = 3
CONSEC_FSKIP_KEY_FMT = "rec:user:consec_fskip:{}"
RESCUE_ANCHOR_KEY_FMT = "rec:user:rescue_anchor:{}"
CONSEC_FSKIP_TTL = 1800  # 30 минут
RESCUE_ANCHOR_TTL = 900  # 15 минут
RESCUE_ANCHOR_THRESHOLD = 3
SESS_KEY_FMT = "rec:sess:{}"
OUTCOME_KEY_FMT = "rec:out:{}:{}:{}"
DIRTY_USERS_KEY = "rec:dirty:users"
DIRTY_ITEMS_KEY = "rec:dirty:items"
FLUSH_LOCK_KEY = "rec:flush:lock"

USER_PROFILE_TTL = 30 * 24 * 3600  # 30 суток в Redis (персистентная копия в Postgres)
OUTCOME_TRACKER_TTL = 24 * 3600
FLUSH_INTERVAL_SEC = int(os.getenv("REC_STATS_FLUSH_SEC", "120"))  # 2 минуты (в окне 1–5 мин)


def _decode(raw: Any) -> Optional[str]:
    if raw is None:
        return None
    if isinstance(raw, bytes):
        return raw.decode("utf-8", "ignore")
    return str(raw)


def format_counter_pair(cnt: int, pos_sum: float) -> str:
    return f"{max(0, int(cnt))}:{max(0.0, round(float(pos_sum), 4))}"


def user_redis_key(user_id: str) -> str:
    return USER_KEY_FMT.format(user_id)


def recent_pos_redis_key(user_id: str) -> str:
    return RECENT_POS_KEY_FMT.format(user_id)


def recent_neg_redis_key(user_id: str) -> str:
    return RECENT_NEG_KEY_FMT.format(user_id)


def get_recent_positive_items(user_id: str, *, limit: int = RECENT_POS_MAXLEN, client=None) -> list[str]:
    """Возвращает последние ``limit`` лайкнутых/дослушанных item_key пользователя (самый свежий первым)."""
    r = client or redis_client
    try:
        raw = r.lrange(recent_pos_redis_key(user_id), 0, max(0, int(limit) - 1))
        if not raw:
            return []
        return [val for val in (_decode(x) for x in raw) if val]
    except Exception:  # noqa: BLE001
        return []


def get_recent_negative_items(user_id: str, *, limit: int = RECENT_NEG_MAXLEN, client=None) -> list[str]:
    """Возвращает последние ``limit`` скипнутых/дизлайкнутых item_key в текущей сессии (TTL 2ч)."""
    r = client or redis_client
    try:
        raw = r.lrange(recent_neg_redis_key(user_id), 0, max(0, int(limit) - 1))
        if not raw:
            return []
        return [val for val in (_decode(x) for x in raw) if val]
    except Exception:  # noqa: BLE001
        return []


def _parse_fskip_items_entry(raw: Any, now_val: float) -> tuple[float, list[str]]:
    dec = _decode(raw)
    if not dec:
        return 0.0, []
    try:
        parsed = json.loads(dec)
        if not isinstance(parsed, Mapping):
            return 0.0, []
        exp = float(parsed.get("exp") or 0.0)
        if exp <= now_val:
            return 0.0, []
        items = [str(x) for x in (parsed.get("items") or []) if x]
        return exp, items
    except (TypeError, ValueError):
        return 0.0, []


def get_fast_skip_artists(
    user_id: str,
    *,
    protected: Optional[set[str] | list[str] | tuple[str, ...]] = None,
    now_ts: Optional[float] = None,
    client=None,
) -> set[str]:
    """Артисты на 2-часовом сессионном кулдауне после быстрого скипа (<15%) или дизлайка.

    Срок истечения хранится отдельно для каждого артиста (hash ``akey -> exp_ts``).
    Если передан ``protected``, защищённый артист исключается только после
    ``PROTECTED_ARTIST_SKIP_LIMIT`` различных быстро пропущенных треков.
    """
    r = client or redis_client
    now_val = float(now_ts if now_ts is not None else time.time())
    protected_keys = {
        canonical_artist_key(name) for name in (protected or ()) if name
    }
    try:
        raw_map = r.hgetall(FAST_SKIP_ARTISTS_V2_KEY_FMT.format(user_id))
        if not raw_map:
            return set()
        active: set[str] = set()
        for raw_k, raw_v in raw_map.items():
            akey = _decode(raw_k)
            exp_s = _decode(raw_v)
            if not akey or not exp_s:
                continue
            try:
                if float(exp_s) > now_val:
                    active.add(akey)
            except (TypeError, ValueError):
                continue
        if active and protected_keys:
            check = active & protected_keys
            if check:
                raw_items_map = r.hgetall(FAST_SKIP_ITEMS_KEY_FMT.format(user_id)) or {}
                items_decoded = {_decode(k): v for k, v in raw_items_map.items()}
                for akey in check:
                    _exp, items = _parse_fskip_items_entry(items_decoded.get(akey), now_val)
                    if len(items) < PROTECTED_ARTIST_SKIP_LIMIT:
                        active.discard(akey)
        return active
    except Exception:  # noqa: BLE001
        return set()


def has_rescue_anchor(user_id: str, *, client=None) -> bool:
    r = client or redis_client
    try:
        return bool(r.get(RESCUE_ANCHOR_KEY_FMT.format(user_id)))
    except Exception:  # noqa: BLE001
        return False


def consume_rescue_anchor(user_id: str, *, client=None) -> bool:
    """Атомарно читает и сбрасывает флаг «спасательного якоря» после 3 быстрых скипов подряд."""
    r = client or redis_client
    key = RESCUE_ANCHOR_KEY_FMT.format(user_id)
    try:
        if not r.get(key):
            return False
        if hasattr(r, "delete"):
            r.delete(key)
        return True
    except Exception:  # noqa: BLE001
        return False


def session_redis_key(sess_key: str) -> str:
    return SESS_KEY_FMT.format(sess_key)


def resolve_sess_key(user_id: str, session_id: Optional[str] = None) -> str:
    sid = (session_id or "").strip()
    return sid if sid else str(user_id)


def _load_user_profile_from_db(db: Optional[Session], user_id: str) -> Optional[dict[str, Any]]:
    if db is None:
        return None
    try:
        row = db.execute(
            select(rec_user_profile.c.data).where(rec_user_profile.c.user_id == user_id)
        ).scalar_one_or_none()
        if isinstance(row, dict):
            base = empty_user_profile()
            base.update(row)
            return base
        if isinstance(row, str):
            parsed = json.loads(row)
            if isinstance(parsed, dict):
                base = empty_user_profile()
                base.update(parsed)
                return base
    except Exception:  # noqa: BLE001
        logger.debug("rec_user_profile db fallback failed user=%s", user_id, exc_info=True)
    return None


def fetch_batch_features_state(
    user_id: str,
    item_keys: Sequence[str],
    *,
    session_id: Optional[str] = None,
    now_ts: Optional[float] = None,
    db: Optional[Session] = None,
    client=None,
) -> tuple[dict[str, Any], int, float, list[tuple[int, float]]]:
    """Забирает фичи пользователя, сессии и всех 100–200 кандидатов одним Redis pipeline.

    Возвращает: ``(user_profile, sess_step, sess_dt, [(item_cnt, item_pos_sum), ...])``.
    """
    r = client or redis_client
    now_val = float(now_ts if now_ts is not None else time.time())
    sess_key = resolve_sess_key(user_id, session_id)
    keys_list = list(item_keys)

    raw_user = None
    raw_sess = None
    raw_items: list[Any] = [None] * len(keys_list)

    try:
        pipe = r.pipeline(transaction=False)
        pipe.get(user_redis_key(user_id))
        pipe.get(session_redis_key(sess_key))
        if keys_list:
            pipe.hmget(ITEM_STATS_KEY, keys_list)
        results = pipe.execute()
        raw_user = results[0]
        raw_sess = results[1]
        if keys_list and len(results) > 2 and isinstance(results[2], list):
            raw_items = results[2]
    except Exception:  # noqa: BLE001 — деградируем мягко без падения выдачи
        logger.warning("rec_stats redis pipeline failed user=%s", user_id, exc_info=True)

    # 1. Профиль пользователя (с фолбэком в Postgres при холодном промахе Redis)
    profile: Optional[dict[str, Any]] = None
    decoded_user = _decode(raw_user)
    if decoded_user:
        try:
            parsed = json.loads(decoded_user)
            if isinstance(parsed, dict):
                profile = empty_user_profile()
                profile.update(parsed)
        except (TypeError, ValueError):
            profile = None

    if profile is None:
        profile = _load_user_profile_from_db(db, user_id)
        if profile is not None:
            try:
                r.set(user_redis_key(user_id), json.dumps(profile, ensure_ascii=False), ex=USER_PROFILE_TTL)
            except Exception:  # noqa: BLE001
                pass
        else:
            profile = empty_user_profile()

    # 2. Состояние сессии (TTL 2 часа)
    sess_step = 0
    sess_dt: Optional[float] = None
    decoded_sess = _decode(raw_sess)
    if decoded_sess:
        try:
            sdata = json.loads(decoded_sess)
            if isinstance(sdata, Mapping):
                last_ts = float(sdata.get("ts") or 0.0)
                if last_ts > 0:
                    age = max(0.0, now_val - last_ts)
                    if age <= SESSION_TTL_SECONDS:
                        sess_step = max(0, int(sdata.get("step") or 0))
                        sess_dt = age
        except (TypeError, ValueError):
            pass

    # 3. Счётчики кандидатов каталога
    item_pairs = [parse_counter_pair(val) for val in raw_items]
    return profile, sess_step, sess_dt, item_pairs


def record_impression_session(
    user_id: str,
    *,
    session_id: Optional[str] = None,
    step_inc: int = 1,
    now_ts: Optional[float] = None,
    client=None,
) -> dict[str, Any]:
    """Write Path (показ трека): обновляет ``rec:sess:{sess_key}`` (step, ts, TTL 2 часа)."""
    r = client or redis_client
    now_val = float(now_ts if now_ts is not None else time.time())
    skey = session_redis_key(resolve_sess_key(user_id, session_id))
    step = 0
    try:
        raw = _decode(r.get(skey))
        if raw:
            prev = json.loads(raw)
            if isinstance(prev, Mapping):
                prev_ts = float(prev.get("ts") or 0.0)
                if prev_ts > 0 and (now_val - prev_ts) <= SESSION_TTL_SECONDS:
                    step = max(0, int(prev.get("step") or 0))
        new_state = {"step": step + max(1, int(step_inc)), "ts": round(now_val, 3)}
        r.set(skey, json.dumps(new_state), ex=SESSION_TTL_SECONDS)
        return new_state
    except Exception:  # noqa: BLE001
        logger.warning("rec_stats session update failed user=%s", user_id, exc_info=True)
        return {"step": step + max(1, int(step_inc)), "ts": round(now_val, 3)}


def _apply_counter_delta(mapping: dict[str, Any], key: str, d_cnt: int, d_pos: float) -> None:
    if not key:
        return
    cnt, pos = parse_counter_pair(mapping.get(key))
    new_cnt = max(0, cnt + d_cnt)
    new_pos = max(0.0, min(float(new_cnt), round(pos + d_pos, 4)))
    mapping[key] = [new_cnt, new_pos]


def record_feedback_event(
    *,
    user_id: str,
    event_type: str,
    value: Optional[float] = None,
    track_id: Optional[str] = None,
    source: Optional[str] = None,
    external_id: Optional[str] = None,
    artist: Optional[str] = None,
    title: Optional[str] = None,
    genre: Optional[str] = None,
    origin: Optional[str] = None,
    script: Optional[str] = None,
    protected_artist: Optional[bool] = None,
    request_id: Optional[str] = None,
    session_id: Optional[str] = None,
    now_ts: Optional[float] = None,
    db: Optional[Session] = None,
    client=None,
) -> bool:
    """Write Path (фидбек): обновляет счётчики в Redis (u, ua, uo, ug, item_stats) и prev_target_1/2.

    Возвращает ``True``, если событие изменило итоговую разметку позиции и счётчики обновились.
    При ``event_type == "impression"`` обновляет ``rec:sess:{sess_key}`` (TTL 2 часа).
    """
    if event_type == "impression":
        record_impression_session(user_id, session_id=session_id, step_inc=1, client=client)
        return True

    if event_type not in FEEDBACK_EVENT_TYPES:
        return False

    r = client or redis_client

    # Дообогащаем метаданные по локальному Track, если событие пришло только с track_id
    src = (source or "").strip().lower() or None
    ext = (external_id or "").strip() or None
    art = artist
    ttl = title
    gen = genre
    if db is not None and track_id and (not src or src == "local" or not ext or not art or not gen):
        try:
            track = db.get(Track, track_id)
            if track is not None:
                if not src or src == "local" or not ext:
                    src = track.source or src
                    ext = track.external_id or ext
                art = art or track.artist
                ttl = ttl or track.title
                gen = gen or track.genre
        except Exception:  # noqa: BLE001
            pass

    item_key = canonical_item_key(
        track_id=track_id,
        source=src,
        external_id=ext,
        artist=art,
        title=ttl,
    )
    if item_key == "unknown":
        return False

    now_val = float(now_ts if now_ts is not None else time.time())
    scope = (request_id or "").strip() or f"direct:{int(now_val // 600)}"
    out_key = OUTCOME_KEY_FMT.format(user_id, scope, item_key)

    try:
        # Восстанавливаем состояние OutcomeTracker по данной позиции
        tracker = OutcomeTracker()
        applied_label: Optional[str] = None
        prev_fast_skip = False
        raw_out = _decode(r.get(out_key))
        if raw_out:
            saved = json.loads(raw_out)
            if isinstance(saved, Mapping):
                tracker.explicit = saved.get("explicit")
                comp = saved.get("completion")
                tracker.completion = float(comp) if comp is not None else None
                tracker.skipped = bool(saved.get("skipped", False))
                applied_label = saved.get("applied")
                prev_fast_skip = bool(saved.get("fast_skip", False))

        tracker.add(event_type, value)
        new_label = tracker.label
        is_fast_skip_event = event_type == "dislike" or (
            event_type == "skip" and (value is None or float(value) < 0.15)
        )
        new_fast_skip = prev_fast_skip or is_fast_skip_event
        should_record_fast_skip = (new_label == "bad") and is_fast_skip_event and not prev_fast_skip

        # Сохраняем обновлённый трекер исхода позиции
        r.set(
            out_key,
            json.dumps(
                {
                    "explicit": tracker.explicit,
                    "completion": tracker.completion,
                    "skipped": tracker.skipped,
                    "applied": new_label,
                    "fast_skip": new_fast_skip,
                }
            ),
            ex=OUTCOME_TRACKER_TTL,
        )

        old_cnt = 1 if applied_label in ("good", "bad") else 0
        old_pos = 1.0 if applied_label == "good" else 0.0
        new_cnt = 1 if new_label in ("good", "bad") else 0
        new_pos = 1.0 if new_label == "good" else 0.0

        d_cnt = new_cnt - old_cnt
        d_pos = new_pos - old_pos
        label_changed = new_label != applied_label and (d_cnt != 0 or d_pos != 0.0)
        if not label_changed and not should_record_fast_skip:
            return False

        # Читаем текущий профиль и item_stats одним pipeline
        ukey = user_redis_key(user_id)
        pipe = r.pipeline(transaction=False)
        pipe.get(ukey)
        pipe.hget(ITEM_STATS_KEY, item_key)
        raw_prof, raw_item = pipe.execute()

        profile: Optional[dict[str, Any]] = None
        dec_prof = _decode(raw_prof)
        if dec_prof:
            try:
                parsed = json.loads(dec_prof)
                if isinstance(parsed, dict):
                    profile = empty_user_profile()
                    profile.update(parsed)
            except (TypeError, ValueError):
                profile = None
        if profile is None:
            profile = _load_user_profile_from_db(db, user_id) or empty_user_profile()

        akey = canonical_artist_key(art)
        if label_changed:
            u_cnt, u_pos = parse_counter_pair(profile.get("u"))
            u_new_cnt = max(0, u_cnt + d_cnt)
            u_new_pos = max(0.0, min(float(u_new_cnt), round(u_pos + d_pos, 4)))
            profile["u"] = [u_new_cnt, u_new_pos]

            ua = profile.setdefault("ua", {})
            uo = profile.setdefault("uo", {})
            ug = profile.setdefault("ug", {})
            us = profile.setdefault("us", {})
            _apply_counter_delta(ua, akey, d_cnt, d_pos)
            _apply_counter_delta(uo, canonical_origin_key(origin, src), d_cnt, d_pos)
            _apply_counter_delta(ug, canonical_genre_key(gen), d_cnt, d_pos)
            raw_script = (script or "").strip().lower()
            if raw_script not in ("cyr", "lat"):
                raw_script = str(script_of(art or "", ttl or "") or "other").strip().lower() or "other"
            _apply_counter_delta(us, raw_script, d_cnt, d_pos)

            # Сдвигаем prev_target_1/2 при новом исходе, либо корректируем prev_target_1 при пересмотре оценки
            if applied_label is None and new_label in ("good", "bad"):
                profile["prev_target_2"] = float(profile.get("prev_target_1", -1.0))
                profile["prev_target_1"] = new_pos
            elif applied_label is not None and new_label in ("good", "bad"):
                profile["prev_target_1"] = new_pos

        if should_record_fast_skip and akey and akey != "unknown":
            ua_fskip = profile.setdefault("ua_fskip", {})
            ua_fskip[akey] = int(ua_fskip.get(akey, 0)) + 1

        i_cnt, i_pos = parse_counter_pair(raw_item)
        i_new_cnt = max(0, i_cnt + d_cnt) if label_changed else i_cnt
        i_new_pos = max(0.0, min(float(i_new_cnt), round(i_pos + d_pos, 4))) if label_changed else i_pos

        wpipe = r.pipeline(transaction=True)
        wpipe.set(ukey, json.dumps(profile, ensure_ascii=False), ex=USER_PROFILE_TTL)
        wpipe.sadd(DIRTY_USERS_KEY, str(user_id))
        if label_changed:
            wpipe.hset(ITEM_STATS_KEY, item_key, format_counter_pair(i_new_cnt, i_new_pos))
            wpipe.sadd(DIRTY_ITEMS_KEY, item_key)
        if label_changed and new_label == "good":
            rkey = recent_pos_redis_key(user_id)
            wpipe.lpush(rkey, item_key)
            wpipe.ltrim(rkey, 0, RECENT_POS_MAXLEN - 1)
            wpipe.expire(rkey, USER_PROFILE_TTL)
            # Позитив по треку снимает его из списка недавних скипов текущей сессии
            if hasattr(wpipe, "lrem"):
                wpipe.lrem(recent_neg_redis_key(user_id), 0, item_key)
            if akey and akey != "unknown":
                if hasattr(wpipe, "srem"):
                    wpipe.srem(FAST_SKIP_ARTISTS_KEY_FMT.format(user_id), akey)
                if hasattr(wpipe, "hdel"):
                    wpipe.hdel(FAST_SKIP_ARTISTS_V2_KEY_FMT.format(user_id), akey)
                    wpipe.hdel(FAST_SKIP_ITEMS_KEY_FMT.format(user_id), akey)
            if hasattr(wpipe, "delete"):
                wpipe.delete(CONSEC_FSKIP_KEY_FMT.format(user_id))
        elif label_changed and new_label == "bad":
            nkey = recent_neg_redis_key(user_id)
            wpipe.lpush(nkey, item_key)
            wpipe.ltrim(nkey, 0, RECENT_NEG_MAXLEN - 1)
            wpipe.expire(nkey, RECENT_NEG_TTL)
        wpipe.execute()

        # Обновляем per-artist множество быстрых скипов и защиту любимых артистов
        if should_record_fast_skip:
            if akey and akey != "unknown":
                items_hkey = FAST_SKIP_ITEMS_KEY_FMT.format(user_id)
                artists_hkey = FAST_SKIP_ARTISTS_V2_KEY_FMT.format(user_id)
                try:
                    _prev_exp, items = _parse_fskip_items_entry(r.hget(items_hkey, akey), now_val)
                    if item_key not in items:
                        items.append(item_key)
                    exp_ts = now_val + RECENT_NEG_TTL
                    r.hset(items_hkey, akey, json.dumps({"exp": exp_ts, "items": items}))
                    r.expire(items_hkey, RECENT_NEG_TTL)
                    if not protected_artist or len(items) >= PROTECTED_ARTIST_SKIP_LIMIT:
                        r.hset(artists_hkey, akey, str(exp_ts))
                        r.expire(artists_hkey, RECENT_NEG_TTL)
                except Exception:  # noqa: BLE001
                    pass
            if hasattr(r, "incr"):
                try:
                    ckey = CONSEC_FSKIP_KEY_FMT.format(user_id)
                    streak = int(r.incr(ckey) or 0)
                    r.expire(ckey, CONSEC_FSKIP_TTL)
                    if streak >= RESCUE_ANCHOR_THRESHOLD:
                        r.set(RESCUE_ANCHOR_KEY_FMT.format(user_id), "1", ex=RESCUE_ANCHOR_TTL)
                        if hasattr(r, "delete"):
                            r.delete(ckey)
                except Exception:  # noqa: BLE001
                    pass
        return label_changed or should_record_fast_skip
    except Exception:  # noqa: BLE001
        logger.warning("rec_stats feedback update failed user=%s item=%s", user_id, item_key, exc_info=True)
        return False


def _upsert_stmt(db: Session, table):
    dialect = db.get_bind().dialect.name
    return pg_insert(table) if dialect == "postgresql" else sqlite_insert(table)


def _pop_set_batch(r, key: str, count: int) -> list[str]:
    popped = r.spop(key, count)
    if not popped:
        return []
    if isinstance(popped, (bytes, str)):
        val = _decode(popped)
        return [val] if val else []
    out = []
    for elem in popped:
        val = _decode(elem)
        if val:
            out.append(val)
    return out


def flush_dirty_to_postgres(
    db: Session,
    *,
    client=None,
    user_batch_size: int = 500,
    item_batch_size: int = 2000,
    require_lock: bool = False,
) -> dict[str, int]:
    """Батч-сброс изменённых счётчиков из Redis в Postgres (rec_user_profile, rec_item_stats)."""
    r = client or redis_client
    if require_lock:
        try:
            acquired = r.set(FLUSH_LOCK_KEY, str(os.getpid()), nx=True, ex=max(30, FLUSH_INTERVAL_SEC - 5))
            if not acquired:
                return {"users": 0, "items": 0}
        except Exception:  # noqa: BLE001
            return {"users": 0, "items": 0}

    dirty_users: list[str] = []
    dirty_items: list[str] = []
    try:
        dirty_users = _pop_set_batch(r, DIRTY_USERS_KEY, user_batch_size)
        dirty_items = _pop_set_batch(r, DIRTY_ITEMS_KEY, item_batch_size)
    except Exception:  # noqa: BLE001
        logger.warning("rec_stats failed popping dirty sets", exc_info=True)
        return {"users": 0, "items": 0}

    if not dirty_users and not dirty_items:
        return {"users": 0, "items": 0}

    now = datetime.now(timezone.utc)
    flushed_users = 0
    flushed_items = 0

    try:
        if dirty_items:
            raw_vals = r.hmget(ITEM_STATS_KEY, dirty_items)
            item_rows = []
            for ikey, raw_v in zip(dirty_items, raw_vals):
                if raw_v is None:
                    continue
                cnt, pos_sum = parse_counter_pair(raw_v)
                item_rows.append(
                    {
                        "item_key": ikey,
                        "cnt": cnt,
                        "pos_sum": pos_sum,
                        "updated_at": now,
                    }
                )
            if item_rows:
                stmt = _upsert_stmt(db, rec_item_stats).values(item_rows)
                stmt = stmt.on_conflict_do_update(
                    index_elements=[rec_item_stats.c.item_key],
                    set_={
                        "cnt": stmt.excluded.cnt,
                        "pos_sum": stmt.excluded.pos_sum,
                        "updated_at": stmt.excluded.updated_at,
                    },
                )
                db.execute(stmt)
                flushed_items = len(item_rows)

        if dirty_users:
            from app.models import User

            existing_users = set(
                db.scalars(select(User.id).where(User.id.in_(dirty_users))).all()
            )
            valid_users = [u for u in dirty_users if u in existing_users]
            if valid_users:
                pipe = r.pipeline(transaction=False)
                for uid in valid_users:
                    pipe.get(user_redis_key(uid))
                raw_profiles = pipe.execute()
                user_rows = []
                for uid, raw_p in zip(valid_users, raw_profiles):
                    dec = _decode(raw_p)
                    if not dec:
                        continue
                    try:
                        pdata = json.loads(dec)
                    except (TypeError, ValueError):
                        continue
                    if isinstance(pdata, dict):
                        user_rows.append(
                            {
                                "user_id": uid,
                                "data": pdata,
                                "updated_at": now,
                            }
                        )
                if user_rows:
                    stmt = _upsert_stmt(db, rec_user_profile).values(user_rows)
                    stmt = stmt.on_conflict_do_update(
                        index_elements=[rec_user_profile.c.user_id],
                        set_={
                            "data": stmt.excluded.data,
                            "updated_at": stmt.excluded.updated_at,
                        },
                    )
                    db.execute(stmt)
                    flushed_users = len(user_rows)

        db.commit()
        if flushed_users or flushed_items:
            logger.info("rec_stats flushed users=%d items=%d to Postgres", flushed_users, flushed_items)
        return {"users": flushed_users, "items": flushed_items}
    except Exception:  # noqa: BLE001
        db.rollback()
        logger.exception("rec_stats Postgres flush failed; restoring dirty keys")
        try:
            if dirty_users:
                r.sadd(DIRTY_USERS_KEY, *dirty_users)
            if dirty_items:
                r.sadd(DIRTY_ITEMS_KEY, *dirty_items)
        except Exception:  # noqa: BLE001
            pass
        return {"users": 0, "items": 0}


async def periodic_flush_loop(session_factory, interval_sec: int = FLUSH_INTERVAL_SEC) -> None:
    """Фоновый цикл сброса счётчиков Redis -> Postgres раз в 1–5 минут."""
    interval = max(15, int(interval_sec))
    while True:
        await asyncio.sleep(interval)
        def _run_once() -> None:
            with session_factory() as db:
                flush_dirty_to_postgres(db, require_lock=True)
        try:
            await asyncio.to_thread(_run_once)
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            logger.exception("rec_stats periodic flush error")


def warm_redis_from_postgres(db: Session, *, client=None, chunk_size: int = 1000) -> dict[str, int]:
    """Прогревает Redis (``rec:item_stats``, ``rec:user:{id}``) из таблиц Postgres."""
    r = client or redis_client
    item_count = 0
    user_count = 0

    rows = db.execute(select(rec_item_stats.c.item_key, rec_item_stats.c.cnt, rec_item_stats.c.pos_sum)).all()
    for start in range(0, len(rows), chunk_size):
        mapping = {
            ikey: format_counter_pair(cnt, pos_sum)
            for ikey, cnt, pos_sum in rows[start : start + chunk_size]
            if ikey
        }
        if mapping:
            r.hset(ITEM_STATS_KEY, mapping=mapping)
            item_count += len(mapping)

    urows = db.execute(select(rec_user_profile.c.user_id, rec_user_profile.c.data)).all()
    for start in range(0, len(urows), chunk_size):
        pipe = r.pipeline(transaction=False)
        batch = urows[start : start + chunk_size]
        for uid, data in batch:
            payload = data if isinstance(data, str) else json.dumps(data or empty_user_profile(), ensure_ascii=False)
            pipe.set(user_redis_key(str(uid)), payload, ex=USER_PROFILE_TTL)
        pipe.execute()
        user_count += len(batch)

    return {"items": item_count, "users": user_count}
