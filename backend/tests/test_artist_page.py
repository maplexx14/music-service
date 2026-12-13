"""Страница исполнителя и порядок секций в поиске.

Регрессии, ради которых написано:
1. У исполнителя не было своей страницы — имя в списке треков было мёртвым
   текстом, посмотреть «всё этого артиста» было негде.
2. Строка исполнителя коллаборации («A, B», «A feat. B») — это несколько
   артистов, у каждого должна быть своя страница, а не одна общая на строку.
3. Выдача поиска склеивала источники round-robin, из-за чего порядок
   «плейлисты → медиатека → ytmusic → soundcloud» выразить было нельзя.
4. Один артист приходил из источников в двух алфавитах («Zemfira» из
   SoundCloud, «Земфира» из YouTube Music) — поиск показывал две карточки, и
   каталог артиста делился между двумя страницами.
"""
import pytest

from app.artist_utils import names_whole_artist, query_names_artist, same_artist, split_artists
from app.routers.aggregate import dedup_sequential
from app.routers.artists import _by_this_artist
from app.schemas import ExternalTrackResponse


def ext(
    title: str,
    artist: str,
    source: str = "ytmusic",
    explicit: bool = False,
) -> ExternalTrackResponse:
    return ExternalTrackResponse(
        id=f"{source}:{title}",
        source=source,
        external_id=title,
        title=title,
        artist=artist,
        duration=100,
        stream_url="http://x/stream",
        is_explicit=explicit,
    )


class TestSameArtist:
    """Одно имя в двух алфавитах — один артист."""

    def test_matches_across_scripts(self):
        assert same_artist("Земфира", "Zemfira")
        assert same_artist("Кино", "Kino")
        assert same_artist("Ленинград", "Leningrad")

    def test_matches_across_romanization_schemes(self):
        # Транскрибируют кто во что горазд: й/ы → y или i, я → ya или ia,
        # удвоение по вкусу. Для сравнения имён эта разница ничего не значит.
        assert same_artist("Каспийский Груз", "Kaspiyskiy Gruz")
        assert same_artist("Мумий Тролль", "Mumiy Troll")
        assert same_artist("Пошлая Молли", "Poshlaya Molly")
        assert same_artist("Пошлая Молли", "Poshlaia Molli")
        assert same_artist("Юлия", "Julia")
        assert same_artist("Макс Корж", "Max Korzh")

    def test_keeps_different_artists_apart(self):
        # Огрубление одностороннее: не схлопнуть два написания не страшно,
        # схлопнуть двух разных артистов — страшно.
        assert not same_artist("Жанна", "Анна")
        assert not same_artist("Mia", "Ma")
        assert not same_artist("Кино", "Кипелов")
        assert not same_artist("Cara", "Kara")
        assert not same_artist("", "Zemfira")


class TestQueryNamesArtist:
    def test_query_matches_artist_in_other_script(self):
        # Иначе страница «Zemfira» не получила бы каталог YouTube Music:
        # ytdlp сверяет с запросом каноническое имя, а оно кириллицей.
        assert query_names_artist("Zemfira", "Земфира")
        assert query_names_artist("Земфира", "Zemfira")
        assert not query_names_artist("Zemfira", "Земляне")


class TestNamesWholeArtist:
    def test_collection_name_is_not_completed_to_another_artist(self):
        # Прод, 2026-10-10: ник SoundCloud «who» открывал каталог The Who.
        assert not names_whole_artist("who", "The Who")
        assert names_whole_artist("The Who", "The Who")

    def test_featuring_and_spelling_still_match(self):
        assert names_whole_artist("Bones", "Xavier Wulf, Bones")
        assert names_whole_artist("фортуна⋆812", "FORTUNA 812")
        assert names_whole_artist("madk1d + тёмный принц", "madk1d, тёмный принц")


class TestSplitArtists:
    def test_splits_collaborations(self):
        assert split_artists("Linkin Park, Jay-Z") == ["Linkin Park", "Jay-Z"]
        assert split_artists("The Weeknd feat. Daft Punk") == ["The Weeknd", "Daft Punk"]
        assert split_artists("Skrillex x Diplo") == ["Skrillex", "Diplo"]
        assert split_artists("Simon & Garfunkel") == ["Simon", "Garfunkel"]

    def test_keeps_slash_and_hyphen_names(self):
        # «/» разделителем не считается: это часть имени, а не склейка.
        assert split_artists("AC/DC") == ["AC/DC"]
        assert split_artists("Blink-182") == ["Blink-182"]

    def test_feat_dot_does_not_leak_into_name(self):
        # Точка в «feat.» съедается: иначе второе имя было бы «. Daft Punk».
        assert split_artists("A feat. B") == ["A", "B"]
        assert split_artists("A ft B") == ["A", "B"]

    def test_x_inside_word_is_not_a_separator(self):
        assert split_artists("Xzibit") == ["Xzibit"]

    def test_dedups_and_handles_empty(self):
        assert split_artists("Drake, drake") == ["Drake"]
        assert split_artists("") == []
        # Из одних разделителей ничего осмысленного не выйдет — но и падать
        # нельзя: у трека всегда должен быть хотя бы один исполнитель.
        assert split_artists("Nirvana") == ["Nirvana"]


class TestDedupSequential:
    def test_preserves_order_unlike_round_robin(self):
        # Порядок блоков — это и есть смысл функции: секции в выдаче идут
        # фиксированно, перемешивать источники нельзя.
        tracks = [ext("a", "X"), ext("b", "X"), ext("c", "X")]
        assert [t.title for t in dedup_sequential(tracks)] == ["a", "b", "c"]

    def test_drops_duplicates_across_calls_via_seen(self):
        seen: set = set()
        first = dedup_sequential([ext("Numb", "Linkin Park")], 0, seen)
        second = dedup_sequential(
            [ext("Numb", "Linkin Park", "soundcloud"), ext("Faint", "Linkin Park", "soundcloud")],
            0,
            seen,
        )
        assert [t.title for t in first] == ["Numb"]
        # «Numb» уже показан в первой секции — во второй его быть не должно.
        assert [t.title for t in second] == ["Faint"]

    def test_respects_limit(self):
        tracks = [ext(str(i), "X") for i in range(10)]
        assert len(dedup_sequential(tracks, limit=3)) == 3

    def test_limit_zero_means_unlimited(self):
        tracks = [ext(str(i), "X") for i in range(10)]
        assert len(dedup_sequential(tracks, limit=0)) == 10


class TestByThisArtist:
    def test_keeps_tracks_of_the_artist(self):
        assert _by_this_artist(ext("Numb", "Linkin Park"), "Linkin Park")
        # Коллаборация: искомый артист — одна из частей строки.
        assert _by_this_artist(ext("Numb/Encore", "Linkin Park, Jay-Z"), "Jay-Z")

    def test_rejects_covers_and_unrelated_matches(self):
        # SoundCloud ищет по всему тексту: на «Nirvana» он отдаёт каверы чужих
        # исполнителей — на странице артиста им не место.
        assert not _by_this_artist(ext("Smells Like Teen Spirit", "Some Coverband"), "Nirvana")
        assert not _by_this_artist(ext("Nirvana", "Sam Smith"), "Nirvana")


class TestArtistEndpoint:
    """Эндпоинт целиком: БД настоящая, внешние источники замоканы."""

    @pytest.fixture(autouse=True)
    def _stub_providers(self, monkeypatch):
        from app.routers import artists as artists_router

        async def fake_profile(request, name, limit=60):
            return {
                "name": "Linkin Park",
                "cover_url": "http://img/lp.jpg",
                "tracks": [ext("Faint", "Linkin Park"), ext("Numb", "Linkin Park")],
            }

        async def fake_sc(request, q, limit=20):
            return [
                ext("In The End", "Linkin Park", "soundcloud"),
                ext("Numb", "Linkin Park", "soundcloud"),   # дубль ytmusic
                ext("Numb (cover)", "Coverband", "soundcloud"),  # чужой
            ]

        monkeypatch.setattr(artists_router.ytdlp, "ytmusic_artist_profile", fake_profile)
        monkeypatch.setattr(artists_router.soundcloud, "search_soundcloud", fake_sc)

    def test_orders_library_then_ytmusic_then_soundcloud(self, client, db, member_headers):
        from app.models import Track

        db.add(Track(title="Papercut", artist="Linkin Park", duration=185, source="local"))
        db.commit()

        r = client.get("/api/artists", params={"name": "Linkin Park"}, headers=member_headers)
        assert r.status_code == 200
        data = r.json()

        assert data["name"] == "Linkin Park"
        assert data["cover_url"] == "http://img/lp.jpg"
        # Библиотека — отдельным списком (у этих треков числовой id).
        assert [t["title"] for t in data["tracks"]] == ["Papercut"]
        # Внешние: сначала каталог YouTube Music, затем SoundCloud.
        assert [t["title"] for t in data["external"]] == ["Faint", "Numb", "In The End"]

    def test_library_track_wins_over_external_duplicate(self, client, db, member_headers):
        from app.models import Track

        db.add(Track(title="Numb", artist="Linkin Park", duration=185, source="local"))
        db.commit()

        data = client.get("/api/artists", params={"name": "Linkin Park"}, headers=member_headers).json()
        assert [t["title"] for t in data["tracks"]] == ["Numb"]
        # «Numb» уже есть в медиатеке — внешней копии в списке быть не должно.
        assert "Numb" not in [t["title"] for t in data["external"]]

    def test_survives_provider_failure(self, client, db, monkeypatch, member_headers):
        from app.models import Track
        from app.routers import artists as artists_router

        async def boom(*a, **kw):
            raise RuntimeError("provider down")

        monkeypatch.setattr(artists_router.ytdlp, "ytmusic_artist_profile", boom)
        monkeypatch.setattr(artists_router.soundcloud, "search_soundcloud", boom)

        db.add(Track(title="Papercut", artist="Linkin Park", duration=185, source="local"))
        db.commit()

        r = client.get("/api/artists", params={"name": "Linkin Park"}, headers=member_headers)
        # Страница обязана открыться на одной библиотеке.
        assert r.status_code == 200
        assert [t["title"] for t in r.json()["tracks"]] == ["Papercut"]
        assert r.json()["external"] == []

    def test_finds_artist_inside_collaboration_string(self, client, db, member_headers):
        from app.models import Track

        db.add(Track(title="Numb/Encore", artist="Linkin Park, Jay-Z", duration=200, source="local"))
        db.commit()

        data = client.get("/api/artists", params={"name": "Jay-Z"}, headers=member_headers).json()
        # Трек записан склеенной строкой — на странице Jay-Z он тоже должен быть.
        assert [t["title"] for t in data["tracks"]] == ["Numb/Encore"]

    def test_short_name_does_not_collect_substring_matches(self, client, db, member_headers):
        # Регрессия «ST»: ilike '%st%' собирал на страницу чужие треки.
        from app.models import Track

        for title, artist in [
            ("Плохая", "ST"),
            ("Вместе", "ST, Guf"),
            ("Toxicity", "System Of A Down"),
            ("Shape of My Heart", "Sting"),
            ("Los Ageless", "St. Vincent"),
        ]:
            db.add(Track(title=title, artist=artist, duration=200, source="local"))
        db.commit()

        data = client.get("/api/artists", params={"name": "ST"}, headers=member_headers).json()
        assert [t["title"] for t in data["tracks"]] == ["Плохая", "Вместе"]

    def test_finds_artist_in_string_without_separators(self, client, db, member_headers):
        from app.models import Track

        db.add(Track(title="Хочешь", artist="Земфира и друзья", duration=200, source="local"))
        db.add(Track(title="Чужой", artist="Земфирыч", duration=200, source="local"))
        db.commit()

        data = client.get("/api/artists", params={"name": "Земфира"}, headers=member_headers).json()
        # «и» не разделитель, но имя — целое слово строки; подстрока «Земфирыч» — нет.
        assert [t["title"] for t in data["tracks"]] == ["Хочешь"]


class TestArtistPageCensorship:
    """Цензура на странице исполнителя — регрессия «CUPSIZE — Клей».

    Поиск (/search/external/grouped) уже замещал подозрительные ytmusic-треки
    записями из SoundCloud, а страница артиста собиралась без этой обработки —
    и играла цензурные версии. Подозрительные — оба вида: явные clean-редакции
    и explicit (YTM отдаёт цензурный звук и под флагом).
    """

    @pytest.fixture
    def providers(self, monkeypatch):
        """Подменяет ytmusic-профиль и SC-поиск; возвращает сеттер."""
        from app.routers import artists as artists_router

        state = {}

        async def fake_profile(request, name, limit=60):
            return {
                "name": name,
                "cover_url": None,
                "tracks": state.get("yt", []),
                "albums": [],
            }

        async def fake_sc(request, q, limit=20):
            return state.get("sc", [])

        monkeypatch.setattr(artists_router.ytdlp, "ytmusic_artist_profile", fake_profile)
        monkeypatch.setattr(artists_router.soundcloud, "search_soundcloud", fake_sc)

        def setup(yt, sc):
            state["yt"] = yt
            state["sc"] = sc

        return setup

    def test_replaces_explicit_with_soundcloud_equivalent(self, client, db, providers, member_headers):
        providers(
            yt=[ext("Клей", "CUPSIZE", explicit=True)],
            sc=[ext("Клей", "CUPSIZE", "soundcloud")],
        )

        external = client.get("/api/artists", params={"name": "CUPSIZE"}, headers=member_headers).json()["external"]

        # На том же месте выдачи — источник сменился, бейдж E сохранён.
        assert [(t["title"], t["source"], t["is_explicit"]) for t in external] == [
            ("Клей", "soundcloud", True)
        ]

    def test_replaces_clean_marker_with_soundcloud_equivalent(self, client, db, providers, member_headers):
        providers(
            yt=[ext("Song (Clean)", "A"), ext("Other", "A")],
            sc=[ext("Song", "A", "soundcloud")],
        )

        external = client.get("/api/artists", params={"name": "A"}, headers=member_headers).json()["external"]

        assert [(t["title"], t["source"]) for t in external] == [
            ("Song", "soundcloud"),
            ("Other", "ytmusic"),
        ]

    def test_keeps_suspect_track_without_soundcloud_equivalent(self, client, db, providers, member_headers):
        providers(
            yt=[ext("Loud", "A", explicit=True)],
            sc=[ext("Different", "A", "soundcloud")],
        )

        external = client.get("/api/artists", params={"name": "A"}, headers=member_headers).json()["external"]

        # Лучше цензурный трек, чем дырка в дискографии.
        assert [(t["title"], t["source"]) for t in external] == [
            ("Loud", "ytmusic"),
            ("Different", "soundcloud"),
        ]

    def test_collapses_two_editions_of_same_track(self, client, db, providers, member_headers):
        providers(
            yt=[ext("Song (Clean)", "A"), ext("Song", "A", explicit=True)],
            sc=[],
        )

        external = client.get("/api/artists", params={"name": "A"}, headers=member_headers).json()["external"]

        # «Song» и «Song (Clean)» — одна запись: explicit-версия побеждает.
        assert [t["title"] for t in external] == ["Song"]

    def test_replacement_does_not_duplicate_in_soundcloud_tail(self, client, db, providers, member_headers):
        providers(
            yt=[ext("Song", "A", explicit=True)],
            sc=[ext("Song", "A", "soundcloud"), ext("Another", "A", "soundcloud")],
        )

        external = client.get("/api/artists", params={"name": "A"}, headers=member_headers).json()["external"]

        # Замещённый трек влит в ytmusic-часть — вторым разом в SC-хвосте не был.
        assert [(t["title"], t["source"]) for t in external] == [
            ("Song", "soundcloud"),
            ("Another", "soundcloud"),
        ]

    def test_plain_track_stays_on_ytmusic(self, client, db, providers, member_headers):
        providers(
            yt=[ext("Quiet", "A")],
            sc=[ext("Quiet", "A", "soundcloud")],
        )

        external = client.get("/api/artists", params={"name": "A"}, headers=member_headers).json()["external"]

        # Без признаков цензуры порядок источников прежний: ytmusic бьёт SC.
        assert [(t["title"], t["source"]) for t in external] == [("Quiet", "ytmusic")]


class TestCrossScriptArtist:
    """Один артист в двух алфавитах — одна карточка и один каталог.

    Источники пишут имя каждый по-своему: в медиатеку трек приехал из
    SoundCloud как «Zemfira», YouTube Music зовёт её «Земфира».
    """

    @pytest.fixture
    def yt_cards(self, monkeypatch):
        """Подменяет карточки артистов из YouTube Music; возвращает сеттер."""
        from app.routers import artists as artists_router

        def setup(cards):
            async def fake_cards(q, limit=6):
                return cards

            monkeypatch.setattr(
                artists_router.ytdlp, "search_ytmusic_artist_cards", fake_cards
            )

        return setup

    def test_search_returns_one_card_with_ytmusic_name(self, client, db, yt_cards):
        from app.models import Track

        db.add(Track(title="Искала", artist="Zemfira", duration=200, source="local"))
        db.commit()
        yt_cards([{"name": "Земфира", "cover_url": "http://img/z.jpg"}])

        cards = client.get("/api/artists/search", params={"q": "Zemfira"}).json()

        assert len(cards) == 1
        # Имя — каноническое из YouTube Music, а не как назвал источник импорта.
        assert cards[0]["name"] == "Земфира"
        # Схлопнули в карточку из медиатеки — пометка обязана уцелеть.
        assert cards[0]["in_library"] is True

    def test_search_finds_library_artist_typed_in_other_script(self, client, db, yt_cards):
        from app.models import Track

        db.add(Track(title="Искала", artist="Zemfira", duration=200, source="local"))
        db.commit()
        yt_cards([])

        cards = client.get("/api/artists/search", params={"q": "Земфира"}).json()

        # ilike по «Земфира» латинскую строку не находит — артист опознан по
        # транслитерации, иначе «в медиатеке» зависело бы от раскладки.
        assert [(c["name"], c["in_library"]) for c in cards] == [("Zemfira", True)]

    def test_page_collects_library_tracks_under_both_spellings(
        self, client, db, monkeypatch, yt_cards
    , member_headers):
        from app.models import Track
        from app.routers import artists as artists_router

        async def fake_profile(request, name, limit=60):
            return {"name": "Земфира", "cover_url": None, "tracks": []}

        async def fake_sc(request, q, limit=20):
            return []

        monkeypatch.setattr(artists_router.ytdlp, "ytmusic_artist_profile", fake_profile)
        monkeypatch.setattr(artists_router.soundcloud, "search_soundcloud", fake_sc)

        db.add(Track(title="Искала", artist="Zemfira", duration=200, source="local"))
        db.add(Track(title="Ромашки", artist="Земфира", duration=210, source="local"))
        db.commit()

        data = client.get("/api/artists", params={"name": "Земфира"}, headers=member_headers).json()

        # Каталог артиста не должен делиться между двумя написаниями.
        assert sorted(t["title"] for t in data["tracks"]) == ["Искала", "Ромашки"]


class TestArtistSearchPhotos:
    """Карточки артистов в поиске показывают реальное фото со страницы артиста."""

    @pytest.fixture
    def yt_cards(self, monkeypatch):
        from app.routers import artists as artists_router

        def setup(cards):
            async def fake_cards(q, limit=6):
                return cards

            monkeypatch.setattr(
                artists_router.ytdlp, "search_ytmusic_artist_cards", fake_cards
            )

        return setup

    def test_replaces_track_cover_with_artist_photo_from_search(self, client, db, yt_cards):
        from app.models import Track

        db.add(
            Track(
                title="Искала",
                artist="Zemfira",
                duration=200,
                source="local",
                cover_url="/cover_files/track-cover.jpg",
            )
        )
        db.commit()
        yt_cards([{"name": "Земфира", "cover_url": "http://img/zemfira-artist.jpg"}])

        cards = client.get("/api/artists/search", params={"q": "Zemfira"}).json()

        assert len(cards) == 1
        assert cards[0]["name"] == "Земфира"
        assert cards[0]["in_library"] is True
        assert cards[0]["cover_url"] == "http://img/zemfira-artist.jpg"

    def test_fetches_artist_photo_for_local_artist_missing_in_yt_cards(
        self, client, db, monkeypatch, yt_cards
    ):
        from app.models import Track
        from app.routers import artists as artists_router

        db.add(
            Track(
                title="Numb",
                artist="Linkin Park",
                duration=185,
                source="local",
                cover_url="/cover_files/track-cover.jpg",
            )
        )
        db.commit()
        yt_cards([])

        seen = []

        async def fake_cover(name):
            seen.append(name)
            return "http://img/lp-artist.jpg"

        monkeypatch.setattr(artists_router.ytdlp, "ytmusic_artist_cover", fake_cover)

        cards = client.get("/api/artists/search", params={"q": "Linkin Park"}).json()

        assert seen == ["Linkin Park"]
        assert len(cards) == 1
        assert cards[0]["cover_url"] == "http://img/lp-artist.jpg"

    def test_enriches_local_artists_even_when_limit_is_filled(
        self, client, db, yt_cards
    ):
        from app.models import Track

        db.add(
            Track(
                title="One",
                artist="Alpha Band",
                duration=180,
                source="local",
                cover_url="/cover_files/alpha-track.jpg",
            )
        )
        db.commit()
        yt_cards([{"name": "Alpha Band", "cover_url": "http://img/alpha-artist.jpg"}])

        cards = client.get(
            "/api/artists/search", params={"q": "Alpha", "limit": 1}
        ).json()

        assert len(cards) == 1
        assert cards[0]["in_library"] is True
        assert cards[0]["cover_url"] == "http://img/alpha-artist.jpg"

    def test_falls_back_to_track_cover_when_no_artist_photo(
        self, client, db, yt_cards
    ):
        from app.models import Track

        db.add(
            Track(
                title="Track",
                artist="Rare Artist",
                duration=180,
                source="local",
                cover_url="/cover_files/rare-track.jpg",
            )
        )
        db.commit()
        yt_cards([])

        cards = client.get("/api/artists/search", params={"q": "Rare Artist"}).json()

        assert len(cards) == 1
        assert cards[0]["cover_url"] == "/cover_files/rare-track.jpg"


@pytest.mark.real_external_pools
class TestYtmusicArtistCover:
    def test_cross_script_match_and_cache(self, monkeypatch):
        import asyncio
        from app.routers import ytdlp

        calls = []
        cache = {}

        class FakeYTMusic:
            def search(self, query, filter=None, limit=5):
                calls.append((query, filter, limit))
                return [
                    {
                        "artist": "Земфира",
                        "thumbnails": [{"url": "https://lh3.googleusercontent.com/z=w120-h120"}],
                    }
                ]

        async def fake_get_cache(key):
            return cache.get(key)

        async def fake_set_cache(key, value, expire=None):
            cache[key] = value

        monkeypatch.setattr(ytdlp, "_ytmusic", FakeYTMusic())
        monkeypatch.setattr(ytdlp, "get_cache_async", fake_get_cache)
        monkeypatch.setattr(ytdlp, "set_cache_async", fake_set_cache)

        first = asyncio.run(ytdlp.ytmusic_artist_cover("Zemfira"))
        second = asyncio.run(ytdlp.ytmusic_artist_cover("Земфира"))

        assert first and "googleusercontent.com" in first
        assert second == first
        assert len(calls) == 1

    def test_short_name_does_not_partial_match(self, monkeypatch):
        import asyncio
        from app.routers import ytdlp

        cache = {}

        class FakeYTMusic:
            def search(self, query, filter=None, limit=5):
                return [
                    {
                        "artist": "St. Vincent",
                        "thumbnails": [{"url": "https://lh3.googleusercontent.com/sv=w120-h120"}],
                    }
                ]

        async def fake_get_cache(key):
            return cache.get(key)

        async def fake_set_cache(key, value, expire=None):
            cache[key] = value

        monkeypatch.setattr(ytdlp, "_ytmusic", FakeYTMusic())
        monkeypatch.setattr(ytdlp, "get_cache_async", fake_get_cache)
        monkeypatch.setattr(ytdlp, "set_cache_async", fake_set_cache)

        result = asyncio.run(ytdlp.ytmusic_artist_cover("ST"))

        assert result is None

    def test_does_not_cache_on_provider_exception(self, monkeypatch):
        import asyncio
        from app.routers import ytdlp

        cached_writes = []

        class FailingYTMusic:
            def search(self, query, filter=None, limit=5):
                raise RuntimeError("boom")

        async def fake_get_cache(key):
            return None

        async def fake_set_cache(key, value, expire=None):
            cached_writes.append((key, value, expire))

        monkeypatch.setattr(ytdlp, "_ytmusic", FailingYTMusic())
        monkeypatch.setattr(ytdlp, "get_cache_async", fake_get_cache)
        monkeypatch.setattr(ytdlp, "set_cache_async", fake_set_cache)

        result = asyncio.run(ytdlp.ytmusic_artist_cover("Linkin Park"))

        assert result is None
        assert cached_writes == []
