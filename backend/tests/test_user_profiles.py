from tests.conftest import auth_headers, create_user
from app.models import Playlist, Track, playlist_tracks, user_play_events, user_track_plays


def test_user_can_customize_public_profile(client, db):
    user = create_user(db, username="listener")
    create_user(db, username="other")
    db.add(Playlist(name="Public mix", owner_id=user.id, is_public=True))
    db.commit()
    headers = auth_headers(client, "listener")

    update = client.put(
        "/api/users/me/profile",
        headers=headers,
        json={
            "full_name": "Скоморох",
            "bio": "Люблю шум и тишину",
            "profile_accent": "#32ADE6",
            "profile_show_likes": True,
        },
    )

    assert update.status_code == 200
    assert update.json()["full_name"] == "Скоморох"
    assert update.json()["profile_accent"] == "#32ade6"

    public = client.get("/api/users/profiles/listener", headers=auth_headers(client, "other"))
    assert public.status_code == 200
    body = public.json()
    assert body["full_name"] == "Скоморох"
    assert body["bio"] == "Люблю шум и тишину"
    assert body["is_owner"] is False
    assert body["stats"]["public_playlists"] == 1
    assert body["playlists"][0]["name"] == "Public mix"


def test_profile_accent_is_validated(client, db):
    create_user(db, username="listener")

    response = client.put(
        "/api/users/me/profile",
        headers=auth_headers(client, "listener"),
        json={"profile_accent": "red"},
    )

    assert response.status_code == 422


def test_user_can_change_username_and_keep_session(client, db):
    create_user(db, username="listener")
    create_user(db, username="taken")
    headers = auth_headers(client, "listener")

    response = client.put(
        "/api/users/me/profile",
        headers=headers,
        json={"username": "@new_tag"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["username"] == "new_tag"
    assert body["access_token"]

    me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {body['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["username"] == "new_tag"

    taken = client.put(
        "/api/users/me/profile",
        headers={"Authorization": f"Bearer {body['access_token']}"},
        json={"username": "taken"},
    )
    assert taken.status_code == 409

    invalid = client.put(
        "/api/users/me/profile",
        headers={"Authorization": f"Bearer {body['access_token']}"},
        json={"username": "bad tag!"},
    )
    assert invalid.status_code == 422


def test_user_can_configure_profile_widgets_and_read_stats(client, db):
    user = create_user(db, username="widget_user")
    other = create_user(db, username="viewer")
    track_top = Track(
        title="Midnight Phonk",
        artist="Artist A",
        duration=200,
        genre="phonk",
        cover_url="/cover_files/a.jpg",
    )
    track_second = Track(
        title="Second Song",
        artist="Artist B",
        duration=180,
        genre="rock",
    )
    db.add_all([track_top, track_second])
    db.flush()

    liked = Playlist(name="Понравившиеся", owner_id=user.id, is_public=False, is_liked=True)
    db.add(liked)
    db.flush()
    db.execute(playlist_tracks.insert().values(playlist_id=liked.id, track_id=track_top.id, position=0))
    db.execute(playlist_tracks.insert().values(playlist_id=liked.id, track_id=track_second.id, position=1))

    db.execute(user_track_plays.insert().values(user_id=user.id, track_id=track_top.id, play_count=4))
    db.execute(user_track_plays.insert().values(user_id=user.id, track_id=track_second.id, play_count=1))
    db.execute(user_play_events.insert().values(user_id=user.id, track_id=track_top.id, completion=0.9))
    db.commit()

    headers = auth_headers(client, "widget_user")
    bad = client.put(
        "/api/users/me/profile",
        headers=headers,
        json={"profile_widgets": ["listening_time", "not_a_widget"]},
    )
    assert bad.status_code == 422

    updated = client.put(
        "/api/users/me/profile",
        headers=headers,
        json={
            "profile_widgets": [
                "listening_time",
                "member_since",
                "liked_tracks_count",
                "listening_time",
                "favorite_track",
                "favorite_artist",
                "favorite_genre",
            ]
        },
    )
    assert updated.status_code == 200
    assert updated.json()["profile_widgets"] == [
        "listening_time",
        "member_since",
        "liked_tracks_count",
        "favorite_track",
        "favorite_artist",
        "favorite_genre",
    ]

    public = client.get("/api/users/profiles/widget_user", headers=auth_headers(client, "viewer"))
    assert public.status_code == 200
    body = public.json()
    assert body["profile_widgets"] == [
        "listening_time",
        "member_since",
        "liked_tracks_count",
        "favorite_track",
        "favorite_artist",
        "favorite_genre",
    ]
    data = body["widgets_data"]
    assert data["listening_time_seconds"] == 980
    assert data["liked_tracks_count"] == 2
    assert data["member_since"]
    assert data["favorite_track"]["id"] == track_top.id
    assert data["favorite_track"]["play_count"] == 4
    assert data["favorite_artist"]["name"] == "Artist A"
    assert data["favorite_artist"]["play_count"] == 4
    assert data["favorite_genre"]["key"] == "phonk"
    assert data["favorite_genre"]["label"] == "Фонк"
    assert other.id != user.id


def test_user_can_hide_playlists_and_likes(client, db):
    user = create_user(db, username="private_user")
    create_user(db, username="other_viewer")
    track = Track(title="Track 1", artist="Artist 1", duration=150)
    db.add(track)
    db.flush()
    public_playlist = Playlist(name="My List", owner_id=user.id, is_public=True)
    liked_playlist = Playlist(name="Понравившиеся", owner_id=user.id, is_public=False, is_liked=True)
    db.add_all([public_playlist, liked_playlist])
    db.flush()
    db.execute(playlist_tracks.insert().values(playlist_id=liked_playlist.id, track_id=track.id, position=0))
    db.commit()

    headers = auth_headers(client, "private_user")
    hidden = client.put(
        "/api/users/me/profile",
        headers=headers,
        json={"profile_show_likes": False, "profile_show_playlists": False},
    )
    assert hidden.status_code == 200
    assert hidden.json()["profile_show_likes"] is False
    assert hidden.json()["profile_show_playlists"] is False

    view_hidden = client.get("/api/users/profiles/private_user", headers=auth_headers(client, "other_viewer"))
    assert view_hidden.status_code == 200
    body_hidden = view_hidden.json()
    assert body_hidden["profile_show_likes"] is False
    assert body_hidden["profile_show_playlists"] is False
    assert body_hidden["playlists"] == []
    assert body_hidden["liked_tracks"] == []
    assert body_hidden["stats"]["public_playlists"] == 0
    assert body_hidden["stats"]["liked_tracks"] == 0

    shown = client.put(
        "/api/users/me/profile",
        headers=headers,
        json={"profile_show_likes": True, "profile_show_playlists": True},
    )
    assert shown.status_code == 200

    view_shown = client.get("/api/users/profiles/private_user", headers=auth_headers(client, "other_viewer"))
    assert view_shown.status_code == 200
    body_shown = view_shown.json()
    assert len(body_shown["playlists"]) == 1
    assert len(body_shown["liked_tracks"]) == 1
    assert body_shown["stats"]["public_playlists"] == 1
    assert body_shown["stats"]["liked_tracks"] == 1


def test_user_can_hide_individual_playlists(client, db):
    user = create_user(db, username="selective_user")
    create_user(db, username="guest_viewer")
    first = Playlist(name="Public List", owner_id=user.id, is_public=True)
    second = Playlist(name="Secret List", owner_id=user.id, is_public=True)
    db.add_all([first, second])
    db.commit()

    headers = auth_headers(client, "selective_user")
    toggle = client.put(f"/api/playlists/{second.id}", headers=headers, json={"is_public": False})
    assert toggle.status_code == 200
    assert toggle.json()["is_public"] is False

    as_viewer = client.get("/api/users/profiles/selective_user", headers=auth_headers(client, "guest_viewer"))
    assert as_viewer.status_code == 200
    viewer_body = as_viewer.json()
    assert [p["name"] for p in viewer_body["playlists"]] == ["Public List"]
    assert viewer_body["owner_playlists"] == []
    assert viewer_body["stats"]["public_playlists"] == 1

    as_owner = client.get("/api/users/profiles/selective_user", headers=headers)
    assert as_owner.status_code == 200
    owner_body = as_owner.json()
    assert [p["name"] for p in owner_body["playlists"]] == ["Public List"]
    assert owner_body["stats"]["public_playlists"] == 1
    owner_map = {p["name"]: p["is_public"] for p in owner_body["owner_playlists"]}
    assert owner_map == {"Public List": True, "Secret List": False}


def test_playlist_summary_returns_up_to_four_unique_track_cover_urls(client, db):
    user = create_user(db, username="collage_user")
    t1 = Track(title="T1", artist="A", duration=100, cover_url="/cover_files/1.jpg")
    t2 = Track(title="T2", artist="A", duration=100, cover_url="/cover_files/1.jpg")
    t3 = Track(title="T3", artist="A", duration=100, cover_url="/cover_files/2.jpg")
    t4 = Track(title="T4", artist="A", duration=100, cover_url="/cover_files/3.jpg")
    t5 = Track(title="T5", artist="A", duration=100, cover_url="/cover_files/4.jpg")
    t6 = Track(title="T6", artist="A", duration=100, cover_url="/cover_files/5.jpg")
    db.add_all([t1, t2, t3, t4, t5, t6])
    db.flush()

    collage = Playlist(name="Collage", owner_id=user.id, is_public=True)
    custom = Playlist(name="Custom", owner_id=user.id, is_public=True, cover_url="/cover_files/custom.jpg")
    db.add_all([collage, custom])
    db.flush()
    for pos, track in enumerate([t1, t2, t3, t4, t5, t6]):
        db.execute(playlist_tracks.insert().values(playlist_id=collage.id, track_id=track.id, position=pos))
    db.execute(playlist_tracks.insert().values(playlist_id=custom.id, track_id=t1.id, position=0))
    db.commit()

    headers = auth_headers(client, "collage_user")
    mine = client.get("/api/playlists/me", headers=headers)
    assert mine.status_code == 200
    by_name = {item["name"]: item for item in mine.json()}
    assert by_name["Collage"]["cover_urls"] == [
        "/cover_files/1.jpg",
        "/cover_files/2.jpg",
        "/cover_files/3.jpg",
        "/cover_files/4.jpg",
    ]
    assert by_name["Custom"]["cover_urls"] == []

    profile = client.get("/api/users/profiles/collage_user", headers=headers)
    assert profile.status_code == 200
    prof_by_name = {item["name"]: item for item in profile.json()["playlists"]}
    assert prof_by_name["Collage"]["cover_urls"] == [
        "/cover_files/1.jpg",
        "/cover_files/2.jpg",
        "/cover_files/3.jpg",
        "/cover_files/4.jpg",
    ]
    assert prof_by_name["Custom"]["cover_urls"] == []


def test_profile_favorite_artist_uses_artist_photo_over_track_cover(client, db, monkeypatch):
    from app.routers import users as users_router

    user = create_user(db, username="photo_user")
    track = Track(
        title="Hit Song",
        artist="Photo Artist",
        duration=200,
        cover_url="/cover_files/track-cover.jpg",
    )
    db.add(track)
    db.flush()
    db.execute(user_track_plays.insert().values(user_id=user.id, track_id=track.id, play_count=5))
    db.commit()

    async def fake_cover(name):
        assert name == "Photo Artist"
        return "http://img/photo-artist.jpg"

    monkeypatch.setattr(users_router.ytdlp, "ytmusic_artist_cover", fake_cover)

    response = client.get("/api/users/profiles/photo_user", headers=auth_headers(client, "photo_user"))
    assert response.status_code == 200
    data = response.json()["widgets_data"]
    assert data["favorite_track"]["cover_url"] == "/cover_files/track-cover.jpg"
    assert data["favorite_artist"]["name"] == "Photo Artist"
    assert data["favorite_artist"]["cover_url"] == "http://img/photo-artist.jpg"


def test_profile_favorite_artist_from_preferences_gets_artist_photo(client, db, monkeypatch):
    from app.routers import users as users_router

    user = create_user(db, username="pref_user")
    user.preferred_artists = ["Preferred Artist"]
    db.commit()

    async def fake_cover(name):
        assert name == "Preferred Artist"
        return "http://img/preferred-artist.jpg"

    monkeypatch.setattr(users_router.ytdlp, "ytmusic_artist_cover", fake_cover)

    response = client.get("/api/users/profiles/pref_user", headers=auth_headers(client, "pref_user"))
    assert response.status_code == 200
    fav = response.json()["widgets_data"]["favorite_artist"]
    assert fav["name"] == "Preferred Artist"
    assert fav["play_count"] == 0
    assert fav["cover_url"] == "http://img/preferred-artist.jpg"


def test_profile_favorite_artist_falls_back_to_track_cover(client, db, monkeypatch):
    from app.routers import users as users_router

    user = create_user(db, username="fallback_user")
    track = Track(
        title="Only Song",
        artist="Fallback Artist",
        duration=180,
        cover_url="/cover_files/fallback-track.jpg",
    )
    db.add(track)
    db.flush()
    db.execute(user_track_plays.insert().values(user_id=user.id, track_id=track.id, play_count=3))
    db.commit()

    async def fake_cover(name):
        return None

    monkeypatch.setattr(users_router.ytdlp, "ytmusic_artist_cover", fake_cover)

    response = client.get("/api/users/profiles/fallback_user", headers=auth_headers(client, "fallback_user"))
    assert response.status_code == 200
    fav = response.json()["widgets_data"]["favorite_artist"]
    assert fav["cover_url"] == "/cover_files/fallback-track.jpg"
