"""Time-of-day taste profiles used by recommendation surfaces.

The profile is deliberately small and explainable: feedback in the current
time bucket is aggregated by artist and genre, with both event strength and
recency decay.  It is a ranking hint, never a hard filter.
"""

from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.artist_utils import artist_key
from app.models import Track, recommendation_events
from app.rec_features import canonical_item_key

BUCKET_HOURS = {
    "morning": tuple(range(5, 11)),
    "day": tuple(range(11, 17)),
    "evening": tuple(range(17, 23)),
    "night": (23, 0, 1, 2, 3, 4),
}

_EVENT_WEIGHTS = {
    "play": 0.35,  # play срабатывает рано; основной вес несут listen/complete/like
    "listen": 1.0,
    "complete": 1.4,
    "like": 2.2,
    "unlike": -2.2,
    "playlist_add": 1.8,
    "skip": -1.25,
    "dislike": -2.4,
    "undislike": 2.4,
}
_HALF_LIFE_DAYS = 45.0
_WINDOW_DAYS = 120
_MAX_ROWS = 5000


def hour_bucket(hour: Optional[int]) -> Optional[str]:
    if hour is None:
        return None
    hour = int(hour)
    if 5 <= hour < 11:
        return "morning"
    if 11 <= hour < 17:
        return "day"
    if 17 <= hour < 23:
        return "evening"
    return "night"


def _utc(value: Any, fallback: datetime) -> datetime:
    if not isinstance(value, datetime):
        return fallback
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _normalise(value: Any) -> str:
    return " ".join(str(value or "").strip().lower().split())


def build_context_profile(
    db: Session,
    user_id: str,
    bucket: Optional[str],
    *,
    now: Optional[datetime] = None,
) -> dict[str, dict[str, float]]:
    """Return bounded artist/genre affinities for one time-of-day bucket."""
    if not bucket or bucket not in BUCKET_HOURS:
        return {"artist": {}, "genre": {}}
    now_utc = _utc(now, datetime.now(timezone.utc))
    cutoff = now_utc - timedelta(days=_WINDOW_DAYS)
    genre_index = None
    try:
        from app import genre_policy

        loaded = genre_policy.load_index()
        genre_index = loaded if loaded else None
    except Exception:  # noqa: BLE001
        genre_index = None
    stmt = (
        select(
            recommendation_events.c.artist,
            recommendation_events.c.event_type,
            recommendation_events.c.value,
            recommendation_events.c.occurred_at,
            recommendation_events.c.track_id,
            recommendation_events.c.source,
            recommendation_events.c.external_id,
            Track.artist,
            Track.genre,
            Track.source,
            Track.external_id,
        )
        .select_from(
            recommendation_events.outerjoin(Track, Track.id == recommendation_events.c.track_id)
        )
        .where(
            recommendation_events.c.user_id == user_id,
            recommendation_events.c.client_hour.in_(BUCKET_HOURS[bucket]),
            recommendation_events.c.occurred_at >= cutoff,
        )
        .order_by(recommendation_events.c.occurred_at.desc())
        .limit(_MAX_ROWS)
    )
    artist_scores: dict[str, float] = {}
    genre_scores: dict[str, float] = {}
    for (
        event_artist,
        event_type,
        value,
        occurred_at,
        track_id,
        ev_source,
        ev_external_id,
        track_artist,
        genre,
        track_source,
        track_external_id,
    ) in db.execute(stmt):
        et_norm = str(event_type or "").lower()
        weight = _EVENT_WEIGHTS.get(et_norm)
        if weight is None:
            continue
        if et_norm == "listen" and value is not None:
            try:
                listen_frac = float(value)
            except (TypeError, ValueError):
                listen_frac = None
            if listen_frac is not None:
                # Фронт шлёт listen при любом уходе с трека, включая мгновенный скип:
                # < 0.25 — негативный сигнал, 0.25..0.55 — нейтрально, >= 0.55 — позитив.
                if listen_frac < 0.25:
                    weight = -0.8
                    value_scale = 1.0
                elif listen_frac < 0.55:
                    continue
                else:
                    value_scale = min(1.5, listen_frac)
            else:
                value_scale = 1.0
        elif et_norm == "skip":
            # Быстрый скип (<0.25) должен штрафовать СИЛЬНЕЕ, а не в 4 раза слабее!
            try:
                skip_frac = max(0.0, min(1.0, float(value))) if value is not None else 0.0
            except (TypeError, ValueError):
                skip_frac = 0.0
            value_scale = 1.0 + max(0.0, 0.25 - skip_frac) * 2.0
        elif et_norm in ("like", "unlike", "dislike", "undislike", "playlist_add", "complete"):
            value_scale = 1.0
        else:
            try:
                value_scale = max(0.25, min(2.0, abs(float(value)))) if value is not None else 1.0
            except (TypeError, ValueError):
                value_scale = 1.0
        age_days = max(0.0, (now_utc - _utc(occurred_at, now_utc)).total_seconds() / 86400.0)
        signal = weight * value_scale * math.exp(-math.log(2.0) * age_days / _HALF_LIFE_DAYS)
        key = artist_key(event_artist or track_artist)
        if key:
            artist_scores[key] = artist_scores.get(key, 0.0) + signal
        genre_key = _normalise(genre)
        if not genre_key and genre_index is not None:
            try:
                from app import genre_policy

                ikey = canonical_item_key(
                    track_id=track_id,
                    source=track_source or ev_source,
                    external_id=track_external_id or ev_external_id,
                )
                info = genre_policy.label(genre_index, ikey, event_artist or track_artist or "")
                fam = genre_policy.family({"style_v1": info})
                if fam:
                    genre_key = _normalise(fam)
            except Exception:  # noqa: BLE001
                pass
        if genre_key:
            genre_scores[genre_key] = genre_scores.get(genre_key, 0.0) + signal

    def bounded(scores: dict[str, float]) -> dict[str, float]:
        # tanh prevents one intense session from overpowering the regular taste profile.
        return {key: math.tanh(value / 3.0) for key, value in scores.items()}

    return {"artist": bounded(artist_scores), "genre": bounded(genre_scores)}


def context_bonus(track: Any, profile: dict[str, dict[str, float]]) -> float:
    """Combine artist and genre context into a bounded ranking hint."""
    is_dict = isinstance(track, dict)
    artist = artist_key(track.get("artist") if is_dict else getattr(track, "artist", None))
    genre = _normalise(track.get("genre") if is_dict else getattr(track, "genre", None))
    if not genre:
        genre_map = profile.get("genre") or {}
        if genre_map:
            try:
                from app import genre_policy

                style_v1 = track.get("style_v1") if is_dict else getattr(track, "style_v1", None)
                fam = genre_policy.family({"style_v1": style_v1}) if style_v1 else None
                if not fam:
                    idx = genre_policy.load_index()
                    if idx:
                        ikey = canonical_item_key(
                            track_id=track.get("id") if is_dict else getattr(track, "id", None),
                            source=track.get("source") if is_dict else getattr(track, "source", None),
                            external_id=track.get("external_id") if is_dict else getattr(track, "external_id", None),
                        )
                        info = genre_policy.label(idx, ikey, (track.get("artist") if is_dict else getattr(track, "artist", None)) or "")
                        fam = genre_policy.family({"style_v1": info})
                if fam:
                    genre = _normalise(fam)
            except Exception:  # noqa: BLE001
                pass
    artist_score = (profile.get("artist") or {}).get(artist, 0.0)
    genre_score = (profile.get("genre") or {}).get(genre, 0.0)
    return max(-1.0, min(1.0, 0.7 * artist_score + 0.3 * genre_score))
