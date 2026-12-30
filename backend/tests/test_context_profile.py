from datetime import datetime, timedelta, timezone

import pytest

from app.context_profile import build_context_profile, context_bonus, hour_bucket
from app.models import Track, recommendation_events
from tests.conftest import create_user


@pytest.mark.parametrize(
    ("hour", "expected"),
    [(5, "morning"), (10, "morning"), (11, "day"), (17, "evening"), (23, "night"), (3, "night"), (None, None)],
)
def test_hour_bucket(hour, expected):
    assert hour_bucket(hour) == expected


def test_context_profile_uses_bucket_recency_and_feedback(db):
    user = create_user(db, username="context-user")
    liked = Track(title="Focus", artist="Day Artist", genre="ambient", duration=180)
    skipped = Track(title="Noise", artist="Skip Artist", genre="metal", duration=180)
    db.add_all([liked, skipped])
    db.commit()
    now = datetime.now(timezone.utc)
    db.execute(
        recommendation_events.insert(),
        [
            {
                "user_id": user.id,
                "track_id": liked.id,
                "artist": liked.artist,
                "event_type": "like",
                "client_hour": 9,
                "occurred_at": now,
            },
            {
                "user_id": user.id,
                "track_id": skipped.id,
                "artist": skipped.artist,
                "event_type": "dislike",
                "client_hour": 9,
                "occurred_at": now,
            },
            {
                "user_id": user.id,
                "track_id": skipped.id,
                "artist": skipped.artist,
                "event_type": "like",
                "client_hour": 20,
                "occurred_at": now,
            },
            {
                "user_id": user.id,
                "track_id": liked.id,
                "artist": liked.artist,
                "event_type": "like",
                "client_hour": 9,
                "occurred_at": now - timedelta(days=200),
            },
        ],
    )
    db.commit()

    profile = build_context_profile(db, user.id, "morning", now=now)

    assert profile["artist"]["day artist"] > 0
    assert profile["artist"]["skip artist"] < 0
    assert profile["genre"]["ambient"] > 0
    assert context_bonus(liked, profile) > 0
    assert context_bonus(skipped, profile) < 0


def test_context_profile_is_empty_without_client_context(db):
    user = create_user(db, username="no-context-user")
    assert build_context_profile(db, user.id, None) == {"artist": {}, "genre": {}}


def test_context_profile_falls_back_to_genre_policy_when_track_genre_empty(db, monkeypatch):
    from app import genre_policy

    fake_index = {
        "tracks": {},
        "artists": {
            "riffband": [["rock", "alt"], "rock", "artist", 0.9],
            "popstar": [["pop", "synthpop"], "pop", "artist", 0.9],
        },
    }
    monkeypatch.setattr(genre_policy, "load_index", lambda *a, **kw: fake_index)

    user = create_user(db, username="context-fallback-user")
    t_rock = Track(title="Riff", artist="RiffBand", genre=None, duration=180)
    t_pop = Track(title="Dance", artist="PopStar", genre="", duration=180)
    db.add_all([t_rock, t_pop])
    db.commit()
    now = datetime.now(timezone.utc)
    db.execute(
        recommendation_events.insert(),
        [
            {
                "user_id": user.id,
                "track_id": t_rock.id,
                "artist": t_rock.artist,
                "event_type": "like",
                "client_hour": 20,
                "occurred_at": now,
            },
            {
                "user_id": user.id,
                "track_id": t_pop.id,
                "artist": t_pop.artist,
                "event_type": "dislike",
                "client_hour": 20,
                "occurred_at": now,
            },
        ],
    )
    db.commit()

    profile = build_context_profile(db, user.id, "evening", now=now)
    assert profile["genre"]["rock"] > 0
    assert profile["genre"]["pop"] < 0
    assert context_bonus({"artist": "OtherRock", "genre": "", "style_v1": [["rock"], "rock", "artist", 0.9]}, profile) > 0
    assert context_bonus({"artist": "OtherPop", "genre": "", "style_v1": [["pop"], "pop", "artist", 0.9]}, profile) < 0
