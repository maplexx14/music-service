"""/api/recommendations/flow: выдача продолжает работать после того, как
эндпоинт отдаёт соединение БД обратно в пул перед сетевой разведкой.

Регрессия, которую ловим: flow закрывает сессию сразу после _taste_profile
(иначе соединение висит в `idle in transaction` все секунды ожидания YT
Music/SoundCloud). После этого он всё ещё обращается к БД в
_local_candidates и к current_user.id — если закрытие что-то ломает, тест
падает на пустой выдаче или на DetachedInstanceError.
"""

import asyncio
import time
from collections import Counter
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import text

from app.cache import clear_pattern
from app.identifiers import uuid_or_none
from app.discovery import DEFAULT_DISCOVERY_RATIO, discovery_slots, liked_slots
from app.models import (
    Track,
    Playlist,
    playlist_tracks,
    recommendation_events,
    recommendation_impressions,
    user_track_plays,
    user_track_skips,
)
from app.routers import flow as flow_router
from app.routers.flow import (
    _FRESH_CLUSTER_DAYS,
    _LIKED_REPLAY_COOLDOWN_DAYS,
    _LIKED_REPLAY_COOLDOWN_MAX_DAYS,
    _liked_cooldown_days,
    _favorite_artist_pool,
    _liked_candidates,
    _local_candidates,
    _persisted_flow_history,
    _pick_favorite_artists,
    _taste_profile,
    fresh_collection_artist_keys,
)
from app.schemas import ExternalTrackResponse

from tests.conftest import auth_headers, create_user


@pytest.fixture(autouse=True)
def _clear_flow_cache():
    # Redis общий между тестами, а id юзеров переиспользуются — история потока
    # от прошлого прогона иначе исключает всю выдачу.
    clear_pattern("flow:*")
    yield
    clear_pattern("flow:*")


@pytest.fixture(autouse=True)
def _no_network(monkeypatch):
    # Разведка flow ходит в YT Music и SoundCloud. Тест про работу с БД —
    # сеть отключаем, остаётся локальный путь (тот самый, что идёт ПОСЛЕ
    # db.close()).
    async def _empty(*args, **kwargs):
        return []

    monkeypatch.setattr("app.routers.flow._radio_pool", _empty)
    monkeypatch.setattr("app.routers.flow._similar_pool", _empty)
    monkeypatch.setattr("app.routers.flow._artist_seed_videos", _empty)
    monkeypatch.setattr("app.routers.flow._soundcloud_pool", _empty)
    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _empty)
    monkeypatch.setattr("app.routers.flow._tag_pool", _empty)
    monkeypatch.setattr("app.routers.flow._lastfm_pool", _empty)


def _external(artist, title, external_id):
    return ExternalTrackResponse(
        id=f"ytmusic:{external_id}",
        source="ytmusic",
        external_id=external_id,
        title=title,
        artist=artist,
        duration=180,
        stream_url="",
    )


def _liked(db, user, artist="GoodArtist", title="liked-song"):
    """Курированный трек — минимальный профиль вкуса (артист с весом > 0)."""
    playlist = Playlist(name="Понравившиеся", is_public=False, is_liked=True, owner_id=user.id)
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    track = Track(title=title, artist=artist, duration=100, source="local")
    db.add(track)
    db.commit()
    db.execute(
        playlist_tracks.insert().values(
            playlist_id=playlist.id, track_id=track.id, position=0
        )
    )
    db.commit()
    return playlist, track


def test_persisted_flow_history_missing_table_preserves_outer_transaction(db):
    """Rolling deploys may hit a DB before recommendation telemetry migrates."""
    user = create_user(db, username="legacy-schema-flow-user")
    user.full_name = "must survive probe"
    # The fixture creates telemetry tables, so emulate an older schema by
    # removing just the optional table after the pending user update.
    db.execute(text("DROP TABLE recommendation_impressions"))

    assert _persisted_flow_history(db, user.id, 10) == {}
    db.commit()

    db.refresh(user)
    assert user.full_name == "must survive probe"


def test_flow_uses_one_score_instead_of_source_slots(client, db, monkeypatch):
    user = create_user(db, username="quota-user")
    _liked(db, user, artist="LovedArtist")

    async def _lastfm(request, artist, title):
        return [
            _external(f"Similar{i}", f"similar-{i}", f"lfm{i}")
            for i in range(20)
        ]

    async def _favorite(request, artist):
        assert artist == "LovedArtist"
        return [
            _external(f"Catalog{i}", f"catalog-{i}", f"favorite{i}")
            for i in range(20)
        ]

    bonuses = {}

    def _score(item, **kwargs):
        external_id = getattr(item, "external_id", None)
        bonuses[external_id or getattr(item, "title", "")] = kwargs.get(
            "content_bonus"
        )
        if external_id and external_id.startswith("favorite"):
            return 100.0 - int(external_id.removeprefix("favorite"))
        if external_id and external_id.startswith("lfm"):
            return 0.0
        return -10.0

    monkeypatch.setattr("app.routers.flow._lastfm_pool", _lastfm)
    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr("app.routers.flow.score_track", _score)

    resp = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="quota-user"),
    )
    assert resp.status_code == 200, resp.text
    tracks = resp.json()
    assert len(tracks) == 15
    assert all(
        str(track.get("external_id") or "").startswith("favorite")
        for track in tracks
    ), tracks
    assert bonuses["favorite0"] == pytest.approx(0.12)
    assert bonuses["lfm0"] == pytest.approx(0.08)


def _liked_at(db, user, entries):
    """Лайки с заданной датой добавления: [(artist, title, added_at)]."""
    playlist = Playlist(name="Понравившиеся", is_public=False, is_liked=True, owner_id=user.id)
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    for position, (artist, title, added_at) in enumerate(entries):
        track = Track(title=title, artist=artist, duration=100, source="local")
        db.add(track)
        db.commit()
        db.execute(
            playlist_tracks.insert().values(
                playlist_id=playlist.id,
                track_id=track.id,
                position=position,
                added_at=added_at,
            )
        )
    db.commit()


def test_fresh_collection_artists_only_when_a_long_term_core_exists(db):
    now = datetime.now(timezone.utc)
    old = now - timedelta(days=_FRESH_CLUSTER_DAYS + 30)
    newbie = create_user(db, username="fresh-only-user")
    _liked_at(db, newbie, [("NewArtist", "a", now), ("OtherNew", "b", now)])
    # Свежая вся коллекция — защищать нечего, потолка нет.
    assert fresh_collection_artist_keys(db, newbie.id) == []

    user = create_user(db, username="fresh-and-core-user")
    _liked_at(
        db,
        user,
        [
            ("CoreArtist", "core", old),
            ("FreshArtist", "fresh", now),
            # Артист с давней песней свежим не становится от нового лайка.
            ("ReturningArtist", "old", old),
            ("ReturningArtist", "new", now),
        ],
    )
    assert fresh_collection_artist_keys(db, user.id) == ["freshartist"]


def test_flow_caps_the_share_of_freshly_liked_artists(client, db, monkeypatch):
    """Прод, 2026-10-09: пачка свежих лайков хитов 70–80-х забивала волну
    каталогами новых артистов, вытесняя давнее ядро вкуса. Свежий кластер
    получает не больше _FRESH_CLUSTER_SHARE порции, даже с лучшим score."""
    user = create_user(db, username="fresh-cluster-user")
    now = datetime.now(timezone.utc)
    # Ядро — давно и много лайков: один старый лайк затухает ниже свежего, и
    # такое «ядро» потолок слабого артиста в порции резал бы до двух мест.
    _liked_at(
        db,
        user,
        [
            *(
                ("CoreArtist", f"core-liked-{i}", now - timedelta(days=_FRESH_CLUSTER_DAYS + 30))
                for i in range(8)
            ),
            ("FreshArtist", "fresh-liked", now),
        ],
    )

    async def _favorite(request, artist):
        prefix = "fresh" if artist == "FreshArtist" else "core"
        return [_external(artist, f"{prefix}-{i}", f"{prefix}{i}") for i in range(20)]

    def _score(item, **kwargs):
        external_id = getattr(item, "external_id", None) or ""
        if external_id.startswith("fresh"):
            return 100.0
        if external_id.startswith("core"):
            return 50.0
        return -10.0

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr("app.routers.flow.score_track", _score)

    resp = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="fresh-cluster-user"),
    )
    assert resp.status_code == 200, resp.text
    tracks = resp.json()
    assert len(tracks) == 15
    fresh = [t for t in tracks if t["artist"] == "FreshArtist"]
    assert 1 <= len(fresh) <= 4, tracks


def test_flow_does_not_wait_for_slow_provider_past_budget(client, db, monkeypatch):
    """Зависший провайдер не держит клик по «потоку»: по истечении бюджета
    ранжируется то, что успело прийти, а этапы видны в Server-Timing."""
    user = create_user(db, username="budget-user")
    _liked(db, user, artist="LovedArtist")

    async def _slow_lastfm(request, artist, title):
        await asyncio.sleep(1.5)
        return [_external("Slow", "slow", "slow0")]

    async def _favorite(request, artist):
        return [
            _external("LovedArtist", f"catalog-{i}", f"favorite{i}")
            for i in range(20)
        ]

    monkeypatch.setattr("app.routers.flow._FLOW_NETWORK_BUDGET", 0.1)
    monkeypatch.setattr("app.routers.flow._FLOW_STAGE_GRACE", 0.05)
    monkeypatch.setattr("app.routers.flow._lastfm_pool", _slow_lastfm)
    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)

    started = time.monotonic()
    resp = client.get(
        "/api/recommendations/flow?limit=8",
        headers=auth_headers(client, username="budget-user"),
    )
    elapsed = time.monotonic() - started

    assert resp.status_code == 200, resp.text
    assert elapsed < 1.0, elapsed
    ids = {track.get("external_id") for track in resp.json()}
    assert "slow0" not in ids
    assert any(str(i).startswith("favorite") for i in ids), ids
    assert "pools;dur=" in resp.headers.get("server-timing", "")


def test_flow_spreads_comparable_catalog_candidates_across_artists(
    client, db, monkeypatch
):
    """Мягкая диверсификация сохраняет разные имена при близком score."""
    user = create_user(db, username="diverse-favorites-user")
    playlist = Playlist(
        name="Понравившиеся", is_public=False, is_liked=True, owner_id=user.id
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    liked = [
        Track(
            title=f"liked-{i}",
            artist=f"LovedArtist{i}",
            duration=100,
            source="local",
            file_path=f"minio://music/liked-{i}.mp3",
        )
        for i in range(7)
    ]
    db.add_all(liked)
    db.commit()
    db.execute(
        playlist_tracks.insert(),
        [
            {"playlist_id": playlist.id, "track_id": track.id, "position": i}
            for i, track in enumerate(liked)
        ],
    )
    db.commit()

    async def _favorite(request, artist):
        return [_external(artist, f"new-{artist}", f"favorite-{artist}")]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="diverse-favorites-user"),
    )
    assert response.status_code == 200, response.text
    favorite = [
        track for track in response.json()
        if str(track.get("external_id") or "").startswith("favorite-")
    ]
    assert len(favorite) == 7
    assert len({track["artist"] for track in favorite}) == 7


def test_flow_gives_liked_tracks_their_share_next_to_unplayed_library(client, db):
    """Понравившееся попадает в поток по своей квоте, остальное — неслышанное.

    Регрессия, которую ловим: лайк исключался из потока тремя способами сразу
    (по id в каталожной выборке, как трек плейлиста и по нормализованному ключу
    от провайдеров), поэтому в волне не появлялся НИ ПРИ КАКОМ положении
    ползунка — пользователь не слышал в ней ничего из того, что сам отметил.
    Ровно liked_slots штук, не больше: волна остаётся волной, а не повтором
    плейлиста лайков.
    """
    user = create_user(db, username="likes-and-new-user")
    playlist = Playlist(
        name="Понравившиеся",
        is_public=False,
        is_liked=True,
        owner_id=user.id,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)

    liked = [
        Track(
            title=f"liked-{i}",
            artist="KnownArtist" if i == 0 else f"KnownArtist {i}",
            duration=100,
            source="local",
            file_path=f"minio://music/liked-{i}.mp3",
        )
        for i in range(20)
    ]
    fresh = [
        Track(
            title=f"fresh-{i}",
            artist="KnownArtist",
            duration=100,
            source="local",
            file_path=f"minio://music/fresh-{i}.mp3",
        )
        for i in range(20)
    ]
    db.add_all([*liked, *fresh])
    db.commit()
    db.execute(
        playlist_tracks.insert(),
        [
            {"playlist_id": playlist.id, "track_id": track.id, "position": i}
            for i, track in enumerate(liked)
        ],
    )
    db.commit()

    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="likes-and-new-user"),
    )
    assert response.status_code == 200, response.text
    tracks = response.json()
    expected_liked = liked_slots(15)
    assert expected_liked, "на дефолтном ползунке квота лайков не может быть нулевой"
    liked_count = sum(track["title"].startswith("liked-") for track in tracks)
    fresh_count = sum(track["title"].startswith("fresh-") for track in tracks)
    assert len(tracks) == 15
    assert liked_count == expected_liked, tracks
    assert fresh_count == 15 - expected_liked, tracks


def test_flow_spreads_liked_tracks_across_the_page(client, db):
    """Понравившееся идёт интервалами по всей порции, а не пачкой в начале.

    Квота отбирается ДО порядка, поэтому в отобранном списке она лежит блоком —
    и волна открывалась несколькими уже знакомыми треками подряд. Позиции здесь
    считаются на ответе endpoint, то есть после разноса по артистам: важно
    именно то, что слышит пользователь.
    """
    user = create_user(db, username="liked-spread-user")
    playlist = Playlist(
        name="Понравившиеся",
        is_public=False,
        is_liked=True,
        owner_id=user.id,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    liked = [
        Track(
            title=f"liked-{i}",
            artist="KnownArtist" if i == 0 else f"KnownArtist {i}",
            duration=100,
            source="local",
            file_path=f"minio://music/spread-liked-{i}.mp3",
        )
        for i in range(10)
    ]
    # Неслышанное — от нескольких знакомых артистов: будь оно целиком одного,
    # правило «не больше двух треков артиста подряд» (limit_artist_runs)
    # вытягивало бы лайки других артистов вперёд, и разнос был бы невозможен.
    fresh_artists = ["KnownArtist", "KnownArtist 1", "KnownArtist 2", "KnownArtist 3"]
    fresh = [
        Track(
            title=f"fresh-{i}",
            artist=fresh_artists[i % len(fresh_artists)],
            duration=100,
            source="local",
            file_path=f"minio://music/spread-fresh-{i}.mp3",
        )
        for i in range(20)
    ]
    db.add_all([*liked, *fresh])
    db.commit()
    db.execute(
        playlist_tracks.insert(),
        [
            {"playlist_id": playlist.id, "track_id": track.id, "position": i}
            for i, track in enumerate(liked)
        ],
    )
    db.commit()

    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="liked-spread-user"),
    )
    assert response.status_code == 200, response.text
    tracks = response.json()
    assert len(tracks) == 15
    positions = [
        index
        for index, track in enumerate(tracks)
        if track["title"].startswith("liked-")
    ]
    assert len(positions) == liked_slots(15), positions
    # Открывает волну неслышанное: старт — худшее место для знакомого.
    assert positions[0] >= 1, positions
    # Ни одной пары подряд и дотягиваемся до конца порции — то есть это разнос,
    # а не сдвинутый на один трек блок.
    assert all(
        later - earlier >= 3 for earlier, later in zip(positions, positions[1:])
    ), positions
    assert positions[-1] >= 10, positions


def test_flow_liked_share_follows_the_slider_not_only_its_end(client, db):
    """Доля лайков растёт с ползунком «Любимые треки» плавно.

    Ровно та жалоба, из-за которой квота и появилась: понравившееся не
    попадалось в поток, пока ползунок не выкручен до края. Здесь один и тот же
    пул опрашивается на нескольких положениях, и лайки обязаны быть и на
    дефолтном — а на максимуме новых артистов обязаны исчезнуть совсем, даже
    при «Любимых» на максимуме.
    """
    user = create_user(db, username="slider-share-user")
    playlist = Playlist(
        name="Понравившиеся",
        is_public=False,
        is_liked=True,
        owner_id=user.id,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    liked = [
        Track(
            title=f"liked-{i}",
            artist="KnownArtist" if i == 0 else f"KnownArtist {i}",
            duration=100,
            source="local",
            file_path=f"minio://music/slider-liked-{i}.mp3",
        )
        for i in range(20)
    ]
    fresh = [
        Track(
            title=f"fresh-{i}",
            artist="KnownArtist",
            duration=100,
            source="local",
            file_path=f"minio://music/slider-fresh-{i}.mp3",
        )
        for i in range(20)
    ]
    db.add_all([*liked, *fresh])
    db.commit()
    db.execute(
        playlist_tracks.insert(),
        [
            {"playlist_id": playlist.id, "track_id": track.id, "position": i}
            for i, track in enumerate(liked)
        ],
    )
    db.commit()

    headers = auth_headers(client, username="slider-share-user")
    counted = {}
    settings = {
        "few": {"discovery_ratio": DEFAULT_DISCOVERY_RATIO, "flow_tuning": {"liked": 0.25}},
        "default": {"discovery_ratio": DEFAULT_DISCOVERY_RATIO, "flow_tuning": {"liked": 0.5}},
        "many": {"discovery_ratio": DEFAULT_DISCOVERY_RATIO, "flow_tuning": {"liked": 1.0}},
        "only_new": {"discovery_ratio": 1.0, "flow_tuning": {"liked": 1.0}},
    }
    for name, payload in settings.items():
        # Через API, а не мутацией ORM-объекта: flow закрывает сессию внутри
        # запроса, после чего user становится detached, и db.commit() уже ничего
        # не сохраняет — ползунок молча оставался бы прежним на всех итерациях.
        saved = client.put(
            "/api/users/me/preferences",
            headers=headers,
            json=payload,
        )
        assert saved.status_code == 200, saved.text
        assert saved.json()["discovery_ratio"] == payload["discovery_ratio"]
        # История потока живёт в Redis и между запросами одного теста
        # сохраняется; локальные id она не исключает, но чистим ради
        # независимости трёх замеров друг от друга.
        clear_pattern("flow:*")
        response = client.get(
            "/api/recommendations/flow?limit=15",
            headers=headers,
        )
        assert response.status_code == 200, response.text
        tracks = response.json()
        assert len(tracks) == 15, (name, tracks)
        counted[name] = sum(
            track["title"].startswith("liked-") for track in tracks
        )

    assert counted["many"] > counted["default"] > counted["few"], counted
    assert counted["default"] > 0, counted
    assert counted["only_new"] == 0, counted


def test_liked_candidates_respect_dislikes_and_the_replay_cooldown(db):
    """Квота лайков не возвращает отвергнутое и не крутит только что сыгранное.

    Лайк «разрешён» в потоке в обход played_ids/collection_track_ids, и легко
    было бы вместе с ними обойти и отрицательные сигналы. Проверяем прямо на
    выборке: дизлайкнутый не проходит совсем, сыгранный внутри кулдауна — пока
    нет, а остывший — да, причём ни разу не игранный идёт впереди.
    """
    user = create_user(db, username="liked-negatives-user")
    playlist = Playlist(
        name="Понравившиеся",
        is_public=False,
        is_liked=True,
        owner_id=user.id,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    tracks = {
        name: Track(
            title=name,
            artist="KnownArtist",
            duration=100,
            source="local",
            file_path=f"minio://music/{name}.mp3",
        )
        for name in (
            "hated", "inside-cooldown", "cooled-down", "never-played",
            "skipped-recently", "skipped-long-ago",
        )
    }
    db.add_all(tracks.values())
    db.commit()
    db.execute(
        playlist_tracks.insert(),
        [
            {"playlist_id": playlist.id, "track_id": track.id, "position": position}
            for position, track in enumerate(tracks.values())
        ],
    )
    now = datetime.now(timezone.utc)
    db.execute(
        user_track_skips.insert(),
        [
            {"user_id": user.id, "track_id": tracks["hated"].id, "skip_count": 1,
             "disliked": True, "last_skipped": now},
            # Скип лайка — «не сейчас»: сдвигает кулдаун, но не исключает
            # на _SKIP_EXCLUDE_DAYS, как обычный трек (прод, 2026-10-10).
            {"user_id": user.id, "track_id": tracks["skipped-recently"].id,
             "skip_count": 1, "disliked": False,
             "last_skipped": now - timedelta(days=_LIKED_REPLAY_COOLDOWN_DAYS - 1)},
            {"user_id": user.id, "track_id": tracks["skipped-long-ago"].id,
             "skip_count": 5, "disliked": False,
             "last_skipped": now - timedelta(days=10)},
        ],
    )
    db.execute(
        user_track_plays.insert(),
        [
            {
                "user_id": user.id,
                "track_id": tracks["inside-cooldown"].id,
                "play_count": 1,
                # Шесть лайков — кулдаун неделя, а не базовые два дня.
                "last_played": now - timedelta(days=_LIKED_REPLAY_COOLDOWN_MAX_DAYS - 1),
            },
            {
                "user_id": user.id,
                "track_id": tracks["cooled-down"].id,
                "play_count": 1,
                "last_played": now - timedelta(days=_LIKED_REPLAY_COOLDOWN_MAX_DAYS + 1),
            },
        ],
    )
    db.commit()

    profile = _taste_profile(db, user.id)
    # Четыре лайка перевешивают один дизлайк, иначе артист ушёл бы в
    # banned_artists и выборка была бы пустой по постороннему поводу.
    assert "knownartist" not in profile["banned_artists"]
    titles = [track.title for track in _liked_candidates(db, profile, 10)]
    assert "hated" not in titles, titles
    assert "inside-cooldown" not in titles, titles
    assert "skipped-recently" not in titles, titles
    # Ни разу не игранный лайк — впереди, дальше от давно не звучавшего.
    assert titles == ["never-played", "skipped-long-ago", "cooled-down"], titles


def test_liked_cooldown_grows_for_small_collections():
    """Прод, 2026-10-15: при 4–11 лайках двухдневный кулдаун крутил их по
    кругу. Маленькой коллекции — неделя, большой — прежние два дня."""
    assert _liked_cooldown_days(0) == _LIKED_REPLAY_COOLDOWN_DAYS
    assert _liked_cooldown_days(4) == _LIKED_REPLAY_COOLDOWN_MAX_DAYS
    assert _liked_cooldown_days(11) == _LIKED_REPLAY_COOLDOWN_MAX_DAYS
    assert _liked_cooldown_days(20) == 5
    assert _liked_cooldown_days(379) == _LIKED_REPLAY_COOLDOWN_DAYS


def _liked_playlist(db, user, tracks):
    playlist = Playlist(name="Понравившиеся", is_public=False, is_liked=True, owner_id=user.id)
    db.add(playlist)
    db.add_all(tracks)
    db.commit()
    db.execute(playlist_tracks.insert(), [
        {"playlist_id": playlist.id, "track_id": track.id, "position": i}
        for i, track in enumerate(tracks)
    ])
    db.commit()


def test_liked_window_caps_tracks_per_artist(db, monkeypatch):
    """Прод, 2026-10-10: окно давно не звучавших лайков целиком занимал один
    артист (Eminem), и квота отдавала его в каждой порции."""
    monkeypatch.setattr("app.routers.flow._LIKED_WINDOW", 4)
    user = create_user(db, username="liked-window-user")
    tracks = [
        Track(title=f"t{i}", artist="Same" if i < 6 else f"Other {i}", duration=100,
              source="local", file_path=f"minio://music/w{i}.mp3")
        for i in range(9)
    ]
    _liked_playlist(db, user, tracks)
    # «Same» ни разу не играли — без потолка они заняли бы всё окно.
    db.execute(user_track_plays.insert(), [
        {"user_id": user.id, "track_id": track.id, "play_count": 1,
         "last_played": datetime.now(timezone.utc)
         - timedelta(days=_LIKED_REPLAY_COOLDOWN_MAX_DAYS + 1)}
        for track in tracks[6:]
    ])
    db.commit()

    window = _liked_candidates(db, _taste_profile(db, user.id), 2)

    assert len(window) == 4
    assert sum(track.artist == "Same" for track in window) == 2


def test_flow_liked_quota_takes_one_track_per_artist(client, db):
    user = create_user(db, username="liked-one-per-artist")
    _liked_playlist(db, user, [
        Track(title=f"liked-{i}", artist="KnownArtist" if i < 10 else f"Other {i}",
              duration=100, source="local", file_path=f"minio://music/l1-{i}.mp3")
        for i in range(14)
    ])
    db.add_all([
        Track(title=f"fresh-{i}", artist="KnownArtist", duration=100, source="local",
              file_path=f"minio://music/f1-{i}.mp3")
        for i in range(20)
    ])
    db.commit()

    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="liked-one-per-artist"),
    )
    assert response.status_code == 200, response.text
    liked_artists = [t["artist"] for t in response.json() if t["title"].startswith("liked-")]

    assert len(liked_artists) == liked_slots(15), liked_artists
    assert len(set(liked_artists)) == len(liked_artists), liked_artists


def test_flow_opening_portion_has_no_artist_repeats(client, db, monkeypatch):
    """Открытие волны заменяет повторы доступными кандидатами до усечения.

    Прод, 2026-11-25: с главной уходит прогрев на ``limit`` треков, и раньше
    лайв-путь собирал ровно столько же кандидатов. Если рейтинг тянул один
    артист, заменять его повторы было нечем — волна открывалась несколькими
    его треками подряд. Сборка порции использует оставшихся кандидатов того
    же класса, сохраняя квоты на размер выдачи.
    """
    user = create_user(db, username="flow-wide-pool-user")
    # Локальный каталог берёт артистов из вкуса пользователя.
    user.preferred_artists = [f"Other {i}" for i in range(8)]
    _liked(db, user, artist="Dominant", title="dominant-liked")
    db.add_all([
        Track(title=f"dominant-{i}", artist="Dominant", duration=100,
              source="local", file_path=f"minio://music/dom-{i}.mp3")
        for i in range(10)
    ] + [
        Track(title=f"other-{i}", artist=f"Other {i % 8}", duration=100,
              source="local", file_path=f"minio://music/oth-{i}.mp3")
        for i in range(20)
    ])
    db.commit()

    def _score(item, **kwargs):
        return 100.0 if getattr(item, "artist", None) == "Dominant" else 1.0

    monkeypatch.setattr("app.routers.flow.score_track", _score)
    response = client.get(
        "/api/recommendations/flow?limit=8",
        headers=auth_headers(client, username="flow-wide-pool-user"),
    )
    assert response.status_code == 200, response.text
    artists = [track["artist"] for track in response.json()]
    assert len(artists) == 8, artists
    assert all(left != right for left, right in zip(artists, artists[1:])), artists
    assert len(set(artists)) == len(artists), artists


def test_flow_returns_liked_tracks_the_user_has_already_played(client, db):
    """Остывший лайк возвращается в поток, даже если он весь в recent_ids.

    Вторая половина той же регрессии, и в жизни она и есть основной случай:
    лайк ставят ПОСЛЕ прослушивания, поэтому почти каждый лайк лежит в
    recent_ids — «последние 100 прослушиваний ∪ скипы ∪ треки плейлистов». Пока
    квота лайков получала тот же список исключений, что и каталожный запрос,
    услышанный однажды лайк не возвращался, пока его не вытеснит сотня чужих
    прослушиваний, — а у юзера с короткой историей не возвращался никогда. Здесь
    сыграно всё понравившееся и давно (кулдаун пройден), история короче окна.
    """
    user = create_user(db, username="liked-replay-user")
    playlist = Playlist(
        name="Понравившиеся",
        is_public=False,
        is_liked=True,
        owner_id=user.id,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    liked = [
        Track(
            title=f"liked-{i}",
            artist="KnownArtist" if i == 0 else f"KnownArtist {i}",
            duration=100,
            source="local",
            file_path=f"minio://music/replay-liked-{i}.mp3",
        )
        for i in range(8)
    ]
    fresh = [
        Track(
            title=f"fresh-{i}",
            artist="KnownArtist",
            duration=100,
            source="local",
            file_path=f"minio://music/replay-fresh-{i}.mp3",
        )
        for i in range(20)
    ]
    db.add_all([*liked, *fresh])
    db.commit()
    db.execute(
        playlist_tracks.insert(),
        [
            {"playlist_id": playlist.id, "track_id": track.id, "position": i}
            for i, track in enumerate(liked)
        ],
    )
    played_at = datetime.now(timezone.utc) - timedelta(
        days=_LIKED_REPLAY_COOLDOWN_DAYS + 30
    )
    db.execute(
        user_track_plays.insert(),
        [
            {
                "user_id": user.id,
                "track_id": track.id,
                "play_count": 2,
                "last_played": played_at,
            }
            for track in liked
        ],
    )
    db.commit()

    profile = _taste_profile(db, user.id)
    # Смысл теста держится на этом: все лайки действительно лежат в recent_ids,
    # то есть путь, по которому их раньше отсекало, реально задействован.
    assert {track.id for track in liked} <= set(profile["recent_ids"])

    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="liked-replay-user"),
    )
    assert response.status_code == 200, response.text
    tracks = response.json()
    expected_liked = liked_slots(15)
    assert len(tracks) == 15
    assert (
        sum(track["title"].startswith("liked-") for track in tracks) == expected_liked
    ), tracks


def test_flow_liked_quota_still_respects_the_client_queue(client, db):
    """Стоящий в очереди лайк квота не выдаёт второй раз.

    Из исключений для лайков остался ровно один список — клиентский exclude, и
    он обязан работать: иначе трек, уже стоящий в очереди у фронта, пришёл бы в
    той же волне ещё раз.
    """
    user = create_user(db, username="liked-queue-user")
    playlist = Playlist(
        name="Понравившиеся",
        is_public=False,
        is_liked=True,
        owner_id=user.id,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    liked = [
        Track(
            title=f"liked-{i}",
            artist="KnownArtist",
            duration=100,
            source="local",
            file_path=f"minio://music/queued-liked-{i}.mp3",
        )
        for i in range(6)
    ]
    fresh = [
        Track(
            title=f"fresh-{i}",
            artist="KnownArtist",
            duration=100,
            source="local",
            file_path=f"minio://music/queued-fresh-{i}.mp3",
        )
        for i in range(20)
    ]
    db.add_all([*liked, *fresh])
    db.commit()
    db.execute(
        playlist_tracks.insert(),
        [
            {"playlist_id": playlist.id, "track_id": track.id, "position": i}
            for i, track in enumerate(liked)
        ],
    )
    db.commit()

    headers = auth_headers(client, username="liked-queue-user")
    first = client.get("/api/recommendations/flow?limit=15", headers=headers)
    assert first.status_code == 200, first.text
    queued = [
        track for track in first.json() if track["title"].startswith("liked-")
    ]
    assert queued, first.json()

    exclude = ",".join(str(track["id"]) for track in queued)
    second = client.get(
        f"/api/recommendations/flow?limit=15&exclude={exclude}",
        headers=headers,
    )
    assert second.status_code == 200, second.text
    returned_titles = {track["title"] for track in second.json()}
    assert not returned_titles & {track["title"] for track in queued}, returned_titles


def test_flow_returns_liked_provider_tracks_not_only_local_files(client, db):
    """Лайк из YT Music/SoundCloud доходит до потока так же, как локальный файл.

    Ловушка, на которую квота лайков натыкалась: excl_videos держит
    collection_external_ids — provider id ВСЕГО, что лежит в плейлистах юзера,
    лайки в том числе. На локальных файлах (external_id пуст) это незаметно, а
    у лайка из провайдера отсекало бы каждый — то есть подавляющее большинство
    реальных лайков в этом сервисе.
    """
    user = create_user(db, username="liked-provider-user")
    playlist = Playlist(
        name="Понравившиеся",
        is_public=False,
        is_liked=True,
        owner_id=user.id,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    liked = Track(
        title="лайк из ютуба",
        artist="ProviderArtist",
        duration=100,
        source="ytmusic",
        external_id="liked-video-id",
    )
    # Второй трек того же артиста, не лайкнутый: иначе выдача состояла бы из
    # одного лайка и тест прошёл бы даже при сломанном каталожном пути.
    fresh = Track(
        title="ещё трек того же артиста",
        artist="ProviderArtist",
        duration=100,
        source="ytmusic",
        external_id="fresh-video-id",
    )
    db.add_all([liked, fresh])
    db.commit()
    db.execute(
        playlist_tracks.insert().values(
            playlist_id=playlist.id, track_id=liked.id, position=0
        )
    )
    db.commit()

    response = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="liked-provider-user"),
    )
    assert response.status_code == 200, response.text
    external_ids = {track.get("external_id") for track in response.json()}
    assert "liked-video-id" in external_ids, external_ids

    # Обратная сторона того же вычитания: provider id лайка лежит и в коллекции,
    # и в клиентском exclude, поэтому «вычесть коллекцию» нельзя так, чтобы
    # заодно потерялась очередь фронта. Иначе стоящая в очереди копия от
    # провайдера и лайкнутая строка пришли бы в волне как два трека.
    queued = client.get(
        "/api/recommendations/flow?limit=5&exclude=ytmusic:liked-video-id",
        headers=auth_headers(client, username="liked-provider-user"),
    )
    assert queued.status_code == 200, queued.text
    queued_ids = {track.get("external_id") for track in queued.json()}
    assert "liked-video-id" not in queued_ids, queued_ids


def test_flow_excludes_imported_tracks_but_keeps_their_artist_signal(client, db):
    """Imported tracks shape the scope without being replayed verbatim."""
    user = create_user(db, username="imported-exclusion-user")
    imported = Playlist(
        name="Imported",
        description="Импортировано из SoundCloud",
        origin="imported",
        is_public=False,
        owner_id=user.id,
    )
    imported_track = Track(
        title="imported-song",
        artist="ImportedArtist",
        duration=100,
        source="local",
        file_path="minio://music/imported-song.mp3",
    )
    fresh = [
        Track(
            title=f"fresh-imported-{index}",
            artist="ImportedArtist",
            duration=100,
            source="local",
            file_path=f"minio://music/fresh-imported-{index}.mp3",
        )
        for index in range(6)
    ]
    db.add_all([imported, imported_track, *fresh])
    db.commit()
    db.execute(
        playlist_tracks.insert().values(
            playlist_id=imported.id,
            track_id=imported_track.id,
            position=0,
        )
    )
    db.commit()

    response = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="imported-exclusion-user"),
    )
    assert response.status_code == 200, response.text
    tracks = response.json()
    assert tracks
    assert all(track["title"] != "imported-song" for track in tracks)
    assert any(track["artist"] == "ImportedArtist" for track in tracks)


def test_flow_returns_local_tracks_after_session_close(client, db):
    user = create_user(db)

    liked_pl = Playlist(name="Понравившиеся", is_public=False, is_liked=True, owner_id=user.id)
    db.add(liked_pl)
    db.commit()
    db.refresh(liked_pl)

    # file_path обязателен: без него _media_available отбрасывает локальный трек
    # как «нечего играть», и тест про сессию БД падал бы на пустой выдаче по
    # совершенно посторонней причине. minio-путь не требует файла на диске.
    liked = Track(
        title="liked-song",
        artist="GoodArtist",
        duration=100,
        source="local",
        file_path="minio://music/liked-song.mp3",
    )
    same_artist = Track(
        title="another-song",
        artist="GoodArtist",
        duration=100,
        source="local",
        file_path="minio://music/another-song.mp3",
    )
    db.add_all([liked, same_artist])
    db.commit()
    db.execute(
        playlist_tracks.insert().values(playlist_id=liked_pl.id, track_id=liked.id, position=0)
    )
    db.commit()

    resp = client.get("/api/recommendations/flow?limit=5", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text

    mix = resp.json()
    # Локальные кандидаты читаются из БД уже ПОСЛЕ db.close() — пустая выдача
    # означала бы, что переоткрытие сессии не сработало.
    assert mix, "flow вернул пустую выдачу — локальные кандидаты не прочитались"
    assert any(t["artist"] == "GoodArtist" for t in mix)


def test_flow_response_metadata_matches_delivery_rows(client, db):
    user = create_user(db, username="flow-telemetry-user")
    liked_pl = Playlist(
        name="Понравившиеся",
        is_public=False,
        is_liked=True,
        owner_id=user.id,
    )
    db.add(liked_pl)
    db.commit()
    liked = Track(
        title="flow-seed",
        artist="Flow Artist",
        duration=100,
        source="local",
        file_path="minio://music/flow-seed.mp3",
    )
    candidate = Track(
        title="flow-candidate",
        artist="Flow Artist",
        duration=100,
        source="local",
        file_path="minio://music/flow-candidate.mp3",
    )
    db.add_all([liked, candidate])
    db.commit()
    db.execute(
        playlist_tracks.insert().values(
            playlist_id=liked_pl.id,
            track_id=liked.id,
            position=0,
        )
    )
    db.commit()

    response = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username=user.username),
    )
    assert response.status_code == 200, response.text
    items = response.json()
    assert items
    request_ids = {item["recommendation_id"] for item in items}
    assert len(request_ids) == 1
    request_id = request_ids.pop()

    rows = db.execute(
        recommendation_impressions.select()
        .where(recommendation_impressions.c.request_id == request_id)
        .order_by(recommendation_impressions.c.position)
    ).mappings().all()
    assert len(rows) == len(items)
    for position, (item, row) in enumerate(zip(items, rows)):
        assert item["recommendation_surface"] == row["surface"] == "flow"
        assert item["recommendation_position"] == row["position"] == position
        assert item["recommendation_score"] == row["score"]
        assert item["recommendation_model_version"] == row["algorithm_version"]


def test_flow_excludes_played_tracks_but_keeps_new_tracks_by_same_artist(client, db):
    """Старая история не повторяется, но знакомый артист остаётся источником."""
    user = create_user(db, username="history-user")
    played = [
        Track(
            title=f"played-{i}",
            artist="KnownArtist",
            duration=100,
            source="local",
            file_path=f"minio://music/played-{i}.mp3",
        )
        for i in range(101)
    ]
    fresh = Track(
        title="fresh-from-known-artist",
        artist="KnownArtist",
        duration=100,
        source="local",
        file_path="minio://music/fresh.mp3",
    )
    db.add_all([*played, fresh])
    db.commit()

    now = datetime.now(timezone.utc)
    db.execute(
        user_track_plays.insert(),
        [
            {
                "user_id": user.id,
                "track_id": track.id,
                "play_count": 1,
                "last_played": now - timedelta(minutes=i),
            }
            for i, track in enumerate(played)
        ],
    )
    db.commit()
    fresh_id = fresh.id
    played_ids = {track.id for track in played}

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="history-user"),
    )
    assert resp.status_code == 200, resp.text

    ids = {t["id"] for t in resp.json() if uuid_or_none(t["id"])}
    assert fresh_id in ids, "новый трек знакомого артиста должен попасть в flow"
    assert ids.isdisjoint(played_ids), (
        "flow вернул уже прослушанный трек вместо другой композиции артиста"
    )


def test_flow_includes_similar_artists(client, db, monkeypatch):
    """В волне должны появляться НОВЫЕ артисты, а не только выбранные юзером.

    Боевая регрессия: единственный источник похожести (радио YT Music) молчал,
    а вкусовой фильтр отбраковывал всё, что не курировано, — поэтому поток
    состоял ровно из тех 4 артистов, которых юзер выбрал при регистрации.
    Здесь радио пусто (как на проде), похожесть даёт граф артистов.
    """
    user = create_user(db)
    _liked(db, user)

    neighbours = [
        _external("UnknownNeighbour", "Ночная смена", "vid1"),
        _external("AnotherNeighbour", "Второй трек", "vid2"),
    ]

    async def _similar(artist):
        return neighbours

    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)

    resp = client.get("/api/recommendations/flow?limit=5", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text

    artists = {t["artist"] for t in resp.json()}
    assert artists & {"UnknownNeighbour", "AnotherNeighbour"}, (
        f"похожие артисты не дошли до выдачи: {artists}"
    )


def test_flow_includes_lastfm_similar_tracks(client, db, monkeypatch):
    """Похожие треки Last.fm доезжают до выдачи, когда YT-разведка молчит.

    Тот самый случай, ради которого источник и добавлен: у юзера нет ни одного
    ytmusic-трека, поэтому радио сеять нечем, а граф артистов (тоже YT) пуст.
    Похожесть по паре артист+название от videoId не зависит и работает —
    см. app/beets_similar.py и модульный docstring flow.py.
    """
    user = create_user(db)
    _liked(db, user)

    async def _lastfm(request, artist, title):
        # Курированный трек — "GoodArtist - liked-song" (см. _liked).
        assert (artist, title) == ("GoodArtist", "liked-song")
        return [_external("SimilarByName", "похожий трек", "lfm1")]

    monkeypatch.setattr("app.routers.flow._lastfm_pool", _lastfm)

    resp = client.get("/api/recommendations/flow?limit=5", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text

    artists = {t["artist"] for t in resp.json()}
    assert "SimilarByName" in artists, (
        f"похожие по названию треки не дошли до выдачи: {artists}"
    )


def test_flow_trusts_lastfm_more_than_artist_graph(client, db, monkeypatch):
    """Track-similar provenance даёт больший score при равных кандидатах."""
    user = create_user(db)
    _liked(db, user)

    graph_calls = []

    async def _graph(artist):
        graph_calls.append(artist)
        return [_external("GraphNeighbour", "сосед по графу", "g1")]

    async def _lastfm(request, artist, title):
        return [
            _external(f"Similar{i}", f"похожий трек {i}", f"lfm{i}") for i in range(6)
        ]

    monkeypatch.setattr("app.routers.flow._similar_pool", _graph)
    monkeypatch.setattr("app.routers.flow._lastfm_pool", _lastfm)

    resp = client.get("/api/recommendations/flow?limit=5", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text

    artists = {t["artist"] for t in resp.json()}
    assert artists, "выдача пуста"
    assert "GraphNeighbour" not in artists, f"граф артистов вытеснил похожие треки: {artists}"
    assert graph_calls, "граф может расширять общий пул без отдельной квоты"


def test_flow_prefers_new_tracks_from_loved_artists(client, db, monkeypatch):
    """Похожие артисты не вытесняют непрослушанные треки любимого автора."""
    user = create_user(db)
    _liked(db, user, artist="LovedArtist")

    async def _favorite(request, artist):
        return [
            _external("LovedArtist", f"новый любимый {i}", f"loved{i}")
            for i in range(8)
        ]

    async def _similar(artist):
        return [
            _external(f"RandomNeighbour{i}", f"чужой {i}", f"random{i}")
            for i in range(8)
        ]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)

    resp = client.get(
        "/api/recommendations/flow?limit=10", headers=auth_headers(client)
    )
    assert resp.status_code == 200, resp.text
    artists = [t["artist"] for t in resp.json()]
    assert "LovedArtist" in artists, artists
    assert any(artist.startswith("RandomNeighbour") for artist in artists), artists


def test_flow_prioritizes_loved_artist_over_merely_played(client, db, monkeypatch):
    """Явный любимый артист идёт раньше сигнала от одного прослушивания."""
    user = create_user(db)
    _liked(db, user, artist="LovedArtist")
    played = Track(
        title="один раз прослушан",
        artist="MerelyPlayed",
        duration=100,
        source="local",
        file_path="minio://music/merely-played.mp3",
    )
    db.add(played)
    db.commit()
    db.execute(
        user_track_plays.insert().values(
            user_id=user.id,
            track_id=played.id,
            play_count=1,
            last_played=datetime.now(timezone.utc),
        )
    )
    db.commit()

    async def _favorite(request, artist):
        prefix = "loved" if artist == "LovedArtist" else "played"
        return [
            _external(artist, f"новый {artist} {i}", f"{prefix}{i}")
            for i in range(5)
        ]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr(
        "app.routers.flow.weighted_order", lambda keys, weights: list(keys)
    )

    resp = client.get("/api/recommendations/flow?limit=5", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text
    artists = [track["artist"] for track in resp.json()]
    assert artists[0] == "LovedArtist", artists
    assert artists.count("LovedArtist") > artists.count("MerelyPlayed"), artists


def test_flow_rotates_loved_artists_between_batches(client, db, monkeypatch):
    """Следующая порция не повторяет треки и ротирует любимых артистов."""
    user = create_user(db)
    user.preferred_artists = [f"Loved{i}" for i in range(8)]
    db.commit()

    async def _favorite(request, artist):
        suffix = artist.removeprefix("Loved")
        return [
            _external(artist, f"трек {artist}-{i}", f"loved{suffix}_{i}")
            for i in range(3)
        ]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr(
        "app.routers.flow.weighted_order", lambda keys, weights: list(keys)
    )

    headers = auth_headers(client)
    first = client.get("/api/recommendations/flow?limit=6", headers=headers)
    second = client.get("/api/recommendations/flow?limit=6", headers=headers)
    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text

    first_artists = {track["artist"] for track in first.json()}
    second_artists = {track["artist"] for track in second.json()}
    first_ids = {track["external_id"] for track in first.json()}
    second_ids = {track["external_id"] for track in second.json()}
    assert first_ids.isdisjoint(second_ids), (first_ids, second_ids)
    # Ротация дошла до имён, которых в первой порции не было.
    assert second_artists - first_artists, (first_artists, second_artists)
    assert len(first_artists) >= 2
    assert len(second_artists) >= 2


def test_flow_spreads_dominant_artist(client, db, monkeypatch):
    """Артист, у которого треков больше всех, не идёт в выдаче блоком.

    Боевой симптом: `kizaru, kizaru, kizaru` в конце порции и 8 треков Trapt из
    15. Причина — последний резерв (take_overflow) сортировал по занятости один
    раз и резал срезом, отдавая весь остаток одного артиста подряд.
    Пул специально беднее выдачи по числу артистов: полностью избежать повторов
    тут невозможно, но три подряд — уже дефект.
    """
    user = create_user(db)
    _liked(db, user)

    pool = [_external("Solo", f"track {i}", f"solo{i}") for i in range(10)]
    pool += [_external("Other", f"other {i}", f"other{i}") for i in range(3)]
    pool += [_external("Third", f"third {i}", f"third{i}") for i in range(3)]

    async def _similar(artist):
        return pool

    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)

    resp = client.get("/api/recommendations/flow?limit=8", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text

    order = [t["artist"] for t in resp.json()]
    assert order, "flow вернул пустую выдачу"
    longest = best = 1
    for i in range(1, len(order)):
        longest = longest + 1 if order[i] == order[i - 1] else 1
        best = max(best, longest)
    assert best < 3, f"артист идёт блоком: {order}"
    # A-B-A-B здесь НЕ проверяем: артистов в пуле меньше, чем требует разнос, а
    # единственный способ разложить три имени без «через один» — строгая ротация
    # A B C A B C, то есть ровно тот дефект, из-за которого выбор в
    # interleave_artists сделан контекстным и воспроизводимым. Непериодичность проверяется на
    # многих прогонах в test_diversity.py.
    # Миноритарные артисты не должны быть вытеснены доминирующим целиком.
    assert len(set(order)) >= 3, f"выдача выродилась в одного-двух артистов: {order}"


def test_flow_ignores_other_users_library(client, db):
    """Треки, приведённые в базу ДРУГИМ юзером, не попадают в чужую волну.

    Боевой симптом: завёлся второй юзер, импортировал плейлист на 185 треков —
    и они поехали в волну первому. Таблица tracks общая, владельца у трека нет,
    а Track.play_count — счётчик на всех юзеров сразу, поэтому страховочный
    добор (`order_by(desc(play_count))` по всей базе) возглавлял тот, кто
    последним много слушал, и его библиотека уезжала остальным.

    Приманка проходит вкусовой фильтр добора (require_signal): жанр по названию
    определяется, а жанров вкуса у Алисы нет, поэтому genre_is_compatible
    пропускает. Единственное, что её теперь останавливает, — скоуп артистов.

    Профиль Алисы намеренно БЕЗ жанрового сигнала: непустой profile["genres"]
    поднимает build_keyword_filters, а он строит Postgres-regex (`~*` с `\\y`),
    который SQLite в тестах не выполняет.
    """
    alice = create_user(db, username="alice")
    bob = create_user(db, username="bob")

    # Профиль Алисы: один курированный артист, названия нейтральные (жанр по
    # ним не угадывается).
    alice_pl = Playlist(name="Понравившиеся", is_public=False, is_liked=True, owner_id=alice.id)
    db.add(alice_pl)
    db.commit()
    db.refresh(alice_pl)
    own = Track(
        title="Мой любимый",
        artist="AliceArtist",
        duration=100,
        source="local",
        file_path="minio://music/own.mp3",
    )
    own_more = Track(
        title="Второй",
        artist="AliceArtist",
        duration=100,
        source="local",
        file_path="minio://music/own2.mp3",
    )
    db.add_all([own, own_more])
    db.commit()
    db.execute(
        playlist_tracks.insert().values(playlist_id=alice_pl.id, track_id=own.id, position=0)
    )
    db.commit()

    # Библиотека Боба: play_count намного выше, чем у Алисы, — именно она и
    # возглавляла глобальный добор.
    bob_pl = Playlist(name="Импорт", is_public=False, is_liked=False, owner_id=bob.id)
    db.add(bob_pl)
    db.commit()
    db.refresh(bob_pl)
    bob_tracks = [
        Track(
            title=f"Bob phonk {i}",
            artist=f"BobArtist{i}",
            duration=100,
            source="local",
            file_path=f"minio://music/bob{i}.mp3",
            play_count=500 + i,
        )
        for i in range(12)
    ]
    db.add_all(bob_tracks)
    db.commit()
    for pos, t in enumerate(bob_tracks):
        db.execute(
            playlist_tracks.insert().values(
                playlist_id=bob_pl.id, track_id=t.id, position=pos
            )
        )
    db.commit()

    resp = client.get("/api/recommendations/flow?limit=10", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text

    mix = resp.json()
    artists = {t["artist"] for t in mix}
    leaked = {a for a in artists if a.startswith("BobArtist")}
    assert not leaked, f"в волну Алисы протекла библиотека Боба: {leaked}"
    # Иначе тест прошёл бы и на пустой выдаче, ничего не проверив.
    assert "AliceArtist" in artists, f"своя библиотека тоже пропала: {artists}"


def test_flow_response_is_not_cacheable(client, db):
    """Ответ волны уникален на каждый запрос — кэшировать его нельзя.

    Браузер, закэшировав выдачу, играл после перезагрузки ту же цепочку: запрос
    не доходил до бэкенда, серверная история flow:history не двигалась и ротация
    артистов не работала. Прокси это запрещает (см. nginx), но dev-путь через
    vite-прокси идёт мимо nginx — заголовок обязан ставить сам эндпоинт.
    """
    user = create_user(db)
    _liked(db, user)

    resp = client.get("/api/recommendations/flow?limit=5", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text
    assert resp.headers.get("cache-control") == "no-store"


def _rich_familiar_profile(db, username="alice"):
    """Десять курированных артистов с непрослушанными треками — знакомого хватает
    на всю порцию, поэтому доля разведки определяется ТОЛЬКО настройкой."""
    user = create_user(db, username=username)
    _liked(db, user)
    liked_pl = db.query(Playlist).filter_by(owner_id=user.id, is_liked=True).first()

    pos = 10
    for a in range(10):
        seed = Track(
            title=f"свой сид {a}",
            artist=f"OwnArtist{a}",
            duration=100,
            source="local",
            file_path=f"minio://music/seed{a}.mp3",
        )
        db.add(seed)
        db.commit()
        db.execute(playlist_tracks.insert().values(
            playlist_id=liked_pl.id, track_id=seed.id, position=pos))
        pos += 1
        for i in range(2):
            db.add(Track(
                title=f"свой трек {a}-{i}",
                artist=f"OwnArtist{a}",
                duration=100,
                source="local",
                file_path=f"minio://music/own{a}_{i}.mp3",
            ))
            db.commit()
    db.commit()
    return user


def test_flow_does_not_force_exploration_when_trusted_pool_is_rich(
    client, db, monkeypatch
):
    """Новые артисты не вытесняют точные рекомендации при богатом пуле.

    Повторы теперь исключаются историей прослушиваний и выданных порций, поэтому
    для их устранения не нужна обязательная доля разведки. У каждого из десяти
    курированных артистов есть непрослушанные треки, которых достаточно на всю
    порцию. Проверяется ДЕФОЛТНАЯ доля разведки: юзер её не менял.
    """
    _rich_familiar_profile(db)

    # Разведка живая: граф артистов даёт треки НОВЫХ артистов. Берём
    # _similar_pool, а не радио: радио строится от videoId, а ytmusic-треков у
    # юзера нет — сида не будет и радио не вызовется вовсе.
    async def _similar(artist):
        return [
            _external(f"NeighbourArtist{i}", f"новый трек {i}", f"ext{i}")
            for i in range(6)
        ]

    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)

    resp = client.get("/api/recommendations/flow?limit=15", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text

    mix = resp.json()
    artists = [t["artist"] for t in mix]
    assert len(artists) == 15, artists
    assert all(a.startswith("OwnArtist") for a in artists), (
        f"разведка вытеснила точные рекомендации знакомых артистов: {artists}"
    )


def test_flow_high_discovery_ratio_keeps_graph_as_a_candidate_source(
    client, db, monkeypatch
):
    """Высокая цель продолжает расширять пул через граф артистов."""
    user = _rich_familiar_profile(db, "much-new-user")
    user.discovery_ratio = 0.6
    db.commit()

    graph_calls = []

    async def _similar(artist):
        graph_calls.append(artist)
        return [
            _external(f"NeighbourArtist{i}", f"новый трек {i}", f"ext{i}")
            for i in range(6)
        ]

    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)

    resp = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="much-new-user"),
    )
    assert resp.status_code == 200, resp.text
    artists = [t["artist"] for t in resp.json()]
    assert len(artists) == 15, artists
    assert graph_calls, "graph source should be allowed to widen the candidate pool"
    assert sum(artist.startswith("NeighbourArtist") for artist in artists) == 6


def test_flow_max_discovery_ratio_prioritizes_new_artists_over_likes(
    client, db, monkeypatch
):
    """Максимальный приоритет не должен превращаться в выдачу из лайков."""
    user = _rich_familiar_profile(db, "max-discovery-user")
    user.discovery_ratio = 1.0
    db.commit()

    async def _similar(artist):
        return [
            _external(
                f"NeighbourArtist-{artist}-{index}",
                f"новый трек {artist}-{index}",
                f"max-new-{artist}-{index}",
            )
            for index in range(10)
        ]

    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)

    def _score(item, **_kwargs):
        artist = getattr(item, "artist", "")
        return 100.0 if artist.startswith(("OwnArtist", "GoodArtist")) else 0.0

    monkeypatch.setattr("app.routers.flow.score_track", _score)

    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="max-discovery-user"),
    )
    assert response.status_code == 200, response.text
    tracks = response.json()
    familiar = {f"ownartist{i}" for i in range(10)} | {"goodartist"}
    novel = [track for track in tracks if track["artist"].lower() not in familiar]
    assert len(tracks) == 15
    assert len(novel) == 15, tracks
    assert len({track["artist"] for track in novel}) >= 8


def test_flow_max_discovery_ratio_falls_back_to_familiar_tracks(client, db):
    """Пустая разведка не должна укорачивать порцию на максимуме."""
    user = _rich_familiar_profile(db, "max-discovery-fallback-user")
    user.discovery_ratio = 1.0
    db.commit()

    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="max-discovery-fallback-user"),
    )
    assert response.status_code == 200, response.text
    tracks = response.json()
    assert len(tracks) == 15
    assert all(
        track["artist"].startswith(("OwnArtist", "GoodArtist"))
        for track in tracks
    )


def test_flow_high_discovery_ratio_prefers_fresh_local_tracks_before_likes(
    client, db, monkeypatch
):
    """Частичный внешний пул не добирает порцию лайками сверх их квоты."""
    user = create_user(db, username="partial-discovery-user")
    liked_playlist = Playlist(
        name="Понравившиеся",
        is_public=False,
        is_liked=True,
        owner_id=user.id,
    )
    db.add(liked_playlist)
    db.commit()
    db.refresh(liked_playlist)

    liked = [
        Track(
            title=f"liked-{index}",
            artist="KnownArtist" if index == 0 else f"KnownArtist {index}",
            duration=100,
            source="local",
            file_path=f"minio://music/liked-{index}.mp3",
        )
        for index in range(12)
    ]
    fresh = [
        Track(
            title=f"fresh-{index}",
            artist="KnownArtist",
            duration=100,
            source="local",
            file_path=f"minio://music/fresh-{index}.mp3",
        )
        for index in range(8)
    ]
    db.add_all([*liked, *fresh])
    db.commit()
    db.execute(
        playlist_tracks.insert(),
        [
            {"playlist_id": liked_playlist.id, "track_id": track.id, "position": index}
            for index, track in enumerate(liked)
        ],
    )
    db.commit()
    user.discovery_ratio = 0.6
    db.commit()

    async def _similar(_artist):
        return [_external("NewArtist", "one new track", "partial-new")]

    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)

    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="partial-discovery-user"),
    )
    assert response.status_code == 200, response.text
    tracks = response.json()
    # Неслышанных локальных треков всего восемь плюс один свежий внешний
    # кандидат. Порция обрывается на них и на квоте лайков — добивать её до
    # запрошенных пятнадцати повтором понравившегося поток не должен.
    expected_liked = min(liked_slots(15), 15 - discovery_slots(15, 0.6))
    assert expected_liked, "на 0.6 квота лайков ещё не должна обнуляться"
    assert len(tracks) == 8 + 1 + expected_liked, tracks
    assert sum(track["title"].startswith("fresh-") for track in tracks) == 8
    assert sum(track["title"].startswith("liked-") for track in tracks) == expected_liked


def test_flow_zero_discovery_ratio_softly_demotes_lastfm_candidates(
    client, db, monkeypatch
):
    """Нулевой prior не резервирует места и опускает менее точную разведку."""
    user = _rich_familiar_profile(db, "no-new-flow-user")
    user.discovery_ratio = 0.0
    db.commit()

    async def _lastfm(request, artist, title):
        return [
            _external(f"Similar{i}", f"похожий трек {i}", f"lfm{i}") for i in range(6)
        ]

    monkeypatch.setattr("app.routers.flow._lastfm_pool", _lastfm)

    resp = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="no-new-flow-user"),
    )
    assert resp.status_code == 200, resp.text
    artists = [t["artist"] for t in resp.json()]
    assert len(artists) == 15, artists
    assert all(a.startswith("OwnArtist") for a in artists), (
        f"менее точная разведка вытеснила богатый знакомый пул: {artists}"
    )


def test_flow_does_not_open_artist_catalog_after_one_play(client, db, monkeypatch):
    """Одно случайное прослушивание не превращает артиста в любимого."""
    user = create_user(db, username="single-play-user")
    played = Track(
        title="случайный трек",
        artist="AccidentalArtist",
        duration=100,
        source="local",
        file_path="minio://music/accidental.mp3",
    )
    db.add(played)
    db.commit()
    db.execute(
        user_track_plays.insert().values(
            user_id=user.id,
            track_id=played.id,
            play_count=1,
            last_played=datetime.now(timezone.utc),
        )
    )
    db.commit()

    requested_artists = []

    async def _favorite(request, artist):
        requested_artists.append(artist)
        return [_external(artist, "ещё один трек", "accidental-new")]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="single-play-user"),
    )
    assert resp.status_code == 200, resp.text
    assert requested_artists == [], requested_artists


def test_imported_playlist_artist_is_reachable_but_not_trusted(
    client, db, monkeypatch
):
    """Импорт открывает КАТАЛОГ артиста, но не доверие к нему.

    Порог _PLAYLIST_ARTIST_MIN_TRACKS раньше закрывал и то и другое разом, и
    артист с одним импортированным треком не доходил до потока ни одним
    генератором: в catalog_artists его нет, в trusted_artist_keys нет, его
    собственные треки исключены как «уже в коллекции», а в artist_weight он есть
    — поэтому и новым не считается. Каталог доступен с первого трека; вкусовой
    байпас (curated / trusted) — по-прежнему только начиная с порога.
    """
    user = create_user(db, username="imported-playlist-user")
    _imported_playlist(db, user, [("ImportedArtist", "imported song")])

    requested_artists = []

    async def _favorite(request, artist):
        requested_artists.append(artist)
        return [_external(artist, "трек из каталога", "imported-one-track")]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="imported-playlist-user"),
    )
    assert resp.status_code == 200, resp.text
    assert "ImportedArtist" in requested_artists, requested_artists
    delivered = {track.get("external_id") for track in resp.json()}
    assert "imported-one-track" in delivered, delivered

    profile = _taste_profile(db, user.id)
    key = "importedartist"
    assert profile["artist_weight"].get(key), profile["artist_weight"]
    assert key not in profile["curated_artist_keys"], profile["curated_artist_keys"]
    assert key not in profile["trusted_artist_keys"], profile["trusted_artist_keys"]


def test_standard_flow_uses_imported_playlist_artists(client, db, monkeypatch):
    """Trusted imported playlist artists contribute to the main flow."""
    user = create_user(db, username="imported-standard-flow-user")
    _imported_playlist(
        db,
        user,
        [("ImportedArtist", f"imported song {i}") for i in range(3)],
    )

    requested_artists = []

    async def _favorite(request, artist):
        requested_artists.append(artist)
        return [_external(artist, "fresh catalog song", "imported-favorite")]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)

    resp = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="imported-standard-flow-user"),
    )
    assert resp.status_code == 200, resp.text
    assert "ImportedArtist" in requested_artists
    assert any(
        track.get("external_id") == "imported-favorite" for track in resp.json()
    )


def _imported_playlist(db, user, tracks, name="Imported"):
    """Импортированный плейлист: (артист, название) → треки в коллекции юзера."""
    playlist = Playlist(
        name=name,
        description="Импортировано из SoundCloud",
        is_public=False,
        owner_id=user.id,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    for position, (artist, title) in enumerate(tracks):
        track = Track(
            title=title,
            artist=artist,
            duration=100,
            source="local",
            file_path=f"minio://music/{artist}-{position}.mp3",
        )
        db.add(track)
        db.commit()
        db.execute(
            playlist_tracks.insert().values(
                playlist_id=playlist.id, track_id=track.id, position=position
            )
        )
    db.commit()
    return playlist


def test_flow_needs_three_playlist_tracks_to_call_an_artist_favorite(db):
    """Один трек из импорта любимым артиста не делает, три — делают.

    Импорт приводит сотни имён одним движением, и каждое становилось любимым с
    первого же трека: любимый проходит вкусовой фильтр в обход всех проверок и
    открывает внешний каталог этого имени. Порог — по числу треков артиста в
    собственных плейлистах (_PLAYLIST_ARTIST_MIN_TRACKS).
    """
    from app.routers.flow import _taste_profile

    user = create_user(db, username="import-threshold-user")
    _imported_playlist(
        db,
        user,
        [("RealFavorite", f"песня {i}") for i in range(3)]
        + [("PassingBy", "единственная песня"), ("AlsoPassing", "тоже одна")],
    )

    profile = _taste_profile(db, user.id)
    curated = set(profile["curated_artist_keys"])
    assert "realfavorite" in curated
    assert curated.isdisjoint({"passingby", "alsopassing"}), curated
    # Каталог провайдера открываем только для достаточно подтверждённых имён.
    assert [a.lower() for a in profile["playlist_artists"]] == ["realfavorite"]
    # Но их треки остаются СВОЕЙ библиотекой: артист не выпадает из скоупа,
    # иначе локальный пул перестал бы видеть остальной каталог этих имён.
    assert {"passingby", "alsopassing"} <= set(profile["artist_weight"])


def test_flow_keeps_import_only_library_out_of_global_top(client, db):
    """Библиотека из одиночных импортов не включает холодный старт.

    Ни один артист порога любимого не набирает, но вкус у юзера есть — чужой
    глобальный топ по play_count ему тем более противопоказан (см. регрессию в
    test_flow_ignores_other_users_library).
    """
    user = create_user(db, username="import-only-user")
    _imported_playlist(db, user, [("MineArtist", "своя песня")])
    # Второй трек того же артиста НЕ в плейлисте — иначе выдача пуста по
    # постороннему поводу (плейлистные треки исключаются как «уже в коллекции»)
    # и тест прошёл бы, ничего не проверив.
    mine_fresh = Track(
        title="ещё своя песня",
        artist="MineArtist",
        duration=100,
        source="local",
        file_path="minio://music/mine-fresh.mp3",
    )
    db.add(mine_fresh)
    db.commit()

    stranger = create_user(db, username="stranger")
    stranger_pl = Playlist(name="Импорт", is_public=False, owner_id=stranger.id)
    db.add(stranger_pl)
    db.commit()
    db.refresh(stranger_pl)
    loud = [
        Track(
            title=f"Чужой хит {i}",
            artist=f"StrangerArtist{i}",
            duration=100,
            source="local",
            file_path=f"minio://music/stranger{i}.mp3",
            play_count=900 + i,
        )
        for i in range(10)
    ]
    db.add_all(loud)
    db.commit()
    for position, track in enumerate(loud):
        db.execute(
            playlist_tracks.insert().values(
                playlist_id=stranger_pl.id, track_id=track.id, position=position
            )
        )
    db.commit()

    resp = client.get(
        "/api/recommendations/flow?limit=10",
        headers=auth_headers(client, username="import-only-user"),
    )
    assert resp.status_code == 200, resp.text
    artists = {t["artist"] for t in resp.json()}
    leaked = {a for a in artists if a.startswith("Stranger")}
    assert not leaked, f"в волну протекла чужая библиотека: {leaked}"
    assert "MineArtist" in artists, f"своя библиотека тоже пропала: {artists}"


def test_flow_searches_explicit_genres(client, db, monkeypatch):
    """Выбранный жанр создаёт внешний пул — хиты артистов жанра по Last.fm, а
    не поиск по слову (тот приносил «POP IT», «Rock That Body», 2026-10-13)."""
    user = create_user(db, username="genre-user")
    user.preferred_genres = ["phonk"]
    db.commit()

    pools, searched = [], []

    async def _genre_pool(request, genre, part):
        pools.append(genre)
        return [
            _external(f"PhonkArtist{i}", f"night ride {i}", f"phonk{i}")
            for i in range(6)
        ]

    async def _tag(request, query):
        searched.append(query)
        return []

    monkeypatch.setattr("app.routers.flow._genre_hits_pool", _genre_pool)
    monkeypatch.setattr("app.routers.flow._tag_pool", _tag)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="genre-user"),
    )
    assert resp.status_code == 200, resp.text
    assert pools == ["phonk"], pools
    assert not any("phonk" in query for query in searched), searched
    mix = resp.json()
    assert len(mix) == 5, mix
    assert all(track["artist"].startswith("PhonkArtist") for track in mix), mix


def test_tag_search_requires_the_searched_words_not_just_the_language(
    client, db, monkeypatch
):
    """Теговый поиск — единственный пул без родословной, и язык ему не сигнал.

    make_relevance_check доходит до языкового прокси раньше ключевых слов (жанр
    у внешнего трека пуст), поэтому у юзера с кириллической библиотекой ЛЮБОЙ
    русскоязычный трек из сырого полнотекстового поиска проходил как «в духе
    вкуса», а найденное строго по теме, но латиницей — отбраковывалось. Именно
    так в поток попадали новые артисты, не имеющие к вкусу отношения.
    """
    user = create_user(db, username="tag-leak-user")
    now = datetime.now(timezone.utc)
    # Слово-тег из названий (встречается в двух лайках), жанр не выбран.
    _liked_at(db, user, [("Кровосток", "phonk дно", now), ("Кровосток", "phonk тело", now)])
    db.commit()

    captured = []

    async def _tag(request, query):
        captured.append(query)
        word = query.split()[0]
        return [
            _external("Тематический", f"{word} трек", "tag-on-topic"),
            _external("Посторонний", "случайная русская песня", "tag-off-topic"),
        ]

    monkeypatch.setattr("app.routers.flow._tag_pool", _tag)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="tag-leak-user"),
    )
    assert resp.status_code == 200, resp.text
    assert captured, "теговая разведка не запускалась"
    delivered = {track.get("external_id") for track in resp.json()}
    assert "tag-on-topic" in delivered, delivered
    assert "tag-off-topic" not in delivered, delivered


def test_flow_sparse_pool_caps_an_unknown_artist(client, db, monkeypatch):
    """Бедный пул из одного незнакомого артиста не забивает им порцию: не
    больше flow_session.MAX_ARTIST_PER_PORTION, порция короче. Прод,
    2026-10-20: 6 треков скипаемого артиста из 8 подряд."""
    from app import flow_session

    user = create_user(db, username="discovery-cap-user")
    _liked(db, user)

    async def _similar(artist):
        return [_external("Solo", f"track {i}", f"solo-cap-{i}") for i in range(10)]

    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)

    resp = client.get(
        "/api/recommendations/flow?limit=8",
        headers=auth_headers(client, username="discovery-cap-user"),
    )
    assert resp.status_code == 200, resp.text
    artists = [track["artist"] for track in resp.json()]
    assert artists.count("Solo") == flow_session.MAX_ARTIST_PER_PORTION, artists


def test_excluded_detected_artist_stays_out_of_taste_profile(client, db):
    """Артист, убранный из автоопределения, не возвращается из истории."""
    user = create_user(db, username="excluded-detected-user")
    user.excluded_artists = ["DetectedArtist"]
    track = Track(
        title="detected track",
        artist="DetectedArtist",
        duration=100,
        source="local",
        file_path="minio://music/detected.mp3",
    )
    db.add(track)
    db.commit()
    db.execute(
        user_track_plays.insert().values(
            user_id=user.id,
            track_id=track.id,
            play_count=3,
            last_played=datetime.now(timezone.utc),
        )
    )
    db.commit()

    response = client.get(
        "/api/users/me/taste",
        headers=auth_headers(client, username="excluded-detected-user"),
    )
    assert response.status_code == 200, response.text
    assert "DetectedArtist" not in response.json()["artists"]


def test_collab_counts_for_its_lead_artist_in_taste_profile(db):
    """Прод 2026-10-25: лайк фита «SQWOZ BAB, Джарахов» ставил строку коллаба
    в любимые. Вес уходит первому исполнителю, участник фита места не
    получает, а строка коллаба остаётся знакомой для _artist_affinity."""
    from app.routers.flow import _taste_profile

    user = create_user(db, username="collab-profile-user")
    track = Track(
        title="collab track",
        artist="Lead Artist, Guest Artist",
        duration=100,
        source="local",
        file_path="minio://music/collab.mp3",
    )
    db.add(track)
    db.commit()
    db.execute(
        user_track_plays.insert().values(
            user_id=user.id,
            track_id=track.id,
            play_count=3,
            last_played=datetime.now(timezone.utc),
        )
    )
    db.commit()

    profile = _taste_profile(db, user.id)
    assert profile["artists"] == ["Lead Artist"]
    assert "guest artist" not in profile["artist_weight"]
    assert "lead artist, guest artist" in profile["artist_weight"]


def test_hidden_detected_artist_still_plays_in_wave(client, db):
    """Прод 2026-10-22: крестик у подсказки «Определено по вашим
    прослушиваниям» вычеркнул юзеру из волны артиста 8 из 11 его лайков.
    Скрытая подсказка — не запрет: профиль волны артиста сохраняет."""
    user = create_user(db, username="hidden-detected-user")
    user.excluded_artists = ["DetectedArtist"]
    track = Track(
        title="detected track",
        artist="DetectedArtist",
        duration=100,
        source="local",
        file_path="minio://music/detected.mp3",
    )
    db.add(track)
    db.commit()
    db.execute(
        user_track_plays.insert().values(
            user_id=user.id,
            track_id=track.id,
            play_count=3,
            last_played=datetime.now(timezone.utc),
        )
    )
    db.commit()

    profile = flow_router._taste_profile(db, user.id)
    assert "detectedartist" in {a.lower() for a in profile["artists"]}
    assert "detectedartist" not in profile["banned_artists"]


def test_preferences_persist_detected_artist_exclusion_and_explicit_override(client, db):
    user = create_user(db, username="excluded-preferences-user")
    headers = auth_headers(client, username="excluded-preferences-user")

    saved = client.put(
        "/api/users/me/preferences",
        headers=headers,
        json={
            "preferred_genres": [],
            "preferred_artists": [],
            "excluded_artists": ["AutoArtist", "AutoArtist"],
        },
    )
    assert saved.status_code == 200, saved.text
    assert saved.json()["excluded_artists"] == ["AutoArtist"]

    explicit = client.put(
        "/api/users/me/preferences",
        headers=headers,
        json={
            "preferred_genres": [],
            "preferred_artists": ["AutoArtist"],
            "excluded_artists": ["AutoArtist"],
        },
    )
    assert explicit.status_code == 200, explicit.text
    assert explicit.json()["preferred_artists"] == ["AutoArtist"]
    assert explicit.json()["excluded_artists"] == []


def _popular(artist, index, play_count):
    """Внешний трек с метрикой прослушиваний СВОЕЙ площадки."""
    track = _external(artist, f"трек {index}", f"cat{index}")
    track.play_count = play_count
    return track


def test_unproven_artist_contributes_only_his_popular_tracks(client, db, monkeypatch):
    """Артист, ещё не доказавший «любимость», представлен популярным.

    Популярность — метрика площадки, с которой трек подтянулся (play_count у
    ExternalTrackResponse), а не порядок выдачи провайдера: один лайк открывает
    каталог, но выбирать из него глубину рано.
    """
    user = create_user(db, username="unproven-artist-user")
    _liked(db, user, artist="OneLikeArtist")

    catalog = [_popular("OneLikeArtist", i, count) for i, count in enumerate(
        [3, 40, 900, 7, 700, 0, 800, 12, 500, 1, 600, 25]
    )]

    async def _favorite(request, artist):
        assert artist == "OneLikeArtist"
        return catalog

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    # Порядок пула должен решать сам: общая модель иначе перебивает выбор
    # источника своими признаками (свежесть, акустика, контекст).
    monkeypatch.setattr("app.routers.flow.score_track", lambda item, **kwargs: 1.0)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="unproven-artist-user"),
    )
    assert resp.status_code == 200, resp.text
    delivered = {track["external_id"] for track in resp.json()}
    top_five = {
        track.external_id
        for track in sorted(catalog, key=lambda t: -t.play_count)[:5]
    }
    assert delivered == top_five, delivered


@pytest.mark.parametrize("catalog_index", [10, 19])
def test_proven_artist_contributes_any_track_from_his_catalog(
    client, db, monkeypatch, catalog_index
):
    """Доказавший «любимость» артист отдаёт любой трек, а не свой хит-парад.

    Три импортированных трека — вес выше порога _ARTIST_PROVEN_WEIGHT, поэтому
    выбор идёт по всей глубине каталога: иначе волна крутит одну и ту же
    верхушку, сколько бы артист ни был любим.

    Хиты выбираются чаще, поэтому глубокий трек не обязан быть в каждой порции.
    """
    user = create_user(db, username="proven-artist-user")
    _imported_playlist(
        db, user, [("ProvenArtist", f"импорт {i}") for i in range(3)]
    )
    # Свои песни артиста уже стоят в очереди фронта — коллекция не предлагается
    # (_favorite_collection_candidates), здесь проверяется провайдерский каталог.
    queued = ",".join(
        str(track.id) for track in db.query(Track).filter(Track.artist == "ProvenArtist")
    )

    # Монотонная метрика: популярный хвост каталога отличить от головы легко.
    catalog = [_popular("ProvenArtist", i, 1000 - i * 10) for i in range(20)]

    async def _favorite(request, artist):
        return catalog

    # UUID пользователя меняет контекст перемешивания. Фиксируем случайные
    # ключи каталога, чтобы выбранный глубокий трек выиграл при любом UUID.
    original_jitter = flow_router.stable_jitter
    selected_key = f"favorite-any:ProvenArtist:ytmusic:cat{catalog_index}"

    def _catalog_jitter(context, key):
        if key.startswith("favorite-any:ProvenArtist:"):
            return 0.999999 if key == selected_key else 0.5
        return original_jitter(context, key)

    monkeypatch.setattr(flow_router, "stable_jitter", _catalog_jitter)
    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr("app.routers.flow.score_track", lambda item, **kwargs: 1.0)

    resp = client.get(
        f"/api/recommendations/flow?limit=5&exclude={queued}",
        headers=auth_headers(client, username="proven-artist-user"),
    )
    assert resp.status_code == 200, resp.text
    delivered = [track["external_id"] for track in resp.json()]
    assert delivered, resp.text
    assert set(delivered) <= {track.external_id for track in catalog}, delivered
    top_five = [track.external_id for track in catalog[:5]]
    assert set(delivered) != set(top_five), delivered
    assert f"cat{catalog_index}" in delivered, delivered


def test_artist_page_order_counts_as_popularity_without_views(client, db, monkeypatch):
    """Страница артиста YT Music отдаёт топ без views, но по популярности.

    Раньше у всего такого каталога popularity была 0, ранкер видел хит и
    глубокий трек одинаковыми, и в волну шло что угодно из глубины. Здесь пул
    нарочно перевёрнут: без provider_rank выиграли бы худшие места.
    """
    user = create_user(db, username="artist-page-rank-user")
    _liked(db, user, artist="RankedArtist")

    catalog = []
    for rank in reversed(range(10)):
        track = _popular("RankedArtist", rank, 0)
        track.provider_rank = rank
        catalog.append(track)

    async def _favorite(request, artist):
        return catalog

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="artist-page-rank-user"),
    )
    assert resp.status_code == 200, resp.text
    delivered = {track["external_id"] for track in resp.json()}
    assert delivered == {f"cat{rank}" for rank in range(5)}, delivered


def test_recently_delivered_artists_yield_to_the_rest_of_the_library(
    client, db, monkeypatch
):
    """Любимые артисты не занимают каждую подгрузку целиком.

    Разнос артистов между порциями менял только порядок, а отбор решал score:
    у одних и тех же имён он был выше всех, и следующая порция снова состояла
    из них. Недавно отданный артист теперь уступает остальной библиотеке.
    """
    user = create_user(db, username="artist-rotation-user")
    artists = [f"Rotation{i}" for i in range(8)]
    _imported_playlist(db, user, [(artist, "в коллекции") for artist in artists])

    async def _favorite(request, artist):
        index = artists.index(artist)
        return [
            _external(artist, f"трек {n}", f"rot{index}-{n}") for n in range(3)
        ]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    # Первые пять имён всегда «сильнее» трёх последних. Разрыв меньше штрафа
    # за повтор: у артистов с весом плейлиста он смягчён (_artist_repeat_penalty).
    monkeypatch.setattr(
        "app.routers.flow.score_track",
        lambda item, **kwargs: 3.0 - 0.05 * artists.index(item.artist),
    )
    headers = auth_headers(client, username="artist-rotation-user")

    first = client.get("/api/recommendations/flow?limit=5", headers=headers)
    assert first.status_code == 200, first.text
    first_artists = {track["artist"] for track in first.json()}
    assert first_artists and not first_artists & set(artists[5:]), first_artists

    exclude = ",".join(track["id"] for track in first.json())
    second = client.get(
        f"/api/recommendations/flow?limit=5&exclude={exclude}", headers=headers
    )
    assert second.status_code == 200, second.text
    second_artists = {track["artist"] for track in second.json()}
    assert second_artists & set(artists[5:]), second_artists


def test_rank_popularity_prefers_the_head_of_the_top():
    from app.recommendation_scoring import rank_popularity

    assert rank_popularity(0) == 1.0
    assert rank_popularity(0) > rank_popularity(4) > rank_popularity(20) > 0.0
    assert rank_popularity(None) == 0.0


def test_similar_artist_pool_leads_with_popular_tracks():
    """От похожего артиста в очередь идёт его популярный трек.

    И соседи обходятся по кругу: иначе «следующим» всегда оказывался бы весь
    каталог первого похожего имени.
    """
    from app.routers.flow import _neighbour_popular_mix

    pools = [
        [
            _popular("NeighbourA", 0, 10),
            _popular("NeighbourA", 1, 900),
            _popular("NeighbourA", 2, 50),
        ],
        [
            _popular("NeighbourB", 3, 5),
            _popular("NeighbourB", 4, 700),
        ],
    ]

    result = _neighbour_popular_mix(pools, "seedartist")
    assert [track.external_id for track in result] == [
        "cat1",  # самый популярный у A
        "cat4",  # самый популярный у B
        "cat2",
        "cat3",
        "cat0",
    ], [track.external_id for track in result]


def test_similar_pool_drops_the_seed_artist_own_tracks():
    """Свои треки сид-артиста в «похожее» не попадают даже после сортировки."""
    from app.routers.flow import _neighbour_popular_mix

    pools = [[_popular("SeedArtist", 0, 900), _popular("Neighbour", 1, 10)]]

    result = _neighbour_popular_mix(pools, "seedartist")
    assert [track.external_id for track in result] == ["cat1"]


def test_service_popularity_falls_back_to_provider_order():
    """Провайдер прислал не всё: без метрики порядок остаётся его."""
    from app.routers.flow import _by_service_popularity

    pool = [
        _popular("Artist", 0, 0),
        _popular("Artist", 1, 0),
        _popular("Artist", 2, 5),
    ]
    assert [t.external_id for t in _by_service_popularity(pool)] == [
        "cat2",
        "cat0",
        "cat1",
    ]


def _bulk_imported_playlist(db, user, tracks, name="Imported"):
    """Импортированный плейлист с явными added_at: (артист, название, added_at)."""
    playlist = Playlist(
        name=name,
        description="Импортировано из SoundCloud",
        origin="imported",
        is_public=False,
        owner_id=user.id,
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    rows = [
        Track(title=title, artist=artist, duration=100, source="local")
        for artist, title, _added_at in tracks
    ]
    db.add_all(rows)
    db.commit()
    db.execute(
        playlist_tracks.insert(),
        [
            {
                "playlist_id": playlist.id,
                "track_id": row.id,
                "position": position,
                "added_at": added_at,
            }
            for position, (row, (_artist, _title, added_at)) in enumerate(
                zip(rows, tracks)
            )
        ],
    )
    db.commit()
    return playlist


def test_imported_playlist_makes_an_artist_favorite_outside_the_taste_window(db):
    """Импорт определяет любимых артистов числом треков, а не попаданием в окно.

    Импорт приносит сотни треков разом, а вкусовые сигналы читаются окном
    _TASTE_QUERY_LIMIT по свежести. Счётчик треков артиста собирался из этого же
    окна — поэтому у большой импортированной коллекции порог
    _PLAYLIST_ARTIST_MIN_TRACKS не брал никто: в окно попадала произвольная её
    часть, и артист с пятью треками в плейлисте не встречался там ни разу.
    """
    from app.artist_utils import artist_key
    from app.routers.flow import _TASTE_QUERY_LIMIT

    user = create_user(db, username="imported-window-user")
    fresh = datetime.now(timezone.utc)
    old = fresh - timedelta(days=1)
    # Свежая часть импорта забивает окно целиком, каждый артист по одному треку.
    rows = [
        (f"FillerArtist{i}", f"филлер {i}", fresh) for i in range(_TASTE_QUERY_LIMIT)
    ]
    # Более старая часть в окно уже не попадает — но треков артиста в ней пять.
    rows += [("ImportedFav", f"импорт {i}", old) for i in range(5)]
    _bulk_imported_playlist(db, user, rows)

    profile = _taste_profile(db, user.id)
    key = artist_key("ImportedFav")
    assert key in profile["curated_artist_keys"], "импортированный артист не любимый"
    assert "ImportedFav" in profile["playlist_artists"], profile["playlist_artists"][:5]
    assert "ImportedFav" in profile["catalog_artists"], profile["catalog_artists"][:5]
    # Артисты с одним треком в импорте любимыми не становятся — порог тот же.
    assert artist_key("FillerArtist0") not in profile["curated_artist_keys"]


def _long_ago_liked(db, user, artist, titles):
    """Лайки давностью в три месяца: артист знакомый, но вес почти истлел.

    Именно такой артист самый частый в реальной библиотеке — лайкнут когда-то,
    его хиты давно в коллекции, а из потока он не должен исчезать.
    """
    playlist = Playlist(
        name="Понравившиеся", is_public=False, is_liked=True, owner_id=user.id
    )
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    added_at = datetime.now(timezone.utc) - timedelta(days=90)
    for position, title in enumerate(titles):
        track = Track(title=title, artist=artist, duration=100, source="local")
        db.add(track)
        db.commit()
        db.execute(
            playlist_tracks.insert().values(
                playlist_id=playlist.id,
                track_id=track.id,
                position=position,
                added_at=added_at,
            )
        )
    db.commit()
    return playlist


def test_favorite_artist_survives_a_collection_full_of_his_hits(client, db, monkeypatch):
    """Знакомый артист доходит до выдачи, когда его хиты уже в коллекции.

    Треки коллекции из волны исключаются, а «популярное» у знакомого артиста —
    ровно то, что пользователь когда-то лайкнул. Окно «что артист отдаёт
    ранкеру» поэтому нельзя обрезать ДО исключений: иначе от такого артиста не
    остаётся ничего, и лайкнутые имена пропадают из потока целиком.
    """
    user = create_user(db, username="hits-already-liked-user")
    hit_titles = [f"хит {i}" for i in range(10)]
    _long_ago_liked(db, user, "FavArtist", hit_titles)

    # Пул артиста: сверху его хиты (они же в коллекции), глубже — незнакомое.
    hits = [
        _popular("FavArtist", i, 1000 - i) for i in range(10)
    ]
    for track, title in zip(hits, hit_titles):
        track.title = title
    deep = [_popular("FavArtist", 100 + i, 10 - i) for i in range(10)]

    async def _favorite(request, artist):
        return hits + deep

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr("app.routers.flow.score_track", lambda item, **kwargs: 1.0)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="hits-already-liked-user"),
    )
    assert resp.status_code == 200, resp.text
    delivered = {track["external_id"] for track in resp.json()}
    assert delivered, "знакомый артист исчез из выдачи целиком"
    assert delivered <= {track.external_id for track in deep}, delivered


def test_favorite_collection_offers_own_songs_hits_first_with_cooldowns(db):
    """Песни доказанного любимого из своей коллекции: хиты чаще; дизлайкнутое
    (любой копией) и стоящее в очереди — нет. Прослушивание и скип вне волны
    песню не остужают — повторы держит кулдаун показанного."""
    from app.routers.flow import (
        _FAVORITE_COLLECTION_PER_ARTIST,
        _favorite_collection_candidates,
        _norm_text,
    )

    user = create_user(db, username="favorite-collection-user")
    hits = [f"hit {i}" for i in range(10)]
    _imported_playlist(
        db, user,
        [("FavArtist", title) for title in (*hits, "hated", "played", "skipped", "queued")]
        + [("Other", "other song")],
    )
    # Вторая копия песни в другом плейлисте: дизлайк первой — на всю песню.
    _imported_playlist(db, user, [("FavArtist", "hated")], name="Second")
    tracks = {}
    for track in db.query(Track).filter(Track.artist == "FavArtist").order_by(Track.id):
        tracks.setdefault(track.title, track)
    now = datetime.now(timezone.utc)
    db.execute(user_track_skips.insert(), [
        {"user_id": user.id, "track_id": tracks["hated"].id, "skip_count": 1,
         "disliked": True, "last_skipped": now - timedelta(days=30)},
        {"user_id": user.id, "track_id": tracks["skipped"].id, "skip_count": 1,
         "disliked": False, "last_skipped": now},
    ])
    db.execute(user_track_plays.insert(), [
        {"user_id": user.id, "track_id": tracks["played"].id, "play_count": 1,
         "last_played": now - timedelta(days=_LIKED_REPLAY_COOLDOWN_DAYS - 1)},
    ])
    db.commit()

    profile = _taste_profile(db, user.id)
    assert "favartist" not in profile["banned_artists"]
    favorite = {"FavArtist": [_norm_text(title) for title in hits]}
    queued = {tracks["queued"].id}
    picked = _favorite_collection_candidates(db, profile, favorite, "ctx", queued)
    assert len(picked) == _FAVORITE_COLLECTION_PER_ARTIST
    assert not {track.title for track in picked} & {"hated", "queued"}, [t.title for t in picked]
    f = flow_router
    f_limit = f._FAVORITE_COLLECTION_PER_ARTIST
    f._FAVORITE_COLLECTION_PER_ARTIST = 100
    try:
        everything = {t.title for t in _favorite_collection_candidates(db, profile, favorite, "ctx", queued)}
    finally:
        f._FAVORITE_COLLECTION_PER_ARTIST = f_limit
    assert everything == {*hits, "played", "skipped"}, everything

    first = Counter(
        _favorite_collection_candidates(db, profile, favorite, f"ctx{i}", queued)[0].title
        for i in range(200)
    )
    top = sum(first[title] for title in hits[:3])
    deep = sum(first[title] for title in hits[-3:])
    assert top > 2 * deep, first


def test_fully_collected_favorite_reaches_the_flow_with_own_songs(client, db, monkeypatch):
    """Каталог любимого на площадке целиком в коллекции (прод, 2026-10-14:
    Limp Bizkit, 40 из 40) — раньше его выбор был пустым, теперь он приходит
    своими песнями строками коллекции, а не копиями провайдера."""
    user = create_user(db, username="fully-collected-user")
    titles = [f"хит {i}" for i in range(10)]
    _imported_playlist(db, user, [("FavArtist", title) for title in titles])
    catalog = [_popular("FavArtist", i, 1000 - i) for i in range(10)]
    for track, title in zip(catalog, titles):
        track.title = title

    async def _favorite(request, artist):
        return catalog

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr("app.routers.flow.score_track", lambda item, **kwargs: 1.0)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="fully-collected-user"),
    )
    assert resp.status_code == 200, resp.text
    own = {track.id for track in db.query(Track).filter(Track.artist == "FavArtist")}
    delivered = resp.json()
    assert any(track["id"] in own for track in delivered), delivered
    assert not any(track["id"] in {t.id for t in catalog} for track in delivered), delivered


def test_favorite_collection_songs_cool_down_after_a_show(client, db, monkeypatch):
    """Показанная в волне песня из коллекции не возвращается _SHOWN_COOLDOWN_DAYS."""
    user = create_user(db, username="collected-shown-user")
    titles = [f"хит {i}" for i in range(10)]
    _imported_playlist(db, user, [("FavArtist", title) for title in titles])
    # Непрослушанные треки артиста в общем каталоге набирают порцию, иначе
    # недобор добрал бы её вторым проходом, где кулдаун показанного не действует.
    db.add_all([
        Track(title=f"новый {i}", artist="FavArtist", duration=100, source="local",
              file_path=f"minio://music/fresh-{i}.mp3")
        for i in range(10)
    ])
    now = datetime.now(timezone.utc)
    shown = [track for track in db.query(Track).filter(Track.artist == "FavArtist")
             if track.title in titles[:9]]
    for track in shown:
        db.execute(recommendation_impressions.insert().values(
            user_id=user.id, track_id=track.id, source="local", artist="FavArtist",
            title=track.title, surface="flow", position=0, request_id="shown",
            visible=True, shown_at=now - timedelta(days=1),
        ))
    db.commit()

    async def _favorite(request, artist):
        return []

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="collected-shown-user"),
    )
    assert resp.status_code == 200, resp.text
    delivered = {track["title"] for track in resp.json()}
    assert len(delivered) == 5, delivered
    assert not delivered & set(titles[:9]), delivered


def test_favorite_collection_songs_share_the_liked_quota(client, db, monkeypatch):
    """Песни любимого артиста из своей коллекции — под квотой лайков.

    Прод, 2026-10-18: они приходили как origin favorite мимо потолка лайков, и
    у владельца при ползунке 0.85 53% видимой волны было из его коллекции.
    """
    from app.routers.flow import _liked_cap

    user = create_user(db, username="collected-quota-user")
    titles = [f"хит {i}" for i in range(10)]
    _imported_playlist(db, user, [("FavArtist", title) for title in titles])
    db.add_all([
        Track(title=f"новый {i}", artist="FavArtist", duration=100, source="local",
              file_path=f"minio://music/quota-fresh-{i}.mp3")
        for i in range(10)
    ])
    user.discovery_ratio = 0.0
    db.commit()

    async def _favorite(request, artist):
        return []

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    # Коллекция выше любого добора — без квоты взяла бы всю порцию.
    monkeypatch.setattr(
        "app.routers.flow.score_track",
        lambda item, **kwargs: 10.0 if getattr(item, "title", "").startswith("хит") else 0.0,
    )
    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="collected-quota-user"),
    )
    assert resp.status_code == 200, resp.text
    delivered = [track["title"] for track in resp.json()]
    assert len(delivered) == 5, delivered
    collected = [title for title in delivered if title in titles]
    assert len(collected) <= _liked_cap(5, 0.0), delivered


def _dislike_event(db, user, external_id, *, event_type="dislike", surface="flow",
                   artist="SeedArtist", title=None, minutes_ago=0):
    """Событие дизлайка/снятия из плеера — путь ДО материализации трека."""
    db.execute(
        recommendation_events.insert().values(
            user_id=user.id,
            source="ytmusic",
            external_id=external_id,
            artist=artist,
            title=title if title is not None else f"трек {external_id}",
            event_type=event_type,
            surface=surface,
            request_id=f"req-{external_id}-{event_type}",
            occurred_at=datetime.now(timezone.utc) - timedelta(minutes=minutes_ago),
        )
    )
    db.commit()


def test_dislike_is_not_squeezed_out_of_the_taste_window(db):
    """Дизлайк исключает трек и после сотен свежих скипов.

    Скипы пишутся автоматически (фронт шлёт их при <25% прослушивания) и
    набегают сотнями, а вкусовые сигналы читаются окном _TASTE_QUERY_LIMIT.
    Дизлайк сидел в том же окне — и через _TASTE_QUERY_LIMIT скипов трек,
    которому пользователь сказал «больше не показывать», возвращался в волну.
    """
    from app.routers.flow import _TASTE_QUERY_LIMIT

    user = create_user(db, username="dislike-window-user")
    hated = Track(
        title="ненавистный", artist="HatedArtist", duration=100, source="local"
    )
    db.add(hated)
    db.commit()
    db.refresh(hated)
    db.execute(
        user_track_skips.insert().values(
            user_id=user.id,
            track_id=hated.id,
            skip_count=1,
            disliked=True,
            last_skipped=datetime.now(timezone.utc) - timedelta(days=30),
        )
    )

    # Окно вкусовых сигналов забиваем доверху более свежими скипами.
    filler = [
        Track(title=f"скип {i}", artist=f"SkipArtist{i}", duration=100, source="local")
        for i in range(_TASTE_QUERY_LIMIT)
    ]
    db.add_all(filler)
    db.commit()
    db.execute(
        user_track_skips.insert(),
        [
            {
                "user_id": user.id,
                "track_id": track.id,
                "skip_count": 1,
                "disliked": False,
                "last_skipped": datetime.now(timezone.utc),
            }
            for track in filler
        ],
    )
    db.commit()

    profile = _taste_profile(db, user.id)
    assert hated.id in profile["recent_ids"], "дизлайкнутый трек обязан быть исключён"


def test_skip_is_not_squeezed_out_of_the_taste_window(db):
    """Скипнутый трек не возвращается в волну через сутки.

    Активный слушатель набирает _TASTE_QUERY_LIMIT скипов за день, и скип,
    вытесненный из окна свежими, снова пускал трек в волну. Исключение трека
    держится _SKIP_EXCLUDE_DAYS, а не _TASTE_QUERY_LIMIT строк.
    """
    from app.routers.flow import _SKIP_EXCLUDE_DAYS, _TASTE_QUERY_LIMIT

    user = create_user(db, username="skip-window-user")
    skipped = Track(
        title="скипнутый", artist="SkippedArtist", duration=100, source="ytmusic",
        external_id="skipvid0001",
    )
    expired = Track(
        title="давний скип", artist="ExpiredArtist", duration=100, source="local"
    )
    db.add_all([skipped, expired])
    db.commit()
    db.execute(
        user_track_skips.insert(),
        [
            {
                "user_id": user.id,
                "track_id": skipped.id,
                "skip_count": 1,
                "disliked": False,
                "last_skipped": datetime.now(timezone.utc) - timedelta(days=2),
            },
            {
                "user_id": user.id,
                "track_id": expired.id,
                "skip_count": 1,
                "disliked": False,
                "last_skipped": datetime.now(timezone.utc)
                - timedelta(days=_SKIP_EXCLUDE_DAYS + 1),
            },
        ],
    )

    filler = [
        Track(title=f"скип {i}", artist=f"SkipArtist{i}", duration=100, source="local")
        for i in range(_TASTE_QUERY_LIMIT)
    ]
    db.add_all(filler)
    db.commit()
    db.execute(
        user_track_skips.insert(),
        [
            {
                "user_id": user.id,
                "track_id": track.id,
                "skip_count": 1,
                "disliked": False,
                "last_skipped": datetime.now(timezone.utc),
            }
            for track in filler
        ],
    )
    db.commit()

    profile = _taste_profile(db, user.id)
    assert skipped.id in profile["skipped_ids"]
    assert skipped.id in profile["recent_ids"]
    assert "skipvid0001" in profile["recent_video_ids"]
    assert any("скипнутый" in key[1] for key in profile["recent_keys"])
    assert expired.id not in profile["skipped_ids"], "старый скип должен отпускать трек"



def test_shown_tracks_cool_down_regardless_of_outcome(db):
    """Показанное в волне за _SHOWN_COOLDOWN_DAYS не возвращается, даже если
    его дослушали до середины или не тронули (прод, 2026-10-14: 28% повторов)."""
    from app.models import recommendation_impressions
    from app.routers.flow import _SHOWN_COOLDOWN_DAYS

    user = create_user(db, username="shown-cooldown-user")
    now = datetime.now(timezone.utc)
    rows = [
        # (external_id, artist, title, visible, давность в днях)
        ("shownvid001", "Shown Artist", "Shown Song", True, 1),
        ("hiddenvid01", "Hidden Artist", "Hidden Song", False, 1),
        ("oldvid00001", "Old Artist", "Old Song", True, _SHOWN_COOLDOWN_DAYS + 1),
    ]
    for external_id, artist, title, visible, days in rows:
        db.execute(recommendation_impressions.insert().values(
            user_id=user.id, source="ytmusic", external_id=external_id, artist=artist,
            title=title, surface="flow", position=0, request_id="r1", visible=visible,
            shown_at=now - timedelta(days=days),
        ))
    db.commit()

    profile = _taste_profile(db, user.id)
    assert "ytmusic:shownvid001" in profile["shown_external_ids"]
    assert any("shown song" in key[1] for key in profile["shown_keys"])
    assert "ytmusic:hiddenvid01" not in profile["shown_external_ids"], "невидимое не показывали"
    assert "ytmusic:oldvid00001" not in profile["shown_external_ids"], "кулдаун истёк"


@pytest.mark.parametrize(
    "case,allowed", [
        ("provider_dislike", False), ("provider_alias", False),
        ("dislike_holdout", False), ("client_queue", False),
        ("missing_file", False), ("undislike", True), ("completed", True),
    ],
)
def test_rescue_backup_respects_track_exclusions(client, db, monkeypatch, case, allowed):
    from app.models import user_play_events
    from app import flow_session

    monkeypatch.setattr(flow_router, "_FLOW_PRECOMPUTE", False)
    monkeypatch.setattr(flow_session, "pick_rescue", lambda rng=None: case != "dislike_holdout")
    user = create_user(db, username="rescue-track-check")
    _liked(db, user, artist="SeedArtist")
    user.discovery_ratio = 0.1
    song = Track(
        artist="SeedArtist", title="Past listen", duration=175,
        source="local" if case == "missing_file" else "ytmusic",
        external_id=None if case == "missing_file" else "candidate01",
    )
    db.add(song)
    db.commit()
    db.execute(user_play_events.insert().values(
        user_id=user.id, track_id=song.id, completion=0.97,
        played_at=datetime.now(timezone.utc) - timedelta(days=10),
    ))
    db.commit()
    if case in {"provider_dislike", "provider_alias", "dislike_holdout", "undislike"}:
        ext = "duplicate02" if case == "provider_alias" else "candidate01"
        _dislike_event(db, user, ext, artist=song.artist, title=song.title, minutes_ago=20)
        if case == "undislike":
            _dislike_event(
                db, user, ext, artist=song.artist, title=song.title,
                event_type="undislike", minutes_ago=10,
            )

    params = {"rescue": 1, "limit": 6}
    if case == "client_queue":
        params["exclude"] = "ytmusic:candidate01"
    reply = client.get(
        "/api/recommendations/flow", params=params,
        headers=auth_headers(client, username="rescue-track-check"),
    )
    assert reply.status_code == 200
    assert any(item["title"] == "Past listen" for item in reply.json()) == allowed


def test_external_dislike_keeps_the_track_out_of_the_flow(client, db, monkeypatch):
    """Дизлайк внешнего трека действует и без материализации.

    Фронт отправляет событие ДО импорта трека в каталог, и импорт может не
    успеть или упасть — тогда строки в user_track_skips нет вовсе. Поверхность
    события не важна: «не показывать» относится к треку, а не к экрану.
    """
    user = create_user(db, username="external-dislike-user")
    _liked(db, user, artist="SeedArtist")
    catalog = [_popular("SeedArtist", 0, 900), _popular("SeedArtist", 1, 800)]
    _dislike_event(db, user, "cat0", surface="recommendations")

    async def _favorite(request, artist):
        return catalog

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr("app.routers.flow.score_track", lambda item, **kwargs: 1.0)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="external-dislike-user"),
    )
    assert resp.status_code == 200, resp.text
    delivered = {track["external_id"] for track in resp.json()}
    assert "cat0" not in delivered, delivered
    assert "cat1" in delivered, delivered


def test_undislike_lets_the_track_back_into_the_flow(client, db, monkeypatch):
    """Снятый дизлайк не банит трек навсегда.

    В user_track_skips снятие удаляет строку целиком, а журнал событий помнит
    оба нажатия — поэтому решает более позднее.
    """
    user = create_user(db, username="undislike-user")
    _liked(db, user, artist="SeedArtist")
    catalog = [_popular("SeedArtist", 0, 900)]
    _dislike_event(db, user, "cat0", minutes_ago=10)
    _dislike_event(db, user, "cat0", event_type="undislike", minutes_ago=1)

    async def _favorite(request, artist):
        return catalog

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr("app.routers.flow.score_track", lambda item, **kwargs: 1.0)

    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="undislike-user"),
    )
    assert resp.status_code == 200, resp.text
    delivered = {track["external_id"] for track in resp.json()}
    assert "cat0" in delivered, delivered



def test_flow_discovery_slider_is_not_shrunk_by_acceptance(
    client, db, monkeypatch
):
    """Ползунок отдаётся как есть, даже если новых юзер принимает плохо.

    Прод, 2026-10-18: фактор приёма 0.55 превращал ползунок владельца 0.85 в
    0.56, и ползунок почти не менял волну. Ползунок 1.0 — вся порция новым
    артистам (с фактором 0.2 было 5 из 15).
    """
    from sqlalchemy import select
    from app.models import recommendation_impressions

    user = _rich_familiar_profile(db, "adaptive-discovery-user")
    user.discovery_ratio = 1.0
    db.commit()

    async def _similar(artist):
        return [
            _external(
                f"NeighbourArtist-{artist}-{index}",
                f"новый трек {artist}-{index}",
                f"adaptive-new-{artist}-{index}",
            )
            for index in range(10)
        ]

    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)

    def _score(item, **_kwargs):
        artist = getattr(item, "artist", "")
        return 100.0 if artist.startswith(("OwnArtist", "GoodArtist")) else 0.0

    monkeypatch.setattr("app.routers.flow.score_track", _score)

    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="adaptive-discovery-user"),
    )
    assert response.status_code == 200, response.text
    tracks = response.json()
    familiar = {f"ownartist{i}" for i in range(10)} | {"goodartist"}
    novel = [track for track in tracks if track["artist"].lower() not in familiar]
    assert len(tracks) == 15
    assert len(novel) == 15, [track["artist"] for track in tracks]

    rows = db.execute(
        select(recommendation_impressions.c.artist, recommendation_impressions.c.features)
        .where(recommendation_impressions.c.user_id == user.id)
    ).all()
    assert len(rows) == 15
    for artist, features in rows:
        assert features["discovery_requested"] == 1.0
        assert features["discovery_effective"] == 1.0
        assert features["novel"] == (artist.lower() not in familiar)
        assert "affinity" in features["components"]
        if features["novel"]:
            assert features["origin"] == "artist_graph"


def test_first_portion_opens_with_instant_track(monkeypatch):
    """Клик по «потоку» открывается треком со своей копией, а не холодным."""
    from app.routers import flow, ytdlp

    archived = {"warm"}

    async def fake_local_copy(video_id):
        return video_id in archived

    monkeypatch.setattr(ytdlp, "_has_local_copy", fake_local_copy)
    mix = [
        {"source": "ytmusic", "external_id": "cold1"},
        {"source": "soundcloud", "external_id": "sc1"},
        {"source": "ytmusic", "external_id": "warm"},
        {"source": "ytmusic", "external_id": "cold2"},
    ]
    result = asyncio.run(flow._front_instant_start(mix))
    assert [item["external_id"] for item in result] == ["warm", "cold1", "sc1", "cold2"]

    # Ничего тёплого — порядок ранжирования не трогаем.
    archived.clear()
    assert asyncio.run(flow._front_instant_start(mix)) == mix

    # Локальный трек уже первым — перестановки нет.
    local_first = [{"source": "local", "id": 1}, *mix]
    assert asyncio.run(flow._front_instant_start(local_first)) == local_first


def test_favorite_artist_rotation_reaches_collection_tail():
    """Ротация каталогов проходит всю коллекцию, а не её голову.

    Боевой симптом (2026-10-01): у владельца 257 артистов, но пул любимых брал
    только первые ~25 имён списка — выбор решала позиция в коллекции, и
    Sabaton (3-й по весу, 59-й в списке) не приходил ни разу.
    """
    catalog = [f"Artist{i}" for i in range(50)]
    # Самые тяжёлые — в хвосте списка, как Sabaton у владельца.
    weights = {"artist45": 60.0, "artist48": 40.0}
    last_picked: dict = {}
    seen: Counter = Counter()
    now = 1_000_000.0
    for step in range(20):
        picked = _pick_favorite_artists(
            catalog,
            weights,
            last_picked,
            Counter(),
            now_ts=now,
            context=f"ctx-{step}",
            limit=5,
        )
        assert len(picked) == 5 and len(set(picked)) == 5
        seen.update(picked)
        last_picked.update({a.lower(): now for a in picked})
        now += 10 * 60

    # Тяжёлые из хвоста приходят, и чаще среднего имени.
    assert seen["Artist45"] >= 3 and seen["Artist48"] >= 3, seen
    assert seen["Artist45"] > sum(seen.values()) / len(catalog)
    # Остывание не даёт одному имени занять каждую подгрузку.
    assert seen["Artist45"] < 20, seen
    # До хвоста доходят и лёгкие имена: 100 выборов покрывают большую часть.
    assert len(seen) >= 35, len(seen)
    light_tail = [a for a in seen if a not in ("Artist45", "Artist48")]
    assert any(int(a.removeprefix("Artist")) >= 30 for a in light_tail), seen


def test_favorite_artist_rotation_dedupes_spellings():
    """Одно имя в разных регистрах не съедает два сетевых запроса."""
    picked = _pick_favorite_artists(
        ["Серега Пират", "СЕРЕГА ПИРАТ", "Дора"],
        {},
        {},
        Counter(),
        now_ts=0.0,
        context="ctx",
        limit=5,
    )
    assert sorted(picked) == ["Дора", "Серега Пират"]


def test_mix_fresh_seeds_takes_share_from_fresh_then_rotates_collection():
    from app.routers.flow import _FRESH_SEED_SHARE, _mix_fresh_seeds

    fresh = ["f1", "f2", "f3"]
    rest = ["c1", "c2", "f1", "c3"]
    picked = _mix_fresh_seeds(fresh, rest, 4, "ctx", "salt")
    assert len(picked) == 4 and len(set(picked)) == 4
    assert all(value in fresh for value in picked[:_FRESH_SEED_SHARE])
    assert _mix_fresh_seeds([], rest, 2, "ctx", "salt") == _mix_fresh_seeds([], rest, 2, "ctx", "salt")
    assert len(_mix_fresh_seeds([], rest, 2, "ctx", "salt")) == 2
    assert _mix_fresh_seeds(fresh, [], 1, "ctx", "salt")[0] in fresh


def test_fresh_seeds_are_recent_completions_of_known_artists(db):
    from datetime import datetime, timedelta, timezone

    from app.models import user_play_events

    user = create_user(db, username="fresh-seed-user")
    _liked(db, user, artist="GoodArtist", title="old-like")
    now = datetime.now(timezone.utc)
    rows = []
    for title, artist, completion, age in (
        ("fresh-hit", "GoodArtist", 0.95, 1),
        ("half", "GoodArtist", 0.5, 1),
        ("stranger", "Stranger", 0.95, 1),
        ("old-hit", "GoodArtist", 0.95, 40),
    ):
        track = Track(title=title, artist=artist, duration=100, source="ytmusic",
                      external_id=f"vid-{title}")
        db.add(track)
        db.commit()
        rows.append({"user_id": user.id, "track_id": track.id,
                     "played_at": now - timedelta(days=age), "completion": completion})
    db.execute(user_play_events.insert(), rows)
    db.commit()

    profile = _taste_profile(db, user.id)

    assert ("GoodArtist", "fresh-hit") in profile["fresh_seed_tracks"]
    assert ("GoodArtist", "old-like") in profile["fresh_seed_tracks"]
    assert not {("GoodArtist", "half"), ("Stranger", "stranger"), ("GoodArtist", "old-hit")} & set(
        profile["fresh_seed_tracks"]
    )
    assert profile["fresh_seeds"] == ["vid-fresh-hit"]


def _collection(db, user, artist, titles):
    playlist = Playlist(name=f"pl-{artist}", is_public=False, is_liked=False, owner_id=user.id)
    db.add(playlist)
    db.commit()
    for position, title in enumerate(titles):
        track = Track(title=title, artist=artist, duration=100, source="local")
        db.add(track)
        db.commit()
        db.execute(playlist_tracks.insert().values(
            playlist_id=playlist.id, track_id=track.id, position=position
        ))
    db.commit()


def test_deep_catalog_artists_need_five_distinct_songs(db):
    user = create_user(db, username="deep-catalog-user")
    _collection(db, user, "FavArtist", [f"song {i}" for i in range(5)])
    _collection(db, user, "Casual", [f"song {i}" for i in range(4)])
    # Та же песня во втором плейлисте — это не пятая песня.
    _collection(db, user, "Casual", ["song 0"])

    profile = _taste_profile(db, user.id)

    assert "favartist" in profile["deep_catalog_artist_keys"]
    assert "casual" not in profile["deep_catalog_artist_keys"]


def test_preferred_artist_is_favorite_without_five_songs(db):
    """Явный выбор в настройках — любимый сразу: иначе мейнстрим-фильтр
    отсекал все треки андерграунд-артиста, выбранного вручную."""
    user = create_user(db, username="preferred-deep-user")
    user.preferred_artists = ["Underground"]
    db.commit()
    _collection(db, user, "Underground", ["only song"])

    profile = _taste_profile(db, user.id)

    assert "underground" in profile["deep_catalog_artist_keys"]


@pytest.mark.parametrize("disliked", [False, True])
def test_skips_do_not_ban_favorite_artist_but_dislike_does(db, disliked):
    """Прод, 2026-10-10: два быстрых скипа перевесили 9 треков импорта, и
    любимый артист пропал из волны. Банит любимого только явный дизлайк."""
    user = create_user(db, username=f"favorite-skips-{disliked}")
    _collection(db, user, "FavArtist", [f"song {i}" for i in range(5)])
    old = datetime.now(timezone.utc) - timedelta(days=60)
    db.execute(playlist_tracks.update().values(added_at=old))
    skipped = [Track(title=f"skipped {i}", artist="FavArtist", duration=100, source="local")
               for i in range(3)]
    db.add_all(skipped)
    db.commit()
    db.execute(user_track_skips.insert(), [
        {"user_id": user.id, "track_id": track.id, "skip_count": 2,
         "disliked": disliked and index == 0, "last_skipped": datetime.now(timezone.utc)}
        for index, track in enumerate(skipped)
    ])
    db.commit()

    profile = _taste_profile(db, user.id)

    assert ("favartist" in profile["banned_artists"]) is disliked
    assert ("favartist" in profile["artist_weight"]) is not disliked
    assert {track.id for track in skipped} <= profile["skipped_ids"]


def _flow_events(db, user, artist, outcomes, source="ytmusic"):
    """События волны по песням артиста: "s" — скип, "c" — дослушал."""
    now = datetime.now(timezone.utc)
    db.execute(recommendation_events.insert(), [
        {"user_id": user.id, "source": source, "external_id": f"{artist}-{i}",
         "title": f"{artist} song {i}", "artist": artist, "surface": "flow",
         "event_type": "skip" if code == "s" else "listen",
         "value": None if code == "s" else 0.9,
         "occurred_at": now - timedelta(minutes=len(outcomes) - i)}
        for i, code in enumerate(outcomes)
    ])
    db.commit()


@pytest.mark.parametrize(
    "rows, rejected",
    [
        # Один понравился, остальные три скипнуты — отвергнут.
        ([("listen", 0.9, "A", "hit", ""), *[("skip", None, "A", f"s{i}", "") for i in range(3)]],
         {"a"}),
        # Два скипа — ещё не повод.
        ([("skip", None, "A", f"s{i}", "") for i in range(2)], set()),
        # Повторные скипы одной песни — один голос.
        ([("skip", None, "A", "same", "") for _ in range(5)], set()),
        # Скипнул, а потом дослушал — песня хорошая.
        ([*[("skip", None, "A", f"s{i}", "") for i in range(3)],
          ("listen", 0.9, "A", "s0", "")], set()),
        # Коллаб не считается ни за кого.
        ([("skip", None, "A, B", f"s{i}", "") for i in range(4)], set()),
    ],
)
def test_flow_rejected_artist_keys(rows, rejected):
    assert flow_router.flow_rejected_artist_keys(rows) == rejected


def test_flow_rejected_artist_keys_counts_collection_as_good():
    rows = [("skip", None, "A", f"s{i}", "") for i in range(4)]

    assert flow_router.flow_rejected_artist_keys(rows, {"a": 1}) == {"a"}
    assert flow_router.flow_rejected_artist_keys(rows, {"a": 2}) == set()


def test_severely_rejected_artist_keys():
    rows_5 = [("skip", None, "BadArt", f"s{i}", "") for i in range(5)]
    assert flow_router.severely_rejected_artist_keys(rows_5) == {"badart"}
    assert flow_router.severely_rejected_artist_keys(rows_5, {"badart": 1}) == set()
    rows_4 = [("skip", None, "BadArt", f"s{i}", "") for i in range(4)]
    assert flow_router.severely_rejected_artist_keys(rows_4) == set()


def test_artist_rejected_in_flow_loses_catalog_but_keeps_liked(db):
    """Один лайкнутый трек артиста, остальные его песни юзер скипает сразу.
    Штраф веса видит только последние 300 скипов и не видит внешних — артист
    возвращался в волну с каталогом."""
    user = create_user(db, username="rejected-artist-user")
    _playlist, liked = _liked(db, user, artist="OneHit", title="the hit")
    liked.source, liked.external_id = "ytmusic", "vid-onehit"
    db.commit()
    _flow_events(db, user, "OneHit", "sss")

    profile = _taste_profile(db, user.id)

    assert "onehit" in profile["banned_artists"]
    assert "onehit" not in profile["hard_banned_artists"]
    assert "onehit" in profile["flow_rejected_artists"]
    assert "OneHit" not in profile["catalog_artists"]
    assert "OneHit" not in profile["artists"]
    assert liked.id in {t.id for t in _liked_candidates(db, profile, 5)}


def test_favorite_artist_is_not_rejected_by_flow_skips(db):
    user = create_user(db, username="rejected-favorite-user")
    _collection(db, user, "FavArtist", [f"song {i}" for i in range(5)])
    _flow_events(db, user, "FavArtist", "s" * 20)

    profile = _taste_profile(db, user.id)

    assert "favartist" not in profile["banned_artists"]


def test_favorite_pool_does_not_complete_collection_name(monkeypatch):
    """Ник «who» из коллекции не открывает каталог The Who — и в том числе
    из кэша, собранного прежней, мягкой сверкой."""
    cached = [
        _external("The Who", "Behind Blue Eyes", "vid-who").model_dump(),
        _external("who", "ебаный псих", "vid-own").model_dump(),
        _external("Xavier Wulf, who", "feat", "vid-feat").model_dump(),
    ]

    async def _cached(key):
        return cached

    # Модульный импорт — настоящая функция: _no_network подменяет её в модуле.
    monkeypatch.setattr("app.routers.flow.get_cache_async", _cached)
    pool = asyncio.run(_favorite_artist_pool(None, "who"))

    assert [t.external_id for t in pool] == ["vid-own", "vid-feat"]


@pytest.mark.parametrize("artist", ["Niche Artist", "Niche Artist, Guest"])
def test_soundcloud_catalog_source_uses_real_artist_from_collection(db, artist):
    user = create_user(db, username="soundcloud-catalog-profile")
    _playlist, liked = _liked(
        db, user, artist="Reupload Channel", title=f"{artist} - Song"
    )
    liked.source = "soundcloud"
    liked.external_id = "sc-liked"
    db.commit()

    profile = _taste_profile(db, user.id)

    assert profile["soundcloud_artist_keys"] == {"niche artist"}
    assert "Niche Artist" in profile["catalog_artists"]


@pytest.mark.parametrize("cached", [False, True])
def test_favorite_soundcloud_pool_keeps_niche_tracks_and_exact_artist(monkeypatch, cached):
    from app.routers import soundcloud, ytdlp

    def sc(artist, title, external_id, plays):
        return ExternalTrackResponse(
            id=f"soundcloud:{external_id}", source="soundcloud",
            external_id=external_id, artist=artist, title=title, duration=180,
            stream_url=f"https://soundcloud.test/{external_id}", play_count=plays,
        )

    tracks = [
        sc("Niche", "Rare original", "own", 25),
        sc("Niche, Guest", "Collaboration", "feat", 250),
        sc("The Niche", "Unrelated hit", "foreign", 1_000_000),
    ]
    cache = {
        "flow:favorite:niche": [_external("Niche", "YT hit", "yt-hit").model_dump()],
    }
    if cached:
        cache["flow:favorite:sc:niche"] = [t.model_dump() for t in tracks]
    searches = []

    async def get(key):
        return cache.get(key)

    async def put(key, value, expire):
        cache[key] = value

    async def search(request, artist, limit):
        searches.append(artist)
        assert limit == flow_router._FAVORITE_CATALOG_LIMIT
        return tracks

    async def no_youtube(*args, **kwargs):
        pytest.fail("SoundCloud collection artist must use SoundCloud's catalog")

    monkeypatch.setattr(flow_router, "get_cache_async", get)
    monkeypatch.setattr(flow_router, "set_cache_async", put)
    monkeypatch.setattr(soundcloud, "search_soundcloud", search)
    monkeypatch.setattr(ytdlp, "ytmusic_artist_catalog", no_youtube)
    monkeypatch.setattr(ytdlp, "search_ytmusic", no_youtube)

    for _ in range(2):
        pool = asyncio.run(_favorite_artist_pool(None, "Niche", source="soundcloud"))
        assert [t.external_id for t in pool] == ["own", "feat"]
    assert searches == ([] if cached else ["Niche"])


def test_flow_retrieves_two_soundcloud_favorites_with_full_youtube_pool(client, db, monkeypatch):
    from app import mainstream
    from app.routers import soundcloud, ytdlp

    user = create_user(db, username="soundcloud-favorites-flow")
    user.preferred_artists = ["Niche A", "Niche B", "YouTube Artist"]
    playlist, seed = _liked(db, user, artist="YouTube Artist")
    seed.source, seed.external_id = "ytmusic", "yt-seed"
    for position, artist in enumerate(("Niche A", "Niche B"), start=1):
        track = Track(
            title="Collection song", artist=artist, duration=180,
            source="soundcloud", external_id=f"sc-liked-{position}",
            stream_url=f"https://soundcloud.test/liked-{position}",
        )
        db.add(track)
        db.flush()
        db.execute(playlist_tracks.insert().values(
            playlist_id=playlist.id, track_id=track.id, position=position,
        ))
    db.commit()
    searched = []

    async def catalog(request, artist, **kwargs):
        assert artist == "YouTube Artist"
        return [_external(artist, f"YT song {i}", f"yt-{i}") for i in range(40)]

    async def search(request, artist, limit):
        searched.append(artist)
        return [ExternalTrackResponse(
            id=f"soundcloud:{artist}-{i}", source="soundcloud",
            external_id=f"{artist}-{i}", artist=artist, title=f"SC song {i}",
            duration=180, stream_url=f"https://soundcloud.test/{artist}/{i}",
            play_count=25 + i,
        ) for i in range(limit)]

    async def radio(seed_video_id):
        return [_external(f"Radio {i}", f"Radio song {i}", f"radio-{i}") for i in range(40)]

    async def hits(artists, timeout, **kwargs):
        assert not {"niche a", "niche b"} & set(artists)
        return {artist: {"listeners": 1_000_000, "top": [f"Radio song {i}" for i in range(40)]}
                for artist in artists}

    async def empty(*args, **kwargs):
        return []

    async def no_reserve(*args, **kwargs):
        pytest.fail("the primary YouTube pool is full; reserve search should be skipped")

    monkeypatch.setattr(flow_router, "_favorite_artist_pool", _favorite_artist_pool)
    monkeypatch.setattr(ytdlp, "ytmusic_artist_catalog", catalog)
    monkeypatch.setattr(soundcloud, "search_soundcloud", search)
    monkeypatch.setattr(flow_router, "_radio_pool", radio)
    monkeypatch.setattr(flow_router, "_soundcloud_pool", no_reserve)
    monkeypatch.setattr(flow_router, "_similar_hits_pool", empty)
    monkeypatch.setattr(mainstream, "available", lambda: True)
    monkeypatch.setattr(mainstream, "artist_hits", hits)

    response = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username=user.username),
    )

    assert response.status_code == 200, response.text
    assert sorted(searched) == ["Niche A", "Niche B"]
    tracks = response.json()
    assert len(tracks) == 15
    new_sc_tracks = [t for t in tracks if t["source"] == "soundcloud"
                     and not t["external_id"].startswith("sc-liked-")]
    assert {t["artist"] for t in new_sc_tracks} == {"Niche A", "Niche B"}, tracks
    rows = db.execute(recommendation_impressions.select().where(
        recommendation_impressions.c.request_id == tracks[0]["recommendation_id"],
        recommendation_impressions.c.source == "soundcloud",
    )).mappings().all()
    assert any(row["features"]["origin"] == "favorite" for row in rows)

    following = client.get(
        f"/api/recommendations/flow?limit=15&exclude={_queue_ids(tracks)}",
        headers=auth_headers(client, username=user.username),
    )
    assert following.status_code == 200, following.text
    next_sc_tracks = [t for t in following.json() if t["source"] == "soundcloud"
                      and not t["external_id"].startswith("sc-liked-")]
    assert {t["artist"] for t in next_sc_tracks} == {"Niche A", "Niche B"}
    assert not {t["external_id"] for t in new_sc_tracks} & {
        t["external_id"] for t in next_sc_tracks
    }
    assert sorted(searched) == ["Niche A", "Niche B"], "reuse artist catalogs"


def test_banned_artist_tracks_do_not_seed_radio(db):
    """Прод, 2026-10-10: Oxxxymiron в preferred_artists, но в бане от
    дизлайков — его треки всё равно были сидами радио."""
    user = create_user(db, username="banned-seed-user")
    user.preferred_artists = ["Banned", "Liked"]
    db.commit()
    disliked = [Track(title=f"bad {i}", artist="Banned", duration=100,
                      source="ytmusic", external_id=f"vid-bad-{i}") for i in range(2)]
    seeds = [Track(title=t, artist=a, duration=100, source="ytmusic", external_id=f"vid-{a}",
                   play_count=10) for a, t in (("Banned", "hit"), ("Liked", "hit"))]
    db.add_all([*disliked, *seeds])
    db.commit()
    db.execute(user_track_skips.insert(), [
        {"user_id": user.id, "track_id": track.id, "skip_count": 1, "disliked": True,
         "last_skipped": datetime.now(timezone.utc)}
        for track in disliked
    ])
    db.commit()

    profile = _taste_profile(db, user.id)

    assert "banned" in profile["banned_artists"]
    assert "vid-Banned" not in profile["seeds"]
    assert "vid-Liked" in profile["seeds"]


def test_local_candidates_skip_acoustically_close_stranger(db):
    """Прод, 2026-10-10: акустическая ветка пускала в волну любого артиста
    общего каталога, и чужое прослушанное заняло всю волну нового юзера."""
    vector = {"vector": {"tempo": 0.2, "loudness": 0.8, "bass": 0.8, "brightness": 0.2}}
    user = create_user(db, username="acoustic-stranger-user")
    _collection(db, user, "MyArtist", [f"mine {i}" for i in range(3)])
    db.query(Track).filter(Track.artist == "MyArtist").update(
        {"acoustic_features": vector}
    )
    own = Track(title="unheard", artist="MyArtist", duration=100,
                source="ytmusic", external_id="vid-own")
    stranger = Track(title="hit", artist="Stranger", duration=100,
                     source="ytmusic", external_id="vid-stranger",
                     acoustic_features=vector, play_count=500)
    db.add_all([own, stranger])
    db.commit()

    profile = _taste_profile(db, user.id)
    assert profile["acoustic_profile"]
    artists = {track.artist for track in _local_candidates(db, profile, 15)}

    assert "MyArtist" in artists
    assert "Stranger" not in artists


def test_flow_keeps_only_hits_of_non_favorite_artists(client, db, monkeypatch):
    """Цель продукта: у подходящих артистов — хиты, глубокий каталог — любимым."""
    from app import mainstream

    user = create_user(db)
    _liked(db, user)
    _collection(db, user, "FavArtist", [f"own {i}" for i in range(5)])

    pool = [
        *(_external("Famous", f"Hit {i}", f"hit{i}") for i in range(6)),
        _external("Famous", "Deep cut", "deep"),
        _external("Nobody", "Garage demo", "nobody"),
        _external("FavArtist", "Rare b-side", "rare"),
    ]

    async def _similar(artist):
        return pool

    async def _hits(artists, timeout, **_kwargs):
        info = {
            "famous": {"listeners": 2_000_000, "top": [f"Hit {i}" for i in range(6)]},
            "nobody": {"listeners": 300, "top": ["Garage demo"]},
        }
        assert "favartist" not in set(artists), "любимого артиста проверять не нужно"
        return {key: info.get(key) for key in artists}

    monkeypatch.setattr("app.routers.flow._similar_pool", _similar)
    monkeypatch.setattr(mainstream, "available", lambda: True)
    monkeypatch.setattr(mainstream, "artist_hits", _hits)

    resp = client.get("/api/recommendations/flow?limit=5", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text
    titles = {t["title"] for t in resp.json()}
    assert titles, "волна пустая"
    assert not titles & {"Deep cut", "Garage demo"}, titles


def test_similar_hits_pool_takes_top_tracks_of_famous_neighbours(monkeypatch):
    import asyncio

    from app import mainstream
    from app.routers import flow

    clear_pattern("flow:similar_hits:*")

    async def _similar(artist):
        assert artist == "seed"
        return ["Seed", "Famous A", "Tiny", "Famous B"]

    async def _hits(artists, timeout, **_kwargs):
        info = {
            "famous a": {"listeners": 900_000, "top": ["A1", "A2", "A3"]},
            "tiny": {"listeners": 900, "top": ["T1"]},
            "famous b": {"listeners": 120_000, "top": ["B1", "B2"]},
        }
        assert "seed" not in set(artists), "сам сид — не сосед"
        return {key: info.get(key) for key in (a.lower() for a in artists)}

    async def _resolve(request, artist, title):
        return _external(artist, title, f"{artist}-{title}".replace(" ", ""))

    monkeypatch.setattr(mainstream, "similar_artists", _similar)
    monkeypatch.setattr(mainstream, "artist_hits", _hits)
    monkeypatch.setattr(flow, "_resolve_similar", _resolve)

    pool = asyncio.run(flow._similar_hits_pool(None, "seed"))

    assert [(t.artist, t.title) for t in pool] == [
        ("Famous A", "A1"), ("Famous B", "B1"), ("Famous A", "A2"), ("Famous B", "B2"),
    ]
    clear_pattern("flow:similar_hits:*")


def test_flow_brings_hits_of_similar_artists(client, db, monkeypatch):
    """Фильтр не только отсеивает: хиты соседей любимого артиста приходят сами."""
    from app import mainstream

    clear_pattern("flow:similar_hits:*")
    user = create_user(db)
    _collection(db, user, "FavArtist", [f"own {i}" for i in range(5)])

    seen_seeds = []

    async def _hits_pool(request, artist):
        seen_seeds.append(artist)
        return [_external("Neighbour", f"Big hit {i}", f"nb{i}") for i in range(3)]

    async def _hits(artists, timeout, **_kwargs):
        return {key: {"listeners": 10**6, "top": [f"Big hit {i}" for i in range(3)]}
                for key in artists}

    monkeypatch.setattr("app.routers.flow._similar_hits_pool", _hits_pool)
    monkeypatch.setattr(mainstream, "available", lambda: True)
    monkeypatch.setattr(mainstream, "artist_hits", _hits)

    resp = client.get("/api/recommendations/flow?limit=5", headers=auth_headers(client))
    assert resp.status_code == 200, resp.text
    assert "favartist" in seen_seeds
    assert any(t["artist"] == "Neighbour" for t in resp.json()), resp.json()


def _ready_setup(client, db, monkeypatch, username):
    """Юзер с лайком и каталогом любимого артиста; первая порция — живая."""
    from app.cache import redis_client

    user = create_user(db, username=username)
    _liked(db, user, artist="LovedArtist")

    async def _favorite(request, artist):
        return [
            _external(artist, f"catalog-{i}", f"{username}-{i}")
            for i in range(30)
        ]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    redis_client.delete(flow_router._PC_QUEUE, flow_router._PC_QUEUED)
    headers = auth_headers(client, username=username)
    first = client.get("/api/recommendations/flow?limit=5", headers=headers)
    assert first.status_code == 200, first.text
    assert "flow;desc=live" in first.headers["Server-Timing"]
    return user, headers, first.json()


def _queue_ids(items):
    return ",".join(
        str(t["id"]) if t.get("source") == "local" else f'{t["source"]}:{t["external_id"]}'
        for t in items
    )


def _precompute(user_id):
    from app import flow_warmer
    from tests.conftest import TestingSessionLocal

    return asyncio.run(
        flow_warmer.precompute_user(user_id, session_factory=TestingSessionLocal)
    )


def test_ready_portion_is_precomputed_and_served(client, db, monkeypatch):
    """Выдача ставит юзера в очередь flow-warmer, следующая порция — из готового
    пула; невыданный остаток пула обслуживает и следующую выдачу."""
    from app import flow_session
    from app.cache import get_cache, redis_client

    monkeypatch.setattr(flow_session, "pick_arm", lambda rng=None: "control")
    user, headers, first = _ready_setup(client, db, monkeypatch, "ready-user")
    assert redis_client.lrange(flow_router._PC_QUEUE, 0, -1) == [str(user.id)]
    meta = get_cache(f"flow:pc:meta:{user.id}")
    assert meta["limit"] == 5 and meta["base_url"].startswith("http")

    assert _precompute(user.id) is True
    ready = get_cache(f"flow:ready:{user.id}")
    # Пул на несколько выдач, а не одна порция.
    assert ready and len(ready["items"]) > 5
    assert ready["limit"] == 5

    second = client.get(
        f"/api/recommendations/flow?limit=5&exclude={_queue_ids(first)}", headers=headers
    )
    assert second.status_code == 200, second.text
    assert "flow;desc=ready" in second.headers["Server-Timing"]
    served = second.json()
    # Вариант control отдаёт голову пула в порядке предрасчёта.
    assert [t["external_id"] for t in served] == [
        t["external_id"] for t in ready["items"][:5]
    ]
    # Конверт атрибуции — от этого запроса, а не от предрасчёта.
    assert {t["recommendation_position"] for t in served} == set(range(len(served)))
    assert len({t["recommendation_id"] for t in served}) == 1
    # Остаток пула — готовая порция под историю после выдачи, и записан он до
    # постановки в очередь: warmer не пересчитывает пул, которого хватает.
    from app import flow_warmer
    from tests.conftest import TestingSessionLocal

    assert asyncio.run(flow_warmer._precompute(user.id, TestingSessionLocal)) == "current"
    leftover = get_cache(f"flow:ready:{user.id}")
    assert [t["external_id"] for t in leftover["items"]] == [
        t["external_id"] for t in ready["items"][5:]
    ]
    third = client.get(
        f"/api/recommendations/flow?limit=5&exclude={_queue_ids(first + served)}",
        headers=headers,
    )
    assert "flow;desc=ready" in third.headers["Server-Timing"]
    assert not {t["external_id"] for t in third.json()} & {
        t["external_id"] for t in first + served
    }


def test_ready_portion_drops_fresh_skips_and_queue(client, db, monkeypatch):
    """После предрасчёта скипнули трек — уходит и он, и весь его артист;
    уже стоящее в очереди тоже не отдаём."""
    from app.cache import get_cache, set_cache
    from app.recommendation_cache import mark_negative_signal

    user, headers, first = _ready_setup(client, db, monkeypatch, "ready-skip")
    assert _precompute(user.id) is True
    payload = get_cache(f"flow:ready:{user.id}")
    # Управляемая порция: четыре артиста по три трека (больше двух треков
    # незнакомого артиста порция не берёт — flow_session.MAX_ARTIST_PER_PORTION).
    payload["items"] = [
        dict(_external(f"Artist{a}", f"song-{a}-{i}", f"rs-{a}-{i}").model_dump())
        for a in range(4)
        for i in range(3)
    ]
    payload["limit"] = 5
    set_cache(f"flow:ready:{user.id}", payload, expire=600)
    skipped, queued = payload["items"][0], payload["items"][5]
    db.execute(
        recommendation_events.insert().values(
            user_id=user.id,
            source=skipped["source"],
            external_id=skipped["external_id"],
            title=skipped["title"],
            artist=skipped["artist"],
            event_type="skip",
            surface="flow",
            occurred_at=datetime.now(timezone.utc),
        )
    )
    db.commit()
    # Так делает эндпоинт событий после коммита скипа.
    mark_negative_signal(user.id)

    second = client.get(
        f"/api/recommendations/flow?limit=5&exclude={_queue_ids(first + [queued])}",
        headers=headers,
    )
    assert "flow;desc=ready" in second.headers["Server-Timing"]
    served = second.json()
    assert not {t["artist"] for t in served} & {"Artist0"}
    assert queued["external_id"] not in {t["external_id"] for t in served}
    # Из 12 осталось 12 - 3 - 1 = 8: выдача берёт limit, остаток (3) меньше
    # порции — его не храним, свежий пул считает flow-warmer.
    assert len(served) == 5
    assert get_cache(f"flow:ready:{user.id}") is None


def test_ready_portion_falls_back_when_skip_empties_it(client, db, monkeypatch):
    """Скипнутый артист — вся готовая порция: считаем заново живым путём."""
    from app.cache import get_cache, set_cache
    from app.recommendation_cache import mark_negative_signal

    user, headers, first = _ready_setup(client, db, monkeypatch, "ready-skip-all")
    assert _precompute(user.id) is True
    payload = get_cache(f"flow:ready:{user.id}")
    # This branch covers an unprotected artist; favorite skips have a separate threshold.
    for row in payload["features"].values():
        row["protected_artist"] = False
    set_cache(f"flow:ready:{user.id}", payload, expire=600)
    skipped = payload["items"][0]
    db.execute(
        recommendation_events.insert().values(
            user_id=user.id,
            source=skipped["source"],
            external_id=skipped["external_id"],
            artist=skipped["artist"],
            event_type="skip",
            surface="flow",
            occurred_at=datetime.now(timezone.utc),
        )
    )
    db.commit()
    mark_negative_signal(user.id)
    second = client.get(
        f"/api/recommendations/flow?limit=5&exclude={_queue_ids(first)}", headers=headers
    )
    assert "ready;desc=drops" in second.headers["Server-Timing"]


def test_ready_portion_ignored_when_history_moved(client, db, monkeypatch):
    """Порция посчитана под другой контекст (была выдача мимо неё) — живой путь."""
    from app.cache import get_cache, set_cache

    user, headers, _first = _ready_setup(client, db, monkeypatch, "ready-stale")
    assert _precompute(user.id) is True
    payload = get_cache(f"flow:ready:{user.id}")
    payload["context"] = "flow:other"
    set_cache(f"flow:ready:{user.id}", payload, expire=600)
    resp = client.get("/api/recommendations/flow?limit=5", headers=headers)
    assert "flow;desc=live" in resp.headers["Server-Timing"]


def test_live_flow_goes_cache_only_under_load(client, db, monkeypatch):
    """Сверх _FLOW_LIVE_NETWORK_SLOTS живой расчёт не ходит в сеть."""
    user = create_user(db, username="busy-user")
    _liked(db, user, artist="LovedArtist")
    monkeypatch.setattr(flow_router, "_live_network_inflight", 10**6)
    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="busy-user"),
    )
    assert resp.status_code == 200, resp.text
    assert "flow;desc=cache" in resp.headers["Server-Timing"]

    called = []

    async def _factory():
        called.append(1)
        return ["network"]

    async def _pool():
        token = flow_router._pool_cache_only.set(True)
        try:
            return await flow_router._pool_single_flight("flow:test:key", _factory)
        finally:
            flow_router._pool_cache_only.reset(token)

    assert asyncio.run(_pool()) == []
    assert called == []


def test_precompute_exclude_matches_client_queue(client, db, monkeypatch):
    """Предрасчёт исключает очередь в том же формате, что шлёт фронт (item.id).

    История ids хранит provider id, а фронт для трека из каталога шлёт число:
    по ids лайк из каталога с provider id не узнавался как стоящий в очереди,
    предрасчёт брал его снова, а выдача отбрасывала порцию.
    """
    from app.cache import get_cache

    user = create_user(db, username="ready-queue")
    _liked(db, user, artist="LovedArtist")

    async def _favorite(request, artist):
        return [_external(artist, f"catalog-{i}", f"rq-{i}") for i in range(30)]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    first = client.get(
        "/api/recommendations/flow?limit=15",
        headers=auth_headers(client, username="ready-queue"),
    ).json()
    history = get_cache(f"flow:history:v2:{user.id}")
    assert history["queue"] == [str(t["id"]) for t in first]
    assert flow_router._exclude_from_history(history) == ",".join(
        str(t["id"]) for t in first
    )
    # Без очереди (история из БД) — прежняя сборка из ids.
    assert flow_router._exclude_from_history(
        {"ids": ["local:7", "ytmusic:abc", "soundcloud:9"]}
    ) == "7,ytmusic:abc,soundcloud:9"


def test_precompute_exclude_maps_provider_ids_to_catalog(db):
    """Provider id из истории → числовой id трека каталога (так шлёт фронт)."""
    track = Track(title="t", artist="a", duration=100, source="soundcloud", external_id="sc-77")
    db.add(track)
    db.commit()
    exclude = flow_router._precompute_exclude(
        db, {"ids": ["soundcloud:sc-77", "ytmusic:zzz", "local:5"]}
    )
    assert set(exclude.split(",")) == {"5", "soundcloud:sc-77", "ytmusic:zzz", str(track.id)}


def test_flow_response_applies_censorship_overrides(client, db, monkeypatch):
    """Названия оригиналов подменяются в ответе /flow (раньше — декоратором)."""
    from app import censorship

    user = create_user(db, username="censor-flow")
    _liked(db, user, artist="LovedArtist")

    async def _favorite(request, artist):
        return [_external(artist, f"catalog-{i}", f"cf-{i}") for i in range(30)]

    async def _overrides(tracks):
        return [dict(t, title=f"orig:{t['title']}") for t in tracks]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr(censorship, "apply_overrides", _overrides)
    resp = client.get(
        "/api/recommendations/flow?limit=5",
        headers=auth_headers(client, username="censor-flow"),
    )
    assert resp.status_code == 200, resp.text
    assert resp.headers["content-type"].startswith("application/json")
    assert resp.headers["cache-control"] == "no-store"
    assert all(t["title"].startswith("orig:") for t in resp.json())


def test_ready_portion_stream_urls_follow_request_host(client, db, monkeypatch):
    """stream_url готовой порции переписываются под адрес текущего запроса."""
    from app.cache import get_cache, set_cache

    user, headers, first = _ready_setup(client, db, monkeypatch, "ready-host")
    assert _precompute(user.id) is True
    payload = get_cache(f"flow:ready:{user.id}")
    built_for = payload["base_url"]
    for item in payload["items"]:
        item["stream_url"] = item["stream_url"].replace(built_for, "https://old.example")
    payload["base_url"] = "https://old.example"
    set_cache(f"flow:ready:{user.id}", payload, expire=600)

    second = client.get(
        f"/api/recommendations/flow?limit=5&exclude={_queue_ids(first)}", headers=headers
    )
    assert "flow;desc=ready" in second.headers["Server-Timing"]
    urls = [t["stream_url"] for t in second.json() if t.get("source") == "ytmusic"]
    assert urls and all(u.startswith("http://testserver/api/ytdlp/stream/") for u in urls)


def test_warmer_refreshes_recent_flow_users_without_ready(client, db, monkeypatch):
    """Пересчёт берёт активных в потоке по показам в БД, а не только по мете."""
    from app import flow_warmer
    from tests.conftest import TestingSessionLocal

    user, _headers, _first = _ready_setup(client, db, monkeypatch, "ready-refresh")
    clear_pattern("flow:pc:meta:*")
    clear_pattern("flow:ready:*")
    assert user.id in flow_warmer._stale_active_users(TestingSessionLocal)
    assert _precompute(user.id) is True
    assert user.id not in flow_warmer._stale_active_users(TestingSessionLocal)


def test_audio_matches_follow_listening_not_refresh(client, db, monkeypatch):
    """Порция по выдаче ставит матчи сразу; периодическая — только при выдаче.

    Матч Soulseek качает файл: порцию для того, кто сейчас не слушает, могут
    так и не забрать, а пересчёт идёт каждые полтора часа.
    """
    from app.cache import get_cache, set_cache

    user, headers, first = _ready_setup(client, db, monkeypatch, "ready-matches")
    scheduled = []
    monkeypatch.setattr(
        flow_router.ytdlp, "_schedule_audio_matches", lambda items: scheduled.append(len(items))
    )
    # Сразу после выдачи — юзер слушает.
    assert _precompute(user.id) is True
    assert get_cache(f"flow:ready:{user.id}")["matched"] is True
    assert scheduled == [5]

    # Периодический пересчёт: выдача была давно.
    scheduled.clear()
    clear_pattern("flow:ready:*")
    meta = get_cache(f"flow:pc:meta:{user.id}")
    meta["at"] = time.time() - 3600
    set_cache(f"flow:pc:meta:{user.id}", meta, expire=600)
    assert _precompute(user.id) is True
    assert get_cache(f"flow:ready:{user.id}")["matched"] is False
    assert scheduled == []

    second = client.get(
        f"/api/recommendations/flow?limit=5&exclude={_queue_ids(first)}", headers=headers
    )
    assert "flow;desc=ready" in second.headers["Server-Timing"]
    assert scheduled == [len(second.json())]


def test_warmer_skips_current_portion_and_serializes_user(client, db, monkeypatch):
    """Второй расчёт того же юзера ждёт первого и не пересчитывает готовое."""
    from app import flow_warmer
    from tests.conftest import TestingSessionLocal

    user, _headers, _first = _ready_setup(client, db, monkeypatch, "ready-dedupe")
    calls = []
    original = flow_router._compute_flow

    async def _counting(*args, **kwargs):
        calls.append(1)
        await asyncio.sleep(0.05)
        return await original(*args, **kwargs)

    monkeypatch.setattr(flow_router, "_compute_flow", _counting)

    async def _both():
        return await asyncio.gather(
            flow_warmer._precompute(user.id, TestingSessionLocal),
            flow_warmer._precompute(user.id, TestingSessionLocal),
        )

    assert sorted(asyncio.run(_both())) == ["computed", "current"]
    assert len(calls) == 1


def _delayed_score(user_id):
    from app.cache import redis_client
    from app.recommendation_cache import FLOW_PC_DELAYED

    return redis_client.zscore(FLOW_PC_DELAYED, str(user_id))


def test_flow_signal_schedules_recompute_on_like_and_skip_series(client, db, monkeypatch):
    """Лайк ставит пересчёт порции; скипы — только серией разных треков."""
    from app.cache import get_cache, redis_client
    from app.recommendation_cache import FLOW_PC_DELAYED

    user, headers, _first = _ready_setup(client, db, monkeypatch, "signal-user")
    redis_client.delete(FLOW_PC_DELAYED)
    tracks = []
    for i in range(3):
        track = Track(title=f"sig-{i}", artist="SigArtist", duration=100, source="local")
        db.add(track)
        db.commit()
        tracks.append(track)

    # Один трек, два канала (/tracks/{id}/skip и событие) — это один скип.
    assert client.post(f"/api/tracks/{tracks[0].id}/skip", headers=headers).status_code == 200
    event = {"event_type": "skip", "track_id": tracks[0].id, "surface": "flow"}
    assert client.post("/api/recommendations/events", json=event, headers=headers).status_code == 204
    assert _delayed_score(user.id) is None

    started = time.time()
    assert client.post(f"/api/tracks/{tracks[1].id}/skip", headers=headers).status_code == 200
    due = _delayed_score(user.id)
    assert due is not None and due > started
    assert get_cache(f"flow:pc:signal:{user.id}") >= started
    assert not redis_client.exists(f"flow:pc:skips:{user.id}")

    # Следующий сигнал отодвигает срок, а не ставит второй расчёт.
    redis_client.zadd(FLOW_PC_DELAYED, {str(user.id): started})
    assert client.post(f"/api/tracks/{tracks[2].id}/like", headers=headers).status_code == 200
    assert _delayed_score(user.id) > started
    assert redis_client.zcard(FLOW_PC_DELAYED) == 1

    # Тот, кто потоком не пользуется, пересчётов не ставит.
    redis_client.delete(FLOW_PC_DELAYED)
    create_user(db, username="no-flow-user")
    other_headers = auth_headers(client, username="no-flow-user")
    assert client.post(f"/api/tracks/{tracks[0].id}/like", headers=other_headers).status_code == 200
    assert redis_client.zcard(FLOW_PC_DELAYED) == 0


def test_warmer_recomputes_after_signal(client, db, monkeypatch):
    """Порция под ту же историю, но старше сигнала — пересчитывается."""
    from app import flow_warmer
    from app.cache import get_cache, redis_client
    from app.recommendation_cache import FLOW_PC_DELAYED, mark_flow_signal
    from tests.conftest import TestingSessionLocal

    user, _headers, _first = _ready_setup(client, db, monkeypatch, "signal-warm")
    redis_client.delete(FLOW_PC_DELAYED, flow_router._PC_QUEUE, flow_router._PC_QUEUED)
    run = lambda: asyncio.run(flow_warmer._precompute(user.id, TestingSessionLocal))  # noqa: E731
    assert run() == "computed"
    assert run() == "current"

    mark_flow_signal(user.id, "explicit")
    # Созрел — перекладывается в очередь воркера, с отложки снимается.
    redis_client.zadd(FLOW_PC_DELAYED, {str(user.id): time.time() - 1})
    assert flow_warmer._pop_due_signals() == [user.id]
    assert redis_client.zcard(FLOW_PC_DELAYED) == 0
    assert flow_warmer._enqueue([user.id]) == 1

    created_before = get_cache(f"flow:ready:{user.id}")["created"]
    assert run() == "computed"
    assert get_cache(f"flow:ready:{user.id}")["created"] > created_before
    assert run() == "current"


def test_flow_sources_follow_acceptance(client, db, monkeypatch):
    """Места порции — источникам по приёму: плохо принимаемый local теснится
    хорошо принимаемым favorite, хотя в рейтинге они рядом."""
    from app.cache import clear_pattern

    user = create_user(db, username="source-bandit")
    _liked(db, user, artist="LovedArtist")
    for i in range(20):
        db.add(Track(
            title=f"cat-local-{i}", artist="LovedArtist", duration=100, source="ytmusic",
            external_id=f"sb-local-{i}", play_count=500, unique_listener_count=50,
        ))
    db.commit()

    async def _favorite(request, artist):
        return [_external(artist, f"catalog-{i}", f"sb-{i}") for i in range(20)]

    def stats(n, good, bad):
        g, b = round(n * good), round(n * bad)
        return [g, n, g + 0.5 * (n - g - b)]

    population = {
        "origin": {"local": stats(1000, 0.01, 0.85), "favorite": stats(1000, 0.15, 0.4)},
        "script": {},
    }
    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    monkeypatch.setattr(flow_router, "cached_population_stats", lambda db, build: population)
    monkeypatch.setattr(
        flow_router, "cached_outcome_stats", lambda db, uid: {"origin": {}, "script": {}}
    )

    def portion_origins():
        clear_pattern("flow:*")
        resp = client.get(
            "/api/recommendations/flow?limit=10",
            headers=auth_headers(client, username="source-bandit"),
        )
        assert resp.status_code == 200, resp.text
        return Counter(
            "local" if "cat-local" in t["title"] else "other"
            for t in resp.json()
        )

    with_bandit = portion_origins()
    monkeypatch.setattr(flow_router, "source_posteriors", lambda user, population: {})
    by_rank = portion_origins()
    assert by_rank["local"] >= 3, by_rank
    assert with_bandit["local"] < by_rank["local"], (with_bandit, by_rank)


def test_flow_relaxes_skip_bans_when_portion_runs_dry(client, db, monkeypatch):
    """Прод, 2026-10-13: каждый быстрый скип банил артиста целиком, и у нового
    юзера с узким вкусом порции стали пустыми — музыка вставала. Если обычный
    проход не набрал порцию, второй снимает бан за одиночные скипы; дизлайк и
    серия скипов артиста бан держат."""
    user = create_user(db, username="relax-user")
    playlist = Playlist(name="Понравившиеся", is_public=False, is_liked=True, owner_id=user.id)
    db.add(playlist)
    seed = Track(title="seed", artist="LovedArtist", duration=100, source="ytmusic",
                 external_id="relax-seed")
    db.add(seed)
    db.commit()
    db.execute(playlist_tracks.insert().values(
        playlist_id=playlist.id, track_id=seed.id, position=0))
    now = datetime.now(timezone.utc)
    skips = []
    for artist, tracks, disliked in (
        ("SkippedOnce", 1, False), ("Disliked", 1, True), ("SkippedOften", 3, False),
    ):
        for i in range(tracks):
            track = Track(title=f"old-{artist}-{i}", artist=artist, duration=100,
                          source="ytmusic", external_id=f"old-{artist}-{i}")
            db.add(track)
            db.commit()
            skips.append({"user_id": user.id, "track_id": track.id, "skip_count": 1,
                          "disliked": disliked, "last_skipped": now})
    db.execute(user_track_skips.insert(), skips)
    db.commit()

    async def _radio(seed_video_id):
        return [
            _external(artist, f"radio-{artist}-{i}", f"radio-{artist}-{i}")
            for artist in ("SkippedOnce", "Disliked", "SkippedOften")
            for i in range(6)
        ]

    monkeypatch.setattr("app.routers.flow._radio_pool", _radio)
    resp = client.get(
        "/api/recommendations/flow?limit=8",
        headers=auth_headers(client, username="relax-user"),
    )
    assert resp.status_code == 200, resp.text
    artists = Counter(t["artist"] for t in resp.json())
    assert artists["SkippedOnce"] > 0, artists
    assert artists["Disliked"] == 0 and artists["SkippedOften"] == 0, artists


@pytest.mark.parametrize("mode", ["live", "precompute"])
@pytest.mark.parametrize("fresh_count", [0, 12])
def test_exhausted_flow_reuses_old_deliveries_but_keeps_recent_and_feedback_exclusions(
    db, monkeypatch, mode, fresh_count
):
    from starlette.requests import Request
    from starlette.responses import Response

    user = create_user(db, username="exhausted-flow")
    _playlist, seed = _liked(db, user)
    seed.source = "ytmusic"
    seed.external_id = "history-seed"
    old = [_external(f"Artist{i}", f"song-{i}", f"old-{i}") for i in range(12)]
    recent = _external("RecentArtist", "recent-song", "recent-delivery")
    played = Track(title="played-song", artist="PlayedArtist", source="ytmusic",
                   external_id="played-song", duration=180)
    db.add(played)
    db.commit()
    db.execute(user_track_plays.insert().values(
        user_id=user.id, track_id=played.id, play_count=1,
        last_played=datetime.now(timezone.utc),
    ))
    for event_type, item in (("dislike", old[0]), ("skip", old[1])):
        db.execute(recommendation_events.insert().values(
            user_id=user.id, source=item.source, external_id=item.external_id,
            artist=item.artist, title=item.title, surface="flow", event_type=event_type,
            occurred_at=datetime.now(timezone.utc),
        ))
    db.commit()

    # A small provider pool has already been delivered within the six-hour
    # history window. Only its last 100 deliveries should remain unavailable
    # when there is no fresh portion; played/skipped/disliked tracks stay out.
    history = {
        "ids": [item.id for item in old]
        + [f"ytmusic:other-{i}" for i in range(99)] + [recent.id],
        "keys": [], "artists": [], "meta": {},
    }
    fresh = [_external(f"FreshArtist{i}", f"fresh-song-{i}", f"fresh-{i}")
             for i in range(fresh_count)]

    async def radio(_seed):
        return [*old, recent, _external(played.artist, played.title, played.external_id), *fresh]

    monkeypatch.setattr(flow_router, "_radio_pool", radio)
    request = Request({"type": "http", "method": "GET", "path": "/",
                       "headers": [], "scheme": "http", "server": ("testserver", 80),
                       "query_string": b""})
    result = asyncio.run(flow_router._compute_flow(
        request, Response(), 8, f"{old[2].id},{seed.id}", None, user, db,
        mode=mode, history=history, schedule_matches=False, preload=True,
    ))
    items = result["items"] if mode == "precompute" else result
    ids = {item["id"] for item in items}
    assert len(items) == 8
    assert ids.isdisjoint({old[0].id, old[1].id, old[2].id, recent.id, "ytmusic:played-song"})
    if fresh_count:
        assert ids <= {item.id for item in fresh}, "fresh candidates must take priority"
    else:
        assert ids <= {item.id for item in old}, "an exhausted pool must still serve music"


def test_recycled_delivery_moves_to_the_recent_history_window():
    recycled = _external("Artist", "song", "recycled")
    history = {"ids": [recycled.id] + [f"ytmusic:other-{i}" for i in range(110)]}
    updated = flow_router._history_ids_after(history, [recycled.model_dump()])
    assert updated[-1] == recycled.id
    assert updated.count(recycled.id) == 1
    assert updated[:-1] == history["ids"][1:]
    assert flow_router._history_ids_after(history, []) == history["ids"]


def test_title_tags_ignore_guest_and_producer_credits():
    """Имена из (feat. …) и prod. — не тема трека и не теги вкуса."""
    from app.title_tags import build_title_tag_profile, strip_credits

    titles = [
        ("Не боюсь смерти (feat. Максим Игоревич Ланда)", 1.0),
        ("Ртуть (sped up) (feat. Максим Игоревич Ланда)", 1.0),
        ("Лучше чем ты ft. Максим Ланда", 1.0),
        ("night drive [prod. Someone]", 1.0),
        ("night drive two", 1.0),
    ]
    tags = build_title_tag_profile(titles)
    assert not {"максим", "игоревич", "ланда", "someone"} & set(tags), tags
    assert {"night", "drive"} <= set(tags), tags
    assert strip_credits("Gift (Original Mix)") == "Gift (Original Mix)"


def test_title_junk_filters():
    """Сборники/перезаливки с именем артиста и треки с жанром в названии."""
    from app.routers.flow import _title_names_genre, _title_repeats_artist

    assert _title_repeats_artist(_external("Icona Pop, Charli XCX", "Icona Pop: I Love It", "a"))
    assert _title_repeats_artist(_external("Eminem", "Eminem Greatest Hits", "b"))
    assert _title_repeats_artist(_external("Linkin Park", "Linkin Park - Best of mix", "c"))
    assert not _title_repeats_artist(_external("Queen", "Killer Queen", "d"))
    assert not _title_repeats_artist(_external("Iron Maiden", "Iron Maiden", "e"))
    assert not _title_repeats_artist(_external("Eminem", "Mockingbird", "f"))

    assert _title_names_genre(_external("Gloomulus", "Prowler Theme but Breakcore", "g"), "breakcore")
    assert _title_names_genre(_external("X", "Nu Metal Anthem", "h"), "nu metal")
    assert not _title_names_genre(_external("Korn", "Freak on a Leash", "i"), "nu metal")
    assert not _title_names_genre(_external("Korn", "Metal Health", "j"), "nu metal")


def test_genre_artists_follow_lastfm_artist_tags(monkeypatch):
    """Топ тега Last.fm сверяется с тегами самих артистов: жанровые — первыми,
    неизвестные — следом, мимо-жанровые (Justin Bieber в «nu metal») — вон."""
    from app import lastfm_genres

    monkeypatch.setattr(
        lastfm_genres, "tag_artists",
        lambda tag, limit=30: ["Justin Bieber", "Unknown Band", "Skrillex", "Korn"],
    )
    monkeypatch.setattr(lastfm_genres, "_artist_tag_map", lambda names: {
        "Justin Bieber": [("pop", 100), ("nu metal", 40)],
        # Тот же широкий ключ electronic, но не breakcore.
        "Skrillex": [("dubstep", 100), ("electronic", 90)],
        "Korn": [("nu metal", 100), ("metal", 80)],
        "Unknown Band": [],
    })
    assert flow_router._genre_artists_fetch("nu metal") == ["Korn", "Unknown Band"]
    monkeypatch.setattr(lastfm_genres, "_artist_tag_map", lambda names: {
        "Skrillex": [("dubstep", 100), ("electronic", 90)],
        "Korn": [("breakcore", 100)],
    })
    assert flow_router._genre_artists_fetch("breakcore") == ["Korn", "Justin Bieber", "Unknown Band"]


def test_genre_hits_pool_skips_titles_with_the_genre(monkeypatch):
    from app import mainstream
    from app.cache import clear_pattern

    clear_pattern("flow:genre_hits:*")

    async def _artists(genre):
        return ["Korn"]

    async def _hits(artists, timeout, **_kwargs):
        return {"korn": {"listeners": 10**6, "top": ["Nu Metal Anthem", "Freak on a Leash"]}}

    async def _resolve(request, artist, title):
        return _external(artist, title, f"korn-{len(title)}")

    monkeypatch.setattr(flow_router, "_genre_artists", _artists)
    monkeypatch.setattr(mainstream, "artist_hits", _hits)
    monkeypatch.setattr(flow_router, "_resolve_similar", _resolve)
    pool = asyncio.run(flow_router._genre_hits_pool(None, "nu metal", 0))
    assert [t.title for t in pool] == ["Freak on a Leash"]


def test_ready_pool_session_arm_logs_arm_and_session_terms(client, db, monkeypatch):
    """Вариант session: сигналы sess разбираются по history["meta"], а вариант
    и поправки сессии уходят в телеметрию показа."""
    from app import flow_session
    from app.cache import get_cache

    monkeypatch.setattr(flow_session, "pick_arm", lambda rng=None: "session")
    user, headers, first = _ready_setup(client, db, monkeypatch, "ready-session")
    history = get_cache(f"flow:history:v2:{user.id}")
    meta = history["meta"]
    assert meta[str(first[0]["id"])]["artist"] == "lovedartist"
    assert meta[str(first[0]["id"])]["origin"]

    assert _precompute(user.id) is True
    sess = f"n{first[0]['id']},c{first[1]['id']}"
    second = client.get(
        f"/api/recommendations/flow?limit=5&exclude={_queue_ids(first)}&sess={sess}",
        headers=headers,
    )
    assert second.status_code == 200, second.text
    assert "flow;desc=ready" in second.headers["Server-Timing"]
    served = second.json()
    assert len(served) == 5
    from sqlalchemy import select

    rows = db.execute(
        select(recommendation_impressions.c.features).where(
            recommendation_impressions.c.request_id == served[0]["recommendation_id"]
        )
    ).scalars().all()
    assert rows and all(row["arm"] == "session" for row in rows)
    assert any("session" in row for row in rows)


def test_derivative_titles_are_recognised():
    """Ремикс, ускорение, кавер — производные; ремастер, radio edit, live — нет."""
    from app.artist_utils import is_derivative_title

    for title in (
        "Numb (Remix)", "In The End - Mellen Gi Remix", "Мама (speed up)",
        "Song [Slowed + Reverb]", "Song (Nightcore)", "Song (Cover)",
        "Kids (Instrumental)", "Song (Club Edit)", "Ртуть (ремикс)",
    ):
        assert is_derivative_title(title), title
    for title in (
        "Numb", "Cover Me", "Instrumental", "Undercover", "Song - Radio Edit",
        "Song - Remastered 2011", "Song (Live)",
    ):
        assert not is_derivative_title(title), title


def test_resolve_similar_prefers_the_original(monkeypatch):
    """Поиск по «Artist Song» ставит ремикс первым — играть надо оригинал."""
    from app.routers import flow, soundcloud, ytdlp

    async def _yt(request, query, limit=3, schedule_matches=False):
        return [
            _external("Artist", "Song (DJ Remix)", "remix"),
            _external("Artist", "Song", "original"),
        ]

    async def _sc(request, query, limit=3):
        return []

    monkeypatch.setattr(ytdlp, "search_ytmusic", _yt)
    monkeypatch.setattr(soundcloud, "search_soundcloud", _sc)

    found = asyncio.run(flow._resolve_similar(None, "Artist", "Song"))
    assert found.external_id == "original"
    # Last.fm назвал именно ремикс — его и берём.
    found = asyncio.run(flow._resolve_similar(None, "Artist", "Song (DJ Remix)"))
    assert found.external_id == "remix"


def test_flow_prefers_originals_over_remixes(client, db, monkeypatch):
    """Пользователь: «в приоритете всегда оригиналы, а не ремиксы». Пока
    оригиналов хватает на порцию, ремиксы и ускорения в волну не идут."""
    user = create_user(db, username="originals-user")
    _liked(db, user, artist="LovedArtist")

    async def _radio(seed_video_id):
        return [
            t
            for i in range(10)
            for t in (
                _external(f"Radio{i}", f"song-{i} (Remix)", f"remix{i}"),
                _external(f"Radio{i}", f"song-{i} (sped up)", f"sped{i}"),
                _external(f"Radio{i}", f"song-{i}", f"orig{i}"),
            )
        ]

    monkeypatch.setattr("app.routers.flow._radio_pool", _radio)
    monkeypatch.setattr(
        "app.routers.flow._artist_seed_videos", lambda *a, **k: _async(["seed"])
    )
    resp = client.get(
        "/api/recommendations/flow?limit=8",
        headers=auth_headers(client, username="originals-user"),
    )
    assert resp.status_code == 200, resp.text
    ids = [str(t.get("external_id") or "") for t in resp.json()]
    external = [i for i in ids if i.startswith(("remix", "sped", "orig"))]
    assert external and all(i.startswith("orig") for i in external), ids


def test_flow_falls_back_to_remixes_when_nothing_else(client, db, monkeypatch):
    """Только ремиксы — лучше ремикс, чем тишина: их добирает второй проход."""
    user = create_user(db, username="remixes-only-user")
    _liked(db, user, artist="LovedArtist")

    async def _radio(seed_video_id):
        return [
            _external(f"Radio{i}", f"song-{i} (Remix)", f"remix{i}")
            for i in range(10)
        ]

    monkeypatch.setattr("app.routers.flow._radio_pool", _radio)
    monkeypatch.setattr(
        "app.routers.flow._artist_seed_videos", lambda *a, **k: _async(["seed"])
    )
    resp = client.get(
        "/api/recommendations/flow?limit=8",
        headers=auth_headers(client, username="remixes-only-user"),
    )
    assert resp.status_code == 200, resp.text
    ids = [str(t.get("external_id") or "") for t in resp.json()]
    assert any(i.startswith("remix") for i in ids), ids


def test_radio_gives_at_most_two_tracks_of_an_artist(client, db, monkeypatch):
    """Радио нишевого артиста — его же дискография: один лайк заливал пул его
    песнями (прод, 2026-10-19, 16 из 30). Из радио — не больше двух на артиста."""
    from app.cache import get_cache

    async def _radio(seed_video_id):
        return [
            *(_external("Pirate", f"song-{i}", f"radio-pirate{i}") for i in range(12)),
            *(_external(f"Other{i}", f"other-{i}", f"other{i}") for i in range(6)),
        ]

    monkeypatch.setattr("app.routers.flow._radio_pool", _radio)
    monkeypatch.setattr(
        "app.routers.flow._artist_seed_videos", lambda *a, **k: _async(["seed"])
    )
    from app.cache import redis_client

    user = create_user(db, username="radio-cap-user")
    # Лайк делает артиста знакомым — квота новизны его не режет, как у Felix.
    now = datetime.now(timezone.utc)
    _liked_at(db, user, [("LovedArtist", "liked-song", now), ("Pirate", "Liked Song", now)])

    async def _favorite(request, artist):
        # Как у Felix: каталог Пирата в пул не попал, его песни шли из радио.
        if artist == "Pirate":
            return []
        return [
            _external(artist, f"catalog-{i}", f"{artist.lower()}-catalog-{i}")
            for i in range(30)
        ]

    monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _favorite)
    redis_client.delete(flow_router._PC_QUEUE, flow_router._PC_QUEUED)
    first = client.get(
        "/api/recommendations/flow?limit=5", headers=auth_headers(client, username="radio-cap-user")
    )
    assert first.status_code == 200, first.text
    # Порцию повтор и так разносит — проверяем пул на несколько выдач.
    assert _precompute(user.id) is True
    pool = get_cache(f"flow:ready:{user.id}")["items"]
    ids = [str(t.get("external_id") or "") for t in pool]
    assert any(i.startswith("other") for i in ids), ids
    assert sum(i.startswith("radio-pirate") for i in ids) <= 2, ids


def test_radio_artist_cap_is_lifted_when_nothing_else(client, db, monkeypatch):
    """Кроме одного артиста радио ничего не дало — лучше повтор, чем тишина.

    Радио нишевого артиста — его же дискография (прод, 2026-10-19, лайк
    «Качалки» Сереги Пирата). Артист лайкнут, то есть ядро вкуса: потолок
    слабого артиста в порции (flow_session) его повтор не режет.
    """
    user = create_user(db, username="radio-only-artist-user")
    _liked(db, user, artist="LovedArtist")

    async def _radio(seed_video_id):
        return [_external("LovedArtist", f"song-{i}", f"radio-pirate{i}") for i in range(12)]

    monkeypatch.setattr("app.routers.flow._radio_pool", _radio)
    monkeypatch.setattr(
        "app.routers.flow._artist_seed_videos", lambda *a, **k: _async(["seed"])
    )
    resp = client.get(
        "/api/recommendations/flow?limit=8",
        headers=auth_headers(client, username="radio-only-artist-user"),
    )
    assert resp.status_code == 200, resp.text
    ids = [str(t.get("external_id") or "") for t in resp.json()]
    assert sum(i.startswith("radio-pirate") for i in ids) > 2, ids


async def _async(value):
    return value


def _delivery_features(db, request_id):
    from sqlalchemy import select

    return db.execute(
        select(recommendation_impressions.c.features).where(
            recommendation_impressions.c.request_id == request_id
        )
    ).scalars().all()


def test_preload_portion_does_not_burn_history(client, db, monkeypatch):
    """Прогрев с главной (preload=1) не пишется в ids истории: невключённый
    прогрев не должен на часы исключать лучшее из следующих порций (прод,
    2026-10-20: 70% выдач владельца никто не увидел). Мета пишется — по ней
    разберутся сигналы сессии, если прогрев включат; остаток пула остаётся
    готовым под прежний контекст."""
    from app.cache import get_cache

    user, headers, _first = _ready_setup(client, db, monkeypatch, "preload-user")
    ids_before = list(get_cache(f"flow:history:v2:{user.id}")["ids"])
    assert _precompute(user.id) is True

    preload = client.get("/api/recommendations/flow?limit=5&preload=1", headers=headers)
    assert preload.status_code == 200, preload.text
    assert "flow;desc=ready" in preload.headers["Server-Timing"]
    served = preload.json()
    assert served
    history = get_cache(f"flow:history:v2:{user.id}")
    assert history["ids"] == ids_before
    assert all(str(t["id"]) in history["meta"] for t in served)
    rows = _delivery_features(db, served[0]["recommendation_id"])
    assert rows and all(row.get("preload") is True for row in rows)

    after = client.get("/api/recommendations/flow?limit=5", headers=headers)
    assert "flow;desc=ready" in after.headers["Server-Timing"]


def test_rescue_request_serves_rescue_or_holdout(client, db, monkeypatch):
    """rescue=1 после серии скипов: порция спасения (arm rescue) либо, в доле
    holdout, обычная выдача с пометкой — для сравнения."""
    from app import flow_session

    user, headers, first = _ready_setup(client, db, monkeypatch, "rescue-user")
    for chosen, expected in ((True, "on"), (False, "holdout")):
        monkeypatch.setattr(flow_session, "pick_rescue", lambda rng=None, c=chosen: c)
        assert _precompute(user.id) is True
        response = client.get(
            f"/api/recommendations/flow?limit=5&rescue=1&exclude={_queue_ids(first)}",
            headers=headers,
        )
        assert response.status_code == 200, response.text
        served = response.json()
        assert served
        rows = _delivery_features(db, served[0]["recommendation_id"])
        assert rows and all(row.get("rescue") == expected for row in rows)
        if expected == "on":
            assert all(row["arm"] == "rescue" for row in rows)
        else:
            assert all(row["arm"] in ("control", "session") for row in rows)
        first = first + served


def test_refill_per_artist_follows_the_discovery_slider():
    """Потолок треков артиста в доборе пула — от ползунка: к «знакомому»
    больше треков известных артистов, к «новому» — больше разных артистов."""
    caps = [flow_router._refill_per_artist(step / 20) for step in range(21)]
    assert caps == sorted(caps, reverse=True)
    assert flow_router._refill_per_artist(0.0) == 4
    assert flow_router._refill_per_artist(0.2) == 3
    assert flow_router._refill_per_artist(0.5) == 2
    assert flow_router._refill_per_artist(1.0) == 1
    assert flow_router._refill_per_artist(-1.0) == 4 and flow_router._refill_per_artist(2.0) == 1


def test_track_flow_requires_seed(client, db):
    user = create_user(db, username="track-flow-noseed")
    headers = auth_headers(client, username=user.username)
    resp = client.get("/api/recommendations/flow/track", headers=headers)
    assert resp.status_code == 400


def test_track_flow_excludes_seed_dislikes_junk_and_does_not_write_flow_history(client, db, monkeypatch):
    from app.cache import get_cache

    user = create_user(db, username="track-flow-user")
    headers = auth_headers(client, username=user.username)
    seed_track = Track(
        title="Chop Suey!",
        artist="System Of A Down",
        duration=210,
        source="ytmusic",
        external_id="seed_vid_1",
    )
    disliked_track = Track(
        title="Hated Song",
        artist="DislikedBand",
        duration=200,
        source="ytmusic",
        external_id="bad_vid_1",
    )
    db.add_all([seed_track, disliked_track])
    db.flush()
    db.execute(
        user_track_skips.insert().values(
            user_id=user.id, track_id=disliked_track.id, skip_count=1, disliked=True
        )
    )
    db.commit()

    async def fake_radio(vid):
        assert vid == "seed_vid_1"
        return [
            _external("System Of A Down", "Toxicity", "soad_2"),
            _external("System Of A Down", "Chop Suey!", "seed_vid_1"),
            _external("DislikedBand", "Hated Song", "bad_vid_1"),
            _external("Korn", "Freak On A Leash (Slowed)", "korn_junk"),
            _external("Korn", "Freak On A Leash", "korn_1"),
            _external("Deftones", "Change", "deftones_1"),
            _external("Linkin Park", "Numb", "lp_1"),
            _external("Rage Against The Machine", "Bulls On Parade", "ratm_1"),
        ]

    async def fake_lastfm(request, artist, title):
        return [
            _external("Slipknot", "Duality", "slip_1"),
            ExternalTrackResponse(
                id="soundcloud:sc_broken",
                source="soundcloud",
                external_id="sc_broken",
                title="Broken Track",
                artist="BrokenBand",
                duration=180,
                stream_url="",
            ),
            ExternalTrackResponse(
                id="soundcloud:sc_ok",
                source="soundcloud",
                external_id="sc_ok",
                title="Valid Track",
                artist="ValidSCBand",
                duration=180,
                stream_url="http://localhost:8000/api/soundcloud/stream/tok-ok",
            ),
        ]

    async def fake_hits(request, artist):
        return [_external("Audioslave", "Like a Stone", "audio_1")]

    async def empty_pool(*args, **kwargs):
        return []

    monkeypatch.setattr(flow_router, "_radio_pool", fake_radio)
    monkeypatch.setattr(flow_router, "_lastfm_pool", fake_lastfm)
    monkeypatch.setattr(flow_router, "_similar_hits_pool", fake_hits)
    monkeypatch.setattr(flow_router, "_favorite_artist_pool", empty_pool)
    monkeypatch.setattr(flow_router.ytdlp, "_schedule_audio_matches", lambda items: None)
    monkeypatch.setattr(flow_router, "get_audio_knn", lambda: None)

    resp = client.get(
        f"/api/recommendations/flow/track?track_id={seed_track.id}&limit=6&exclude=ytmusic:lp_1",
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    items = resp.json()
    assert len(items) == 6
    ext_ids = {t["external_id"] for t in items}
    assert "seed_vid_1" not in ext_ids
    assert "bad_vid_1" not in ext_ids
    assert "korn_junk" not in ext_ids
    assert "lp_1" not in ext_ids
    assert "sc_broken" not in ext_ids
    for item in items:
        assert item.get("stream_url"), f"missing stream_url for {item}"
        if item["source"] == "ytmusic":
            assert item["stream_url"].startswith("http://testserver/")
            assert item["stream_url"].endswith(f"/api/ytdlp/stream/{item['external_id']}")
        elif item["external_id"] == "sc_ok":
            assert item["stream_url"] == "http://testserver/api/soundcloud/stream/tok-ok"
    # Seed artist must not appear in slot 0.
    assert items[0]["artist"] != "System Of A Down"
    assert all(t["recommendation_surface"] == "track_flow" for t in items)
    assert all(t["recommendation_reason"] == "track_flow" for t in items)
    # Must NOT pollute personal flow history.
    assert get_cache(flow_router._history_key(user.id)) is None
