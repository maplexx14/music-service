"""Unit tests for source-aware Track Flow (`GET /api/recommendations/flow/track`)."""

from __future__ import annotations

import asyncio
from types import SimpleNamespace

import numpy as np
import pytest
from starlette.requests import Request

from app.cache import clear_pattern
from app.models import Track
from app.routers import flow as flow_router
from app.routers import soundcloud, ytdlp
from app.schemas import ExternalTrackResponse

from tests.conftest import auth_headers, create_user


@pytest.fixture(autouse=True)
def _clear_track_flow_cache():
    clear_pattern("flow:track_*")
    yield
    clear_pattern("flow:track_*")


def _sc_track(external_id: str, artist: str, title: str, *, duration: int = 180, plays: int = 5000):
    return ExternalTrackResponse(
        id=f"soundcloud:{external_id}",
        source="soundcloud",
        external_id=str(external_id),
        artist=artist,
        title=title,
        duration=duration,
        stream_url=f"/api/soundcloud/stream/{external_id}",
        play_count=plays,
    )


def _yt_track(external_id: str, artist: str, title: str, *, duration: int = 180, plays: int = 5000):
    return ExternalTrackResponse(
        id=f"ytmusic:{external_id}",
        source="ytmusic",
        external_id=str(external_id),
        artist=artist,
        title=title,
        duration=duration,
        stream_url="",
        play_count=plays,
    )


def _dummy_request() -> Request:
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/",
        "headers": [],
        "query_string": b"",
        "server": ("testserver", 80),
        "scheme": "http",
    }
    return Request(scope)


def test_resolve_track_flow_yt_seed_strict_rejects_unrelated(monkeypatch):
    async def _fake_search(request, query, limit=3, schedule_matches=False):
        return [_yt_track("wrong123", "Randomchik-ai", "Сквозь Грозу")]

    monkeypatch.setattr(ytdlp, "search_ytmusic", _fake_search)
    req = _dummy_request()

    strict_vid = asyncio.run(
        flow_router._resolve_track_flow_yt_seed(
            req, "#МυⲥⲧⲉⲣХⲁⲗⲁⲧ", "Эпический Dubstep Микс", strict=True
        )
    )
    assert strict_vid is None

    loose_vid = asyncio.run(
        flow_router._resolve_track_flow_yt_seed(
            req, "#МυⲥⲧⲉⲣХⲁⲗⲁⲧ", "Эпический Dubstep Микс", strict=False
        )
    )
    assert loose_vid is None


def test_track_flow_soundcloud_seed_prefers_native_sc_related(client, db, monkeypatch):
    user = create_user(db, username="tf_sc_user")
    headers = auth_headers(client, username=user.username)

    sc_calls: list[str] = []

    async def _fake_sc_related(request, track_id, limit=25):
        sc_calls.append(str(track_id))
        return [
            _sc_track(f"rel-{i}", f"SC Artist {i}", f"SC Track {i}", duration=190, plays=10000 - i * 100)
            for i in range(6)
        ]

    async def _fake_yt_search(request, query, limit=3, schedule_matches=False):
        return [_yt_track("unrelated-yt", "Unrelated YT", "Completely Different Song")]

    async def _fake_similar_hits(request, artist):
        return [_yt_track("sim-1", "YT Similar", "Popular Hit")]

    async def _fake_empty(*args, **kwargs):
        return []

    monkeypatch.setattr(soundcloud, "related_soundcloud_tracks", _fake_sc_related)
    monkeypatch.setattr(ytdlp, "search_ytmusic", _fake_yt_search)
    monkeypatch.setattr(flow_router, "_similar_hits_pool", _fake_similar_hits)
    monkeypatch.setattr(flow_router, "_favorite_artist_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_soundcloud_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_radio_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_lastfm_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "get_audio_knn", lambda: None)

    resp = client.get(
        "/api/recommendations/flow/track",
        params={
            "source": "soundcloud",
            "external_id": "2436189567",
            "artist": "Underground SC",
            "title": "Rare Unindexed Track",
            "limit": 5,
        },
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    items = resp.json()
    assert sc_calls == ["2436189567"]
    assert len(items) == 5
    # SoundCloud native related tracks should dominate and rank before YT similar hits.
    assert items[0]["source"] == "soundcloud"
    assert sum(1 for item in items if item["source"] == "soundcloud") >= 4


def test_track_flow_soundcloud_continuation_skips_rejected_ids(client, db, monkeypatch):
    user = create_user(db, username="tf_sc_cont")
    headers = auth_headers(client, username=user.username)

    sc_calls: list[str] = []

    async def _fake_sc_related(request, track_id, limit=25):
        tid = str(track_id)
        sc_calls.append(tid)
        return [
            _sc_track(f"{tid}-r-{i}", f"Artist {tid}-{i}", f"Song {tid}-{i}")
            for i in range(4)
        ]

    async def _fake_empty(*args, **kwargs):
        return []

    monkeypatch.setattr(soundcloud, "related_soundcloud_tracks", _fake_sc_related)
    monkeypatch.setattr(ytdlp, "search_ytmusic", _fake_empty)
    monkeypatch.setattr(flow_router, "_similar_hits_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_favorite_artist_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_soundcloud_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_radio_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_lastfm_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "get_audio_knn", lambda: None)

    resp = client.get(
        "/api/recommendations/flow/track",
        params={
            "source": "soundcloud",
            "external_id": "seed100",
            "artist": "Seed Artist",
            "title": "Seed Track",
            "exclude": "soundcloud:bad1,soundcloud:good2,soundcloud:good3",
            "sess": "ssoundcloud:bad1",
            "limit": 6,
        },
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    assert "seed100" in sc_calls
    assert "bad1" not in sc_calls
    assert "good3" in sc_calls
    assert "good2" in sc_calls


def test_track_flow_soundcloud_mix_seed_keeps_long_mixes(client, db, monkeypatch):
    user = create_user(db, username="tf_sc_mix")
    headers = auth_headers(client, username=user.username)

    seed = Track(
        title="EPIC MIX 1",
        artist="MixCreator",
        source="soundcloud",
        external_id="mixseed1",
        stream_url="/api/soundcloud/stream/mixseed1",
        duration=900,
    )
    db.add(seed)
    db.commit()
    db.refresh(seed)

    async def _fake_sc_related(request, track_id, limit=25):
        return [
            _sc_track("mix-rel-1", "MixFriend A", "EPIC MIX 2", duration=1200),
            _sc_track("mix-rel-2", "MixFriend B", "NIGHT MIX 3", duration=1500),
            _sc_track("mix-rel-3", "MixFriend C", "CLUB MIX 4", duration=800),
            _sc_track("mix-rel-4", "MixFriend D", "SHORT EDIT", duration=180),
            _sc_track("mix-rel-5", "MixFriend E", "BASS MIX 5", duration=1100),
        ]

    async def _fake_empty(*args, **kwargs):
        return []

    monkeypatch.setattr(soundcloud, "related_soundcloud_tracks", _fake_sc_related)
    monkeypatch.setattr(ytdlp, "search_ytmusic", _fake_empty)
    monkeypatch.setattr(flow_router, "_similar_hits_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_favorite_artist_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_soundcloud_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_radio_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_lastfm_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "get_audio_knn", lambda: None)

    resp = client.get(
        "/api/recommendations/flow/track",
        params={"track_id": str(seed.id), "limit": 5},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    items = resp.json()
    returned_ext = {item["external_id"] for item in items}
    assert {"mix-rel-1", "mix-rel-2", "mix-rel-3", "mix-rel-5"}.issubset(returned_ext)


def test_track_flow_consensus_bonus_ranks_shared_track_higher(client, db, monkeypatch):
    user = create_user(db, username="tf_consensus")
    headers = auth_headers(client, username=user.username)

    shared_db = Track(
        title="Shared Song",
        artist="Shared Artist",
        source="ytmusic",
        external_id="yt-shared",
        duration=200,
    )
    db.add(shared_db)
    db.commit()
    db.refresh(shared_db)
    db.expunge(shared_db)

    vec = np.zeros(128, dtype=np.float32)
    vec[0] = 1.0
    fake_knn = SimpleNamespace(
        _unwhitened=False,
        get_vector=lambda k: vec if k in ("ytmusic:yt-seed", "ytmusic:yt-shared") else None,
        retrieve_similar_to_item=lambda *args, **kwargs: (
            [shared_db],
            {"ytmusic:yt-shared": 0.45},
        ),
    )

    async def _fake_radio(vid):
        return [
            _yt_track("yt-radio-0", "Radio Artist 0", "Radio Song 0"),
            _yt_track("yt-radio-1", "Radio Artist 1", "Radio Song 1"),
            _yt_track("yt-radio-2", "Radio Artist 2", "Radio Song 2"),
            _yt_track("yt-radio-3", "Radio Artist 3", "Radio Song 3"),
            _yt_track("yt-shared", "Shared Artist", "Shared Song"),
        ]

    async def _fake_empty(*args, **kwargs):
        return []

    monkeypatch.setattr(flow_router, "_radio_pool", _fake_radio)
    monkeypatch.setattr(flow_router, "_lastfm_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_similar_hits_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_favorite_artist_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "get_audio_knn", lambda: fake_knn)

    resp = client.get(
        "/api/recommendations/flow/track",
        params={
            "source": "ytmusic",
            "external_id": "yt-seed",
            "artist": "Seed Band",
            "title": "Seed Song",
            "limit": 5,
        },
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    items = resp.json()
    assert len(items) == 5
    # Track present in BOTH track_radio and track_audio_knn should be #1.
    assert items[0]["external_id"] == "yt-shared"


def test_track_flow_ytmusic_seed_uses_radio_pool(client, db, monkeypatch):
    user = create_user(db, username="tf_yt_user")
    headers = auth_headers(client, username=user.username)

    radio_calls: list[str] = []

    async def _fake_radio(vid):
        radio_calls.append(str(vid))
        return [
            _yt_track(f"yt-r-{i}", f"YT Band {i}", f"YT Song {i}")
            for i in range(6)
        ]

    async def _fake_empty(*args, **kwargs):
        return []

    monkeypatch.setattr(flow_router, "_radio_pool", _fake_radio)
    monkeypatch.setattr(flow_router, "_lastfm_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_similar_hits_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "_favorite_artist_pool", _fake_empty)
    monkeypatch.setattr(flow_router, "get_audio_knn", lambda: None)

    resp = client.get(
        "/api/recommendations/flow/track",
        params={
            "source": "ytmusic",
            "external_id": "yt-seed-42",
            "artist": "Linkin Park",
            "title": "Numb",
            "limit": 5,
        },
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    items = resp.json()
    assert radio_calls == ["yt-seed-42"]
    assert len(items) == 5
    assert all(item["source"] == "ytmusic" for item in items)
