"""Импорт треков и плейлистов из внешних сервисов (SoundCloud, Yandex Music, Spotify, Deezer).

Разбирает ссылку, делает каждый трек играбельным и складывает в новый плейлист
пользователя:

* SoundCloud — материализуем нативно (свой стрим-движок, см. soundcloud.py).
* Yandex Music — метаданные из yandex_music.py (анонимный API без токена,
  либо API по токену, если он задан), с фолбэком на yt-dlp; аудио
  подбирается матчингом в YouTube Music. Ссылка на профиль импортирует
  «Мне нравится» и плейлисты владельца — каждую коллекцию отдельным плейлистом.
* Spotify — метаданные из spotify.py (страница встроенного плеера без ключей,
  либо Web API, если ключи заданы): аудио закрыто DRM, поэтому каждый трек
  тоже подбирается матчингом в YouTube Music.
* Deezer — метаданные из публичного api.deezer.com (deezer_links.py), аудио
  тем же матчингом в YouTube Music.

Кроме импорта в плейлист, ссылку можно просто послушать (GET /listen): те же
метаданные и матчинг, но без записи в БД — страница ссылки на фронте.

Ключи и токены нигде не обязательны — они лишь снимают ограничения (длинные
плейлисты в Spotify, приватные коллекции в Yandex).
"""

import asyncio
import hashlib
import json
import logging
import os
import re
import time
from typing import Awaitable, Callable, List, Optional, Tuple
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, Response, UploadFile
from sqlalchemy import insert
from sqlalchemy.orm import Session

from app import deezer_links
from app.identifiers import UUIDString
from app.artist_utils import split_title_artist
from app.cache import get_cache_async, redis_client, set_cache, set_cache_async
from app.database import get_db
from app.dependencies import get_current_active_user
from app.models import Playlist, playlist_tracks
from app.recommendation_cache import (
    invalidate_flow_ready,
    invalidate_recommendation_cache,
    mark_flow_signal,
)
from app.routers import flow, soundcloud, spotify, ytdlp
from app.routers.tracks import add_tracks_to_favorites, get_or_create_external_track
from app.recommendation_telemetry import link_materialized_deliveries
from app.schemas import (
    ExternalTrackImport,
    ImportPreviewCollection,
    ImportPreviewResponse,
    ImportPreviewTrack,
    ImportRequest,
    ImportResult,
    LinkListenResponse,
    ExternalTrackResponse,
    PlaylistResponse,
)

logger = logging.getLogger(__name__)

# Пытаемся импортировать нативный клиент Yandex Music
try:
    from app.routers import yandex_music as yandex_music_native
    HAS_YANDEX_MUSIC_NATIVE = True
except ImportError:
    HAS_YANDEX_MUSIC_NATIVE = False
    logger.warning("Нативный клиент Yandex Music недоступен")

router = APIRouter()

# Safety ceiling; providers are paged until exhaustion below this high bound.
_MAX_TRACKS = 10_000
# Одновременных резолвов/матчей — чтобы большой плейлист не завалил yt-dlp/ytmusic.
_CONCURRENCY = 8

# Кэш подбора: id трека в источнике → найденный в YouTube Music трек. Поиск —
# самая дорогая часть импорта (~0.6 с на трек), а популярные треки импортируют
# многие юзеры и повторно. Промах живёт сутки: каталог ytmusic пополняется.
_MATCH_TTL = 30 * 24 * 3600
_MATCH_MISS_TTL = 24 * 3600

# Прогресс импорта для окна на фронте (GET /progress/{import_id}). Импорт идёт
# одним запросом, окно опрашивает этот ключ параллельно.
_PROGRESS_TTL = 3600
_PROGRESS_EVERY = 0.5  # не чаще раза в полсекунды — Redis на каждый трек не дёргаем
# Импорт, не обновлявший прогресс дольше этого, считаем оборванным: живой пишет
# хотя бы раз на трек, а рестарт бэкенда убивает импорт молча, без stage=error.
_STALL_AFTER = 300
_IMPORT_ID_RE = re.compile(r"^[A-Za-z0-9-]{8,64}$")

# Директория для хранения cookies файлов (для обхода CAPTCHA на Yandex Music)
_COOKIES_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "cookies")
os.makedirs(_COOKIES_DIR, exist_ok=True)

# Человекочитаемые имена источников для описания созданного плейлиста.
_SOURCE_LABELS = {
    "soundcloud": "SoundCloud",
    "yandex": "Yandex Music",
    "spotify": "Spotify",
    "deezer": "Deezer",
    "ytmusic": "YouTube Music",
}


def _detect(url: str) -> Tuple[str, str]:
    """Ссылка → (source, kind). Кидает 400 на нераспознанный URL.

    source: soundcloud | yandex | spotify | deezer;
    kind: playlist | user | track | album | artist | likes | profile.
    """
    # Spotify: и веб-ссылки (open.spotify.com/...), и URI (spotify:playlist:...).
    # Проверяем первым: у URI нет netloc, разбор ниже его не увидит.
    spotify_parsed = spotify.parse_url(url)
    if spotify_parsed:
        return "spotify", spotify_parsed[0]

    deezer_parsed = deezer_links.parse_url(url)
    if deezer_parsed:
        return "deezer", deezer_parsed[0]

    if ytdlp.parse_playlist_url(url):
        return "ytmusic", "playlist"

    host = (urlparse(url).netloc or "").lower()
    path = urlparse(url).path.rstrip("/")

    if "soundcloud.com" in host:
        if "/sets/" in path:
            return "soundcloud", "playlist"
        # /{user}/{track} — трек; /{user} — профиль (все загрузки);
        # /{user}/tracks|/likes — тоже профильные коллекции.
        segments = [s for s in path.split("/") if s]
        if len(segments) <= 1:
            return "soundcloud", "user"
        if segments[-1] in ("tracks", "likes", "reposts", "albums", "sets"):
            return "soundcloud", "user"
        return "soundcloud", "track"

    if "music.yandex." in host:
        # Разбор ссылок Yandex живёт в yandex_music.py — там же, где по этим
        # id ходят за метаданными.
        if HAS_YANDEX_MUSIC_NATIVE:
            parsed = yandex_music_native.parse_url(url)
            if parsed:
                return "yandex", parsed[0]
        # Неизвестный формат — пробуем как плейлист (дальше подхватит yt-dlp).
        return "yandex", "playlist"

    raise HTTPException(
        status_code=400,
        detail="Поддерживаются только ссылки SoundCloud, Yandex Music, Spotify, Deezer и плейлисты YouTube Music",
    )


async def _normalize_url(url: str) -> str:
    """Приводит ссылку к разбираемому виду до _detect.

    Мобильное «Поделиться» в Spotify, Deezer и SoundCloud даёт короткую ссылку
    (spotify.link/..., link.deezer.com/s/..., on.soundcloud.com/...) — из неё
    нельзя вытащить тип и id, пока не пройден редирект.
    """
    url = (url or "").strip()
    if spotify.is_short_link(url):
        return await spotify.resolve_short_link(url)
    if deezer_links.is_short_link(url):
        return await deezer_links.resolve_short_link(url)
    if soundcloud.is_short_link(url):
        return await soundcloud.resolve_short_link(url)
    return url


def _artist_of(entry: dict) -> str:
    artists = entry.get("artists") or []
    name = ", ".join(a for a in artists if a).strip()
    return name or (entry.get("uploader") or entry.get("artist") or "Unknown Artist")


def _cover_of(entry: dict) -> Optional[str]:
    thumbs = entry.get("thumbnails") or []
    if thumbs:
        return thumbs[-1].get("url")
    return entry.get("thumbnail")


def _extract_blocking(url: str, cookies_file: Optional[str] = None) -> dict:
    """yt-dlp extract_flat по ссылке. Блокирующая — звать через to_thread.

    cookies_file — путь к Netscape-формату cookies (браузерный экспорт).
    Помогает обойти CAPTCHA на Yandex Music, если пользователь уже авторизован
    в браузере.
    """
    import yt_dlp

    opts = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": True,
        "skip_download": True,
        "playlistend": _MAX_TRACKS,
        "socket_timeout": 20,
    }

    # Поддержка cookies для обхода CAPTCHA
    if cookies_file:
        opts["cookiefile"] = cookies_file
    else:
        # Пробуем стандартные пути для cookies
        import os
        possible_cookie_paths = [
            os.path.expanduser("~/yandex_music_cookies.txt"),
            os.path.expanduser("~/.config/yandex_music_cookies.txt"),
            os.path.join(os.path.dirname(__file__), "..", "..", "yandex_cookies.txt"),
        ]
        for path in possible_cookie_paths:
            if os.path.exists(path):
                opts["cookiefile"] = path
                break

    with yt_dlp.YoutubeDL(opts) as ydl:
        return ydl.extract_info(url, download=False) or {}


def _user_fallback_artist(url: str, info: dict) -> Optional[str]:
    """Имя автора для профиля: из заголовка «Tycho (Tracks)» → «Tycho», иначе слуг."""
    title = info.get("title") or ""
    stripped = re.sub(r"\s*\([^)]*\)\s*$", "", title).strip()
    if stripped:
        return stripped
    segments = [s for s in urlparse(url).path.split("/") if s]
    return segments[0] if segments else None


def _extract_yandex_likes_url(url: str) -> Optional[str]:
    """Извлекает URL для извлечения лайков из ссылки Yandex Music.

    Примеры:
    - https://music.yandex.ru/users/12345678/likes/tracks → https://music.yandex.ru/users/12345678/likes/tracks
    - https://music.yandex.ru/users/12345678/likes → https://music.yandex.ru/users/12345678/likes/tracks
    """
    parsed = urlparse(url)
    path = parsed.path.rstrip("/")

    # Паттерн: /users/{user_id}/likes[/tracks]
    match = re.search(r"(/users/\d+/likes)(/tracks)?$", path)
    if match:
        base = match.group(1)
        return f"{parsed.scheme}://{parsed.netloc}{base}/tracks"

    return None


def _yandex_failure_hint(errors: List[str]) -> str:
    """Причина отказа Yandex Music для юзера: по последнему ответу API."""
    if not errors:
        return "Yandex Music не отдал данные. Проверьте, что ссылка открывается и коллекция публичная."
    last = errors[-1]
    if any(code in last for code in (" 404 ", "not-found")):
        hint = "Коллекция не найдена или скрыта настройками приватности."
    elif any(code in last for code in (" 401 ", " 403 ")):
        hint = "Коллекция приватная — сделайте её публичной или задайте YANDEX_MUSIC_TOKEN."
    elif " через " in last:
        # Прокси настроены, но Yandex отказал и через них.
        hint = "Yandex не пускает прокси из YANDEX_MUSIC_PROXY — проверьте их или замените."
    else:
        # Сеть, 451, HTML вместо JSON — так выглядит отказ по IP сервера.
        hint = "Похоже, Yandex не пускает IP сервера — задайте YANDEX_MUSIC_PROXY (выход из РФ/СНГ)."
    return f"{hint}\nОтвет Yandex: {last}"


def _clean_match_title(title: str) -> str:
    """Очищает название трека от мусора перед матчингом.

    Удаляет '(remix)', '[explicit]', 'feat. ...' и т.п. из названия
    для более точного матчинга в YouTube Music. Используется для всех
    источников без нативного стрима (Yandex Music, Spotify).
    """
    if not title:
        return title

    # Удаляем типичные суффиксы в скобках/квадратных скобках
    cleaned = re.sub(
        r"\s*[\(\[]\s*(?:remix|edit|version|explicit|clean|radio edit|"
        r"extended|instrumental|acoustic|live|demo|radio|club|"
        r"remaster(?:ed)?|deluxe|single|album version)\s*[\)\]]",
        "",
        title,
        flags=re.IGNORECASE,
    )

    # Удаляем "feat. ..." и "ft. ..." из названия (артист уже вынесен отдельно)
    cleaned = re.sub(r"\s*(?:feat\.|ft\.)\s*.+$", "", cleaned, flags=re.IGNORECASE)

    return cleaned.strip(" -–—")


def _build_match_query(artist: str, title: str) -> str:
    """Строит оптимальный запрос для матчинга в YouTube Music.

    Использует очищенное название и основного артиста для более точного поиска.
    """
    # Берём только первого артиста (основного) для более точного поиска
    main_artist = artist.split(",")[0].strip() if artist else ""
    cleaned_title = _clean_match_title(title)

    if main_artist and cleaned_title:
        return f"{main_artist} {cleaned_title}"
    elif main_artist:
        return main_artist
    elif cleaned_title:
        return cleaned_title
    else:
        return f"{artist} {title}".strip()


def _tracks_to_entries(tracks: List) -> List[dict]:
    """Треки Spotify/Yandex/Deezer → entries в формате yt-dlp (общий вход матчинга)."""
    return [
        {
            "title": t.title,
            "artists": [t.artist],
            "album": t.album,
            "duration": t.duration,
            "thumbnails": [{"url": t.cover_url}] if t.cover_url else [],
            "id": t.id,
            # explicit есть у Spotify (Web API) и Deezer; yandex-треки несут False
            "explicit": bool(getattr(t, "explicit", False)),
        }
        for t in tracks
    ]


async def _extract_yandex_native(
    request: Request, url: str, kind: str
) -> Optional[Tuple[Optional[str], Optional[str], List[dict]]]:
    """Метаданные Yandex Music без yt-dlp: публичные хендлеры или API по токену.

    None — ссылка не разобрана либо сервис не ответил (тогда пробуем yt-dlp).
    """
    if not HAS_YANDEX_MUSIC_NATIVE:
        return None

    result = await yandex_music_native.fetch_by_url(request, url)
    if result is None:
        return None

    title, cover, tracks = result
    if not tracks:
        return None
    return title, cover, _tracks_to_entries(tracks)


async def _extract_spotify(url: str) -> Tuple[Optional[str], Optional[str], List[dict]]:
    """Метаданные коллекции/трека Spotify → entries.

    Фолбэка на yt-dlp нет: yt-dlp не умеет Spotify (аудио под DRM). Ошибки
    (приватный плейлист, 404, недоступность) уходят наружу как есть.
    """
    title, cover, tracks = await spotify.fetch_by_url(url)
    return title, cover, _tracks_to_entries(tracks)


async def _extract_collection(
    request: Request, url: str, source: str, kind: str, cookies_file: Optional[str] = None
) -> Tuple[Optional[str], Optional[str], List[dict]]:
    """(title, cover, entries) коллекции/трека. Кидает 502 при сбое извлечения."""

    if source == "spotify":
        return await _extract_spotify(url)
    if source == "deezer":
        title, cover, tracks = await deezer_links.fetch_by_url(url)
        return title, cover, _tracks_to_entries(tracks)

    # Для Yandex Music сначала пробуем нативный API (обходит CAPTCHA)
    yandex_errors: List[str] = []
    if source == "yandex":
        if HAS_YANDEX_MUSIC_NATIVE:
            yandex_errors = yandex_music_native.track_errors()
        native_result = await _extract_yandex_native(request, url, kind)
        if native_result is not None:
            return native_result
        # Если нативный API не сработал, фолбэк на yt-dlp

    # Специальная обработка для лайков Yandex Music
    if source == "yandex" and kind == "likes":
        likes_url = _extract_yandex_likes_url(url)
        if likes_url:
            url = likes_url
            kind = "playlist"  # Лайки обрабатываются как плейлист

    # Если cookies не передан, пробуем найти файл для текущего пользователя
    if not cookies_file and source == "yandex":
        try:
            from app.dependencies import get_current_user_id
            user_id = get_current_user_id(request)
            user_cookies = os.path.join(_COOKIES_DIR, f"user_{user_id}_cookies.txt")
            if os.path.exists(user_cookies):
                cookies_file = user_cookies
        except Exception:
            pass  # Игнорируем, если не удалось получить user_id

    try:
        info = await asyncio.to_thread(_extract_blocking, url, cookies_file)
    except Exception as exc:  # noqa: BLE001 — сеть/капча/недоступно
        logger.warning("import extract failed for %s: %s", url, exc)
        detail = "Не удалось прочитать ссылку. "
        if source == "yandex":
            detail += _yandex_failure_hint(yandex_errors)
        else:
            detail += "Проверьте ссылку и доступность сервиса."
        raise HTTPException(status_code=502, detail=detail) from exc

    entries = info.get("entries")
    if entries is None:
        # Одиночный трек — сам info является «треком».
        entries = [info]
    entries = [e for e in entries if e][:_MAX_TRACKS]

    # Плоский yt-dlp по SoundCloud-плейлисту отдаёт лишь id/url (без названия,
    # артиста, длительности) — из-за этого треки импортировались как
    # Unknown/Unknown Artist/0. Дотягиваем полные метаданные батчами через
    # api-v2 по числовым id и проставляем их прямо в entry.
    if source == "soundcloud":
        full = await soundcloud.tracks_by_ids(request, [e.get("id") for e in entries])
        for e in entries:
            tr = full.get(str(e.get("id")))
            if not tr:
                continue
            e["title"] = tr.title
            e["artists"] = [tr.artist]
            e["duration"] = tr.duration
            e["webpage_url"] = e.get("url") or e.get("webpage_url")
            if tr.cover_url:
                e["thumbnails"] = [{"url": tr.cover_url}]
            if tr.genre:
                e["genre"] = tr.genre

    # Плоские entries плейлиста/профиля несут лишь id/title/url — без артиста.
    # Для профиля автор = сам владелец страницы; для остального пытаемся вытащить
    # «Артист - Название» из заголовка трека, иначе останется Unknown Artist.
    coll_artist = _user_fallback_artist(url, info) if kind == "user" else None
    for e in entries:
        if e.get("artists") or e.get("uploader") or e.get("artist"):
            continue
        title = e.get("title") or ""
        split = split_title_artist(title)
        if split:
            # artists читают и _artist_of, и soundcloud._declared_artist.
            e["artists"] = [split[0]]
            e["title"] = split[1]
        elif coll_artist:
            e["artists"] = [coll_artist]

    # Для лайков Yandex Music устанавливаем заголовок по умолчанию
    if source == "yandex" and kind == "likes" and not info.get("title"):
        info["title"] = "Избранное (Yandex Music)"

    return info.get("title"), _cover_of(info), entries


def _match_cache_key(source: str, entry: dict) -> Optional[str]:
    entry_id = entry.get("id")
    return f"import:match:{source}:{entry_id}" if entry_id else None


async def _entry_to_import(
    request: Request, source: str, entry: dict
) -> Tuple[Optional[ExternalTrackImport], bool]:
    """Entry → играбельный ExternalTrackImport.

    Возвращает (payload, matched): matched=True, если трек подобран матчингом в
    YouTube Music (не нативный). payload=None — не удалось сделать играбельным.
    Результат матчинга кэшируется по id трека в источнике (см. _MATCH_TTL).
    """
    if source == "soundcloud":
        payload = soundcloud.entry_to_import(request, entry)
        return payload, False

    key = _match_cache_key(source, entry)
    if key:
        cached = await get_cache_async(key)
        if cached is not None:
            track = cached.get("track")
            return (ExternalTrackImport(**track) if track else None), True

    payload, matched = await _match_entry(request, entry)
    # matched=False с payload=None — сбой поиска, а не «не нашли»: не кэшируем.
    if key and matched:
        await set_cache_async(
            key,
            {"track": payload.model_dump() if payload else None},
            expire=_MATCH_TTL if payload else _MATCH_MISS_TTL,
        )
    return payload, matched


async def _match_entry(
    request: Request, entry: dict
) -> Tuple[Optional[ExternalTrackImport], bool]:
    """Подбор entry в YouTube Music по «артист + название» (без кэша)."""
    title = entry.get("title") or entry.get("track") or ""
    artist = _artist_of(entry)
    if not title:
        return None, False

    # Улучшенный запрос для матчинга
    query = _build_match_query(artist, title)

    # Если запрос слишком короткий (< 3 символов), пробуем полный вариант
    if len(query) < 3:
        query = f"{artist} {title}".strip()

    expected_duration = entry.get("duration") or 0
    raise_ctx = getattr(ytdlp, "_raise_search_errors", None)
    token = raise_ctx.set(True) if raise_ctx is not None else None
    best_match = None
    try:
        # Пробуем улучшенный запрос, если не нашли подходящего — полный
        found = await ytdlp.search_ytmusic(request, query, limit=5)
        best_match = _select_best_match(found, artist, title, expected_duration=expected_duration)

        if not best_match:
            full_query = f"{artist} {title}".strip()
            if full_query and full_query != query:
                found = await ytdlp.search_ytmusic(request, full_query, limit=5)
                best_match = _select_best_match(found, artist, title, expected_duration=expected_duration)

        # Если всё ещё не нашли, пробуем только название (для случаев с
        # нестандартными артистами), но _select_best_match всё равно проверит артиста.
        if not best_match and title and title.strip() != query:
            found = await ytdlp.search_ytmusic(request, title, limit=5)
            best_match = _select_best_match(found, artist, title, expected_duration=expected_duration)

    except Exception:  # noqa: BLE001
        logger.exception("ytmusic match failed for %s", query)
        return None, False
    finally:
        if token is not None:
            raise_ctx.reset(token)

    if not best_match:
        return None, True  # искали, но не нашли — считается как «matched-попытка»

    # Источник говорит «explicit», а ytmusic отдал clean-версию (isExplicit
    # отсутствует/False) — в YouTube Music у такой записи обычно нет
    # нецензурной редакции. Ищем ту же запись на SoundCloud: там цензуры нет.
    if entry.get("explicit") and not best_match.is_explicit:
        uncensored = await _find_uncensored_soundcloud(
            request, artist, title, entry.get("duration") or 0
        )
        if uncensored is not None:
            return (
                ExternalTrackImport(
                    source=uncensored.source,
                    external_id=uncensored.external_id,
                    title=uncensored.title,
                    artist=uncensored.artist,
                    album=uncensored.album,
                    duration=uncensored.duration,
                    cover_url=uncensored.cover_url,
                    stream_url=uncensored.stream_url,
                    genre=uncensored.genre,
                ),
                True,
            )

    payload = ExternalTrackImport(
        source=best_match.source,
        external_id=best_match.external_id,
        title=best_match.title,
        artist=best_match.artist,
        album=best_match.album,
        duration=best_match.duration,
        cover_url=best_match.cover_url,
        stream_url=best_match.stream_url,
    )
    return payload, True


_MATCH_PUNCT_RE = re.compile(r"[^\w\s]+", re.UNICODE)
_MATCH_ARTIST_SPLIT_RE = re.compile(
    r"\s*(?:,|&|\bfeat\.?\b|\bft\.?\b|×|\bx\b)\s*",
    re.IGNORECASE,
)


def _norm_match_text(text: str) -> str:
    """Нормализует строку для сравнения при матчинге (ё→е, пунктуация→пробелы)."""
    if not text:
        return ""
    lowered = text.lower().replace("ё", "е")
    cleaned = _MATCH_PUNCT_RE.sub(" ", lowered)
    return " ".join(cleaned.split())


def _split_artists(artist: str) -> List[str]:
    """Разбивает строку артистов на нормализованные имена."""
    if not artist:
        return []
    parts = [_norm_match_text(p) for p in _MATCH_ARTIST_SPLIT_RE.split(artist)]
    return [p for p in parts if p]


def _score_artist_match(artist: str, candidate_artist: str) -> Tuple[int, bool]:
    """Возвращает (балл, обязателен_ли_артист) для совпадения исполнителя."""
    artist_norm = _norm_match_text(artist)
    if not artist_norm:
        return 0, False

    cand_norm = _norm_match_text(candidate_artist)
    if not cand_norm:
        return 0, True

    if cand_norm == artist_norm:
        return 10, True

    artist_parts = _split_artists(artist)
    cand_parts = _split_artists(candidate_artist)
    if artist_parts and cand_parts and artist_parts[0] == cand_parts[0]:
        return 8, True

    if (
        min(len(artist_norm), len(cand_norm)) >= 3
        and (artist_norm in cand_norm or cand_norm in artist_norm)
    ):
        return 5, True

    for ap in artist_parts:
        if len(ap) >= 2 and (ap in cand_parts or (len(ap) >= 3 and ap in cand_norm)):
            return 4, True

    if artist_parts:
        main_words = [w for w in artist_parts[0].split() if len(w) > 1]
        cand_words = set(cand_norm.split())
        if main_words:
            overlap = sum(1 for w in main_words if w in cand_words)
            if overlap / len(main_words) >= 0.6:
                return 3, True

    return 0, True


def _score_title_match(title: str, candidate_title: str) -> int:
    """Возвращает балл совпадения названия трека (0 = не совпадает)."""
    title_norm = _norm_match_text(title)
    cleaned_norm = _norm_match_text(_clean_match_title(title))
    cand_norm = _norm_match_text(candidate_title)
    cand_clean = _norm_match_text(_clean_match_title(candidate_title))

    if not cand_norm or not (title_norm or cleaned_norm):
        return 0

    if cand_norm == title_norm:
        return 10

    if cleaned_norm and cand_clean == cleaned_norm:
        return 8

    if (
        cleaned_norm
        and cand_clean
        and min(len(cleaned_norm), len(cand_clean)) >= 3
        and (cleaned_norm in cand_clean or cand_clean in cleaned_norm)
    ):
        return 5

    if (
        title_norm
        and min(len(title_norm), len(cand_norm)) >= 3
        and (title_norm in cand_norm or cand_norm in title_norm)
    ):
        return 3

    base_words = (cleaned_norm or title_norm).split()
    cand_words = (cand_clean or cand_norm).split()
    if base_words and cand_words:
        common = set(base_words) & set(cand_words)
        if common and len(common) / max(len(set(base_words)), len(set(cand_words))) >= 0.6:
            return 4

    return 0


def _select_best_match(
    candidates: List,
    artist: str,
    title: str,
    expected_duration: int = 0,
) -> Optional[object]:
    """Выбирает лучшее совпадение из списка кандидатов.

    Требует совпадения и названия, и исполнителя (если он указан): иначе
    трек не считается найденным и не подменяется другой песней того же автора
    или одноимённым треком чужого исполнителя. При равном счёте предпочитаем
    explicit-кандидата.
    """
    if not candidates:
        return None

    scored = []
    for candidate in candidates:
        artist_score, artist_required = _score_artist_match(artist, candidate.artist or "")
        title_score = _score_title_match(title, candidate.title or "")

        if title_score == 0:
            continue
        if artist_required and artist_score == 0:
            continue

        cand_duration = getattr(candidate, "duration", 0) or 0
        duration_bonus = 0
        if expected_duration > 0 and cand_duration > 0:
            diff = abs(cand_duration - expected_duration)
            if diff > max(90, expected_duration * 0.75):
                continue
            if diff <= 10:
                duration_bonus = 1

        score = artist_score + title_score + duration_bonus
        if candidate.cover_url:
            score += 1
        if candidate.album:
            score += 1

        scored.append((score, candidate))

    if not scored:
        return None

    # Сортируем по убыванию балла; при равном счёте первым идёт explicit
    # (оригинал), а не clean-версия той же записи.
    scored.sort(key=lambda x: (-x[0], not getattr(x[1], "is_explicit", False)))
    return scored[0][1]


# Маркеры «другой записи» в названии: slowed/reverb-версии живут на SoundCloud
# тысячами, совпадают по названию (вхождение) и длительности, но записью не
# являются. Clean — наоборот, та же цензура, за которой мы сюда пришли.
_NOT_SAME_RECORDING = re.compile(
    r"slowed|reverb|sped\s*up|nightcore|8d|instrumental|clean",
    re.IGNORECASE,
)


async def _find_uncensored_soundcloud(
    request: Request, artist: str, title: str, duration: int
) -> Optional["ExternalTrackResponse"]:
    """Та же запись на SoundCloud — там нет цензуры, в отличие от ytmusic.

    Матч строгий (как у soundcloud.find_ytmusic_equivalent): артист, название
    и длительность одновременно — иначе есть риск подменить трек чужой
    записью или «slowed + reverb». None — точного совпадения нет, вызывающий
    код оставляет ytmusic-матч (лучше цензурный трек, чем никакого).
    """
    query = _build_match_query(artist, title)
    if len(query) < 3:
        query = f"{artist} {title}".strip()
    try:
        results = await soundcloud.search_soundcloud(request, query, limit=10)
    except Exception:  # noqa: BLE001 — поиск не должен ломать импорт
        logger.exception("soundcloud uncensored search failed for %s", query)
        return None

    for candidate in results:
        if _NOT_SAME_RECORDING.search(candidate.title or ""):
            continue
        if soundcloud._is_exact_match(candidate, title, artist, duration):
            return candidate
    return None


async def _soundcloud_playlist_native(
    request: Request, url: str
) -> Optional[Tuple[Optional[str], Optional[str], List[ExternalTrackImport]]]:
    """SoundCloud-плейлист через api-v2: полные метаданные треков и обложка.

    Плоский yt-dlp extract_flat отдаёт только id/title (без артиста, обложек и
    длительностей) — api-v2 даёт всё сразу. None → падать в общий yt-dlp путь.
    """
    try:
        meta, sc_tracks = await soundcloud.resolve_playlist_url(request, url)
    except Exception:  # noqa: BLE001
        logger.exception("soundcloud api-v2 playlist resolve failed for %s", url)
        return None
    if meta is None or not sc_tracks:
        return None
    imports = [
        ExternalTrackImport(
            source=t.source,
            external_id=t.external_id,
            title=t.title,
            artist=t.artist,
            album=t.album,
            duration=t.duration,
            cover_url=t.cover_url,
            stream_url=t.stream_url,
        )
        for t in sc_tracks[:_MAX_TRACKS]
    ]
    return meta.title, meta.cover_url, imports


@router.post("/cookies")
async def upload_cookies(
    file: UploadFile = File(...),
    current_user=Depends(get_current_active_user),
):
    """Загружает cookies файл для обхода CAPTCHA на Yandex Music.

    Формат: Netscape cookies (экспорт из браузерного расширения).
    Примеры расширений:
    - Chrome: "Get cookies.txt LOCALLY"
    - Firefox: "cookies.txt"
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="Файл не выбран")

    # Проверяем расширение
    if not file.filename.endswith(('.txt', '.cookies')):
        raise HTTPException(
            status_code=400,
            detail="Поддерживаются только .txt файлы (Netscape cookies format)"
        )

    # Сохраняем файл
    file_path = os.path.join(_COOKIES_DIR, f"user_{current_user.id}_cookies.txt")
    content = await file.read()

    # Простая валидка формата cookies
    content_str = content.decode('utf-8', errors='ignore')
    if not any(line.strip().startswith('.') or line.strip().startswith('#') 
               for line in content_str.split('\n')[:10]):
        raise HTTPException(
            status_code=400,
            detail="Неверный формат cookies. Используйте Netscape cookies format."
        )

    with open(file_path, 'wb') as f:
        f.write(content)

    return {
        "status": "ok",
        "message": "Cookies загружены. Теперь вы можете импортировать из Yandex Music.",
        "file_path": file_path
    }


@router.delete("/cookies")
async def delete_cookies(
    current_user=Depends(get_current_active_user),
):
    """Удаляет загруженный cookies файл."""
    file_path = os.path.join(_COOKIES_DIR, f"user_{current_user.id}_cookies.txt")
    if os.path.exists(file_path):
        os.remove(file_path)
        return {"status": "ok", "message": "Cookies удалены"}
    return {"status": "ok", "message": "Cookies файл не найден"}


@router.get("/cookies")
async def check_cookies(
    current_user=Depends(get_current_active_user),
):
    """Проверяет наличие загруженного cookies файла."""
    file_path = os.path.join(_COOKIES_DIR, f"user_{current_user.id}_cookies.txt")
    exists = os.path.exists(file_path)
    return {
        "exists": exists,
        "file_path": file_path if exists else None
    }


class _Progress:
    """Прогресс одного импорта в Redis: {stage, total, done, collection, …}.

    stage: fetching (читаем источник) → matching (подбираем треки) → saving
    (saved из save_total записано в БД) → done | error. Без import_id —
    пустышка: старые клиенты работают как раньше.

    Id импортов юзера лежат ещё и в множестве import:active:{user_id} — по нему
    фронт после перезагрузки страницы находит идущие импорты (GET /active).
    """

    def __init__(self, user_id: UUIDString, import_id: Optional[str], url: Optional[str] = None):
        valid = bool(import_id and _IMPORT_ID_RE.match(import_id))
        self.key = f"import:progress:{user_id}:{import_id}" if valid else None
        self.index_key = _active_key(user_id) if valid else None
        self.import_id = import_id if valid else None
        now = time.time()
        self.state = {
            "stage": "fetching",
            "url": url,
            "total": 0,
            "done": 0,
            "saved": 0,
            "save_total": 0,
            "collection": None,
            "collections_done": 0,
            "collections_total": 0,
            "started_at": now,
            "updated_at": now,
        }
        self._written = 0.0
        self._indexed = False

    async def update(self, **fields) -> None:
        self.state.update(fields)
        await self._write()

    async def step(self) -> None:
        """Ещё один трек подобран; пишем не чаще _PROGRESS_EVERY."""
        self.state["done"] += 1
        if time.monotonic() - self._written >= _PROGRESS_EVERY:
            await self._write()

    def saved_step(self) -> None:
        """Ещё один трек записан в БД. Зовётся из треда _save_playlist."""
        self.state["saved"] += 1
        if time.monotonic() - self._written >= _PROGRESS_EVERY:
            self._write_sync()

    async def _write(self) -> None:
        if self.key:
            await asyncio.to_thread(self._write_sync)

    def _write_sync(self) -> None:
        if not self.key:
            return
        self._written = time.monotonic()
        self.state["updated_at"] = time.time()
        set_cache(self.key, self.state, expire=_PROGRESS_TTL)
        if not self._indexed:
            try:
                redis_client.sadd(self.index_key, self.import_id)
                redis_client.expire(self.index_key, _PROGRESS_TTL)
                self._indexed = True
            except Exception:  # noqa: BLE001 — без индекса окно всё равно работает
                pass


def _active_key(user_id: UUIDString) -> str:
    return f"import:active:{user_id}"


def _with_stalled(state: dict) -> dict:
    """Импорт, давно не писавший прогресс, — оборван (рестарт бэкенда)."""
    updated = state.get("updated_at")
    stalled = (
        state.get("stage") not in ("done", "error")
        and updated is not None
        and time.time() - updated > _STALL_AFTER
    )
    return {**state, "stalled": stalled}


def _user_imports_sync(user_id: UUIDString) -> List[dict]:
    """Все импорты юзера за последний час (идущие и законченные), старые первыми."""
    index_key = _active_key(user_id)
    try:
        ids = sorted(redis_client.smembers(index_key))
        values = redis_client.mget([f"import:progress:{user_id}:{i}" for i in ids]) if ids else []
    except Exception:  # noqa: BLE001
        return []
    out, gone = [], []
    for import_id, raw in zip(ids, values):
        if not raw:
            gone.append(import_id)  # ключ прогресса истёк — чистим индекс
            continue
        try:
            out.append({"id": import_id, **_with_stalled(json.loads(raw))})
        except ValueError:
            continue
    if gone:
        try:
            redis_client.srem(index_key, *gone)
        except Exception:  # noqa: BLE001
            pass
    out.sort(key=lambda s: s.get("started_at") or 0)
    return out


@router.get("/progress/{import_id}")
async def import_progress(import_id: str, current_user=Depends(get_current_active_user)):
    """Прогресс импорта, запущенного с этим import_id (только своего)."""
    if not _IMPORT_ID_RE.match(import_id):
        raise HTTPException(status_code=422, detail="Некорректный import_id")
    state = await get_cache_async(f"import:progress:{current_user.id}:{import_id}")
    if state is None:
        raise HTTPException(status_code=404, detail="Импорт не найден")
    return _with_stalled(state)


@router.get("/active")
async def active_imports(current_user=Depends(get_current_active_user)):
    """Импорты юзера за последний час — чтобы фронт показал их после перезагрузки."""
    return await asyncio.to_thread(_user_imports_sync, current_user.id)


async def _yandex_profile(url: str):
    """Ссылка на профиль Yandex → (имя, коллекции). 502, если ничего не отдалось."""
    parsed = yandex_music_native.parse_url(url) if HAS_YANDEX_MUSIC_NATIVE else None
    result = await yandex_music_native.fetch_profile(parsed[1]["owner"]) if parsed else None
    if result is None:
        raise HTTPException(
            status_code=502,
            detail=(
                "Не удалось прочитать профиль Yandex Music: он не найден либо "
                "плейлисты и «Мне нравится» скрыты настройками приватности"
            ),
        )
    return result


async def _ytmusic_playlist_native(
    url: str,
) -> Optional[Tuple[Optional[str], Optional[str], List[ExternalTrackImport]]]:
    pid = ytdlp.parse_playlist_url(url)
    if not pid:
        return None
    title, cover, yt_tracks = await ytdlp.ytmusic_playlist(pid)
    imports = [ExternalTrackImport.model_validate(t.model_dump()) for t in yt_tracks]
    return title, cover, imports


@router.post("/preview", response_model=ImportPreviewResponse)
async def import_preview(
    payload: ImportRequest,
    request: Request,
    current_user=Depends(get_current_active_user),
):
    """Разбирает ссылку и возвращает метаданные без материализации (для UI)."""
    url = await _normalize_url(payload.url)
    source, kind = _detect(url)

    if source == "yandex" and kind == "profile":
        name, collections = await _yandex_profile(url)
        return ImportPreviewResponse(
            source=source,
            kind=kind,
            title=name,
            track_count=sum(c.track_count for c in collections),
            collections=[
                ImportPreviewCollection(
                    key=c.key,
                    title=c.title,
                    cover_url=c.cover_url,
                    track_count=c.track_count,
                )
                for c in collections
            ],
        )

    if source in ("soundcloud", "ytmusic") and kind == "playlist":
        native = (
            await _soundcloud_playlist_native(request, url)
            if source == "soundcloud"
            else await _ytmusic_playlist_native(url)
        )
        if native:
            title, cover, imports = native
            tracks = [
                ImportPreviewTrack(
                    title=i.title,
                    artist=i.artist,
                    duration=i.duration,
                    cover_url=i.cover_url,
                    source=source,
                )
                for i in imports
            ]
            return ImportPreviewResponse(
                source=source,
                kind=kind,
                title=title,
                cover_url=cover,
                track_count=len(tracks),
                tracks=tracks,
            )

    title, cover, entries = await _extract_collection(request, url, source, kind)

    # Для лайков Yandex Music устанавливаем заголовок по умолчанию
    if source == "yandex" and kind == "likes" and not title:
        title = "Избранное (Yandex Music)"

    tracks = [
        ImportPreviewTrack(
            title=e.get("title") or e.get("track") or "Unknown",
            artist=_artist_of(e),
            duration=int(e.get("duration") or 0),
            cover_url=_cover_of(e),
            source=source,
        )
        for e in entries
    ]
    return ImportPreviewResponse(
        source=source,
        kind=kind,
        title=title,
        cover_url=cover,
        track_count=len(tracks),
        tracks=tracks,
    )


# Поиск по каталогам без звука (Deezer, Spotify): выдача уже с подобранными
# записями YouTube Music. Подбор — ytmusic-поиск на каждый результат, поэтому
# выдачу держим дольше обычного поиска.
_PROVIDER_SEARCH_TTL = 30 * 60
_PROVIDER_SEARCH_LIMIT = 20


async def _provider_search(provider: str, q: str) -> List:
    if provider == "deezer":
        return await deezer_links.search(q, _PROVIDER_SEARCH_LIMIT)
    return await spotify.search_spotify(q, _PROVIDER_SEARCH_LIMIT, raise_on_error=True)


@router.get("/search/{provider}", response_model=List[ExternalTrackResponse])
async def provider_search(
    provider: str,
    request: Request,
    q: str = Query(..., min_length=1, max_length=200),
):
    """Поиск в Deezer/Spotify → играбельные треки с их названиями и обложками.

    Звук — подобранная запись YouTube Music (или SoundCloud без цензуры), как
    при импорте и с тем же кэшем подбора. Не нашедшиеся результаты выпадают.
    """
    if provider not in ("deezer", "spotify"):
        raise HTTPException(status_code=404, detail="Неизвестный источник поиска")
    if provider == "spotify" and not spotify.is_configured():
        raise HTTPException(status_code=503, detail="Поиск Spotify не настроен")

    query = q.strip()
    cache_key = f"provider:search:{provider}:{query.lower()}"
    cached = await get_cache_async(cache_key)
    if cached is None:
        found = await _provider_search(provider, query)
        entries = _tracks_to_entries(found)
        sem = asyncio.Semaphore(_CONCURRENCY)

        async def resolve(entry: dict) -> Tuple[Optional[ExternalTrackImport], bool]:
            async with sem:
                return await _entry_to_import(request, provider, entry)

        resolved = await asyncio.gather(*(resolve(e) for e in entries))
        any_error = any(not matched for _payload, matched in resolved)
        cached = [
            {"entry": entry, "match": match.model_dump()}
            for entry, (match, _matched) in zip(entries, resolved)
            if match is not None
        ]
        if entries and not cached and any_error:
            raise HTTPException(
                status_code=502,
                detail="Не удалось подобрать треки в YouTube Music, попробуйте позже",
            )
        # Неполную выдачу (часть треков отвалилась из-за сбоя поиска) не кэшируем:
        # уже найденные треки лежат в import:match:*, а повторный запрос доберёт остальные.
        if not any_error:
            await set_cache_async(cache_key, cached, expire=_PROVIDER_SEARCH_TTL if cached else 300)

    tracks: List[ExternalTrackResponse] = []
    seen = set()
    for item in cached:
        entry = item["entry"]
        track = _as_track_response(request, ExternalTrackImport(**item["match"]))
        if track.id in seen:
            continue  # два результата подобрались в одну запись
        seen.add(track.id)
        # Показываем то, что юзер искал: название, обложку и длительность
        # из каталога; играет подобранная запись.
        track.title = entry.get("title") or track.title
        track.artist = _artist_of(entry) or track.artist
        track.album = entry.get("album") or track.album
        track.duration = int(entry.get("duration") or 0) or track.duration
        track.cover_url = _cover_of(entry) or track.cover_url
        track.is_explicit = bool(entry.get("explicit"))
        track.provider = provider
        tracks.append(track)

    from app.routers import deezer
    deezer.schedule_ytmusic_deezer_match(tracks)
    return tracks


# Метаданные ссылки для /listen: страницы одной коллекции не должны каждый раз
# заново ходить в Spotify/Deezer. Коллекции меняются редко, но не вечны.
_LISTEN_META_TTL = 15 * 60
_LISTEN_SOURCES = ("spotify", "deezer", "yandex", "ytmusic")


def _as_track_response(request: Request, imp: ExternalTrackImport) -> ExternalTrackResponse:
    stream_url = imp.stream_url or ""
    if imp.source == "ytmusic":
        # Хост зависит от адреса запроса, а подбор лежит в кэше месяц.
        stream_url = f"{str(request.base_url).rstrip('/')}/api/ytdlp/stream/{imp.external_id}"
    return ExternalTrackResponse(
        id=f"{imp.source}:{imp.external_id}",
        source=imp.source,
        external_id=imp.external_id,
        title=imp.title,
        artist=imp.artist,
        album=imp.album,
        duration=imp.duration or 0,
        cover_url=imp.cover_url,
        stream_url=stream_url,
        genre=imp.genre,
        is_explicit=imp.is_explicit,
    )


@router.get("/listen", response_model=LinkListenResponse)
async def listen_link(
    request: Request,
    response: Response,
    url: str = Query(..., min_length=1),
    # skip/limit — как у страниц плейлиста: по ним плеер дотягивает хвост
    # очереди (playerStore.extendQueueIfNeeded). Матчинг дорогой (~0.6 с на
    # трек), поэтому длинная коллекция подбирается страницами.
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user=Depends(get_current_active_user),
):
    """Ссылка Spotify/Deezer/Yandex или плейлист YouTube Music → играбельные
    треки без импорта в БД.

    Подбор в YouTube Music тот же, что у импорта (и тот же кэш). skip считается
    по трекам коллекции у источника; X-Total-Count — их число. Плейлист
    YouTube Music подбирать не нужно — его треки играются как есть.
    """
    url = await _normalize_url(url)
    yt_playlist = ytdlp.parse_playlist_url(url)
    if yt_playlist:
        source, kind = "ytmusic", "playlist"
    else:
        source, kind = _detect(url)
    if source not in _LISTEN_SOURCES or kind == "profile":
        raise HTTPException(
            status_code=400,
            detail="Послушать можно трек, альбом или плейлист Spotify, Deezer, Yandex Music "
            "или плейлист YouTube Music",
        )

    meta_key = f"link:listen:{hashlib.sha1(url.encode()).hexdigest()}"
    meta = await get_cache_async(meta_key)
    if meta is None and yt_playlist:
        title, cover, yt_tracks = await ytdlp.ytmusic_playlist(yt_playlist)
        meta = {"title": title, "cover": cover, "entries": [t.model_dump() for t in yt_tracks]}
        if yt_tracks:
            await set_cache_async(meta_key, meta, expire=_LISTEN_META_TTL)
    elif meta is None:
        title, cover, entries = await _extract_collection(request, url, source, kind)
        if source == "yandex" and kind == "likes" and not title:
            title = "Избранное (Yandex Music)"
        meta = {"title": title, "cover": cover, "entries": entries}
        if entries:
            await set_cache_async(meta_key, meta, expire=_LISTEN_META_TTL)

    entries = meta["entries"]
    if not entries:
        raise HTTPException(status_code=404, detail="По ссылке не найдено треков")

    end = skip + limit
    if source == "ytmusic":
        imports = [ExternalTrackImport.model_validate(e) for e in entries[skip:end]]
        skipped = 0
    else:
        imports, _matched, skipped = await _resolve_entries(request, source, entries[skip:end])
    tracks = [_as_track_response(request, imp) for imp in imports]

    # Звук ytmusic-подбора берётся из Deezer, если там есть та же запись:
    # ищем эквиваленты заранее, как после обычного поиска.
    from app.routers import deezer
    deezer.schedule_ytmusic_deezer_match(tracks)

    response.headers["X-Total-Count"] = str(len(entries))
    return LinkListenResponse(
        source=source,
        kind=kind,
        title=meta["title"],
        cover_url=meta["cover"],
        total=len(entries),
        offset=skip,
        next_offset=end if end < len(entries) else None,
        tracks=tracks,
        skipped=skipped,
    )


async def _resolve_entries(
    request: Request,
    source: str,
    entries: List[dict],
    cache: Optional[dict] = None,
    on_done: Optional[Callable[[], Awaitable[None]]] = None,
) -> Tuple[List[ExternalTrackImport], int, int]:
    """Entries → (imports, matched, skipped), в исходном порядке.

    cache (id entry → задача резолва) переиспользуется между коллекциями одного
    профиля: трек, лежащий в нескольких плейлистах, матчится один раз.
    """
    sem = asyncio.Semaphore(_CONCURRENCY)
    cache = {} if cache is None else cache

    async def resolve(entry: dict):
        async with sem:
            return await _entry_to_import(request, source, entry)

    tasks = []
    for entry in entries:
        key = entry.get("id")
        if key is None:
            tasks.append(asyncio.ensure_future(resolve(entry)))
            continue
        if key not in cache:
            cache[key] = asyncio.ensure_future(resolve(entry))
        tasks.append(cache[key])

    async def counted(task):
        result = await task
        if on_done is not None:
            await on_done()
        return result

    imports: List[ExternalTrackImport] = []
    matched = skipped = 0
    for imp, was_matched in await asyncio.gather(*(counted(t) for t in tasks)):
        if imp is None:
            skipped += 1  # нативно не резолвится или матч в ytmusic не нашёлся
            continue
        imports.append(imp)
        if was_matched:
            matched += 1
    return imports, matched, skipped


def _save_playlist(
    db: Session,
    user,
    name: str,
    description: str,
    cover: Optional[str],
    imports: List[ExternalTrackImport],
    on_saved: Optional[Callable[[], None]] = None,
    add_to_favorites: bool = False,
) -> Tuple[Playlist, int]:
    """Материализует треки и собирает из них плейлист. → (плейлист, число треков).

    Блокирующая — звать через to_thread: на трек уходит commit и LIST в S3
    (_link_archived_object), и «Мне нравится» на 750 треков держал event loop
    дольше таймаута gunicorn — воркер убивали посреди импорта.
    """
    # Сначала материализуем ВСЕ треки (get_or_create_external_track идемпотентен
    # по (source, external_id) и коммитит сам, в т.ч. с откатом при гонке —
    # поэтому делаем это ДО создания плейлиста, чтобы его вставку не откатило).
    track_ids: List[str] = []
    seen: set = set()
    for imp in imports:
        track = get_or_create_external_track(db, imp)
        link_materialized_deliveries(
            db,
            user_id=user.id,
            source=imp.source,
            external_id=imp.external_id,
            track_id=track.id,
        )
        if on_saved is not None:
            on_saved()
        if track.id in seen:
            continue  # дубли внутри коллекции (напр. матч в один и тот же трек)
        seen.add(track.id)
        track_ids.append(track.id)

    # Теперь собираем плейлист и связи одной транзакцией.
    new_playlist = Playlist(
        name=name,
        description=description,
        cover_url=cover if (cover and cover.startswith("http")) else None,
        is_public=False,
        origin="imported",
        owner_id=user.id,
    )
    db.add(new_playlist)
    db.flush()  # получить new_playlist.id до вставки связей

    # Одним executemany, а не INSERT на трек: импорт на тысячу треков делал
    # тысячу round-trip'ов к Postgres.
    if track_ids:
        db.execute(
            insert(playlist_tracks),
            [
                {"playlist_id": new_playlist.id, "track_id": track_id, "position": position}
                for position, track_id in enumerate(track_ids)
            ],
        )

    db.commit()
    db.refresh(new_playlist)
    if add_to_favorites:
        add_tracks_to_favorites(db, user, track_ids)
    return new_playlist, len(track_ids)


async def _import_yandex_profile(
    payload: ImportRequest, request: Request, url: str, user, db: Session, progress: "_Progress"
) -> ImportResult:
    """Профиль Yandex Music → по плейлисту на каждую выбранную коллекцию."""
    name, collections = await _yandex_profile(url)
    if payload.collections is not None:
        wanted = set(payload.collections)
        collections = [c for c in collections if c.key in wanted]
    if not collections:
        raise HTTPException(status_code=400, detail="Не выбрано ни одной коллекции")

    source_label = _SOURCE_LABELS["yandex"]
    cache: dict = {}
    created: List[Playlist] = []
    imported = matched = skipped = 0
    # total по превью; реальные размеры коллекций уточняем по мере загрузки.
    await progress.update(
        total=sum(c.track_count for c in collections),
        collections_total=len(collections),
    )

    for index, coll in enumerate(collections):
        await progress.update(stage="fetching", collection=coll.title, collections_done=index)
        result = await yandex_music_native.fetch_entity(request, coll.kind, coll.params)
        if not result or not result[2]:
            logger.warning("yandex profile %s: коллекция %s не отдалась", name, coll.key)
            await progress.update(total=progress.state["total"] - coll.track_count)
            continue
        _, cover, tracks = result
        await progress.update(
            stage="matching",
            total=progress.state["total"] - coll.track_count + len(tracks),
        )
        imports, coll_matched, coll_skipped = await _resolve_entries(
            request, "yandex", _tracks_to_entries(tracks), cache, on_done=progress.step
        )
        matched += coll_matched
        skipped += coll_skipped
        if not imports:
            continue

        is_likes = coll.kind == "likes"
        await progress.update(stage="saving", saved=0, save_total=len(imports))
        playlist, count = await asyncio.to_thread(
            _save_playlist,
            db,
            user,
            f"{coll.title} — {name}" if is_likes else coll.title,
            f"Импортировано из {source_label}" + (" (избранное)" if is_likes else ""),
            cover or coll.cover_url,
            imports,
            progress.saved_step,
            payload.add_to_favorites,
        )
        created.append(playlist)
        imported += count

    if not created:
        raise HTTPException(
            status_code=422,
            detail="Не удалось сделать играбельным ни один трек из профиля",
        )

    await _refresh_flow_after_import(user.id, request, explicit_signal=payload.add_to_favorites)
    await progress.update(
        stage="done",
        collections_done=len(collections),
        imported=imported,
        skipped=skipped,
        playlist_ids=[p.id for p in created],
    )
    playlists = [PlaylistResponse.model_validate(p) for p in created]
    return ImportResult(
        playlist=playlists[0],
        playlists=playlists,
        imported=imported,
        matched=matched,
        skipped=skipped,
    )


async def _refresh_flow_after_import(
    user_id: UUIDString, request: Request, explicit_signal: bool = False
) -> None:
    """Коллекция поменяла вкус: сбросить выдачу и сразу пересчитать порцию
    волны. Импорт в онбординге (53-й на проде, 145 с) заканчивается прямо
    перед первой волной — без этого её считали бы вживую."""
    invalidate_recommendation_cache(user_id)
    if explicit_signal:
        mark_flow_signal(user_id, "explicit")
    await asyncio.to_thread(invalidate_flow_ready, user_id)
    await asyncio.to_thread(
        flow.request_precompute_blocking, user_id, str(request.base_url).rstrip("/")
    )


@router.post("", response_model=ImportResult)
@router.post("/", response_model=ImportResult)
async def import_collection(
    payload: ImportRequest,
    request: Request,
    current_user=Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Импортирует коллекцию/трек в новый плейлист пользователя.

    Профиль Yandex Music — несколько плейлистов разом (см. _import_yandex_profile).
    """
    url = payload.url.strip()
    # Повторный клик по той же ссылке, пока первый импорт идёт, плодил копии
    # плейлиста (у юзера с плейлистом на 4 тыс. треков — пять одинаковых).
    for running in await asyncio.to_thread(_user_imports_sync, current_user.id):
        if (
            running.get("url") == url
            and running.get("stage") not in ("done", "error")
            and not running.get("stalled")
        ):
            raise HTTPException(
                status_code=409,
                detail="Эта ссылка уже импортируется — дождитесь окончания",
            )
    progress = _Progress(current_user.id, payload.import_id, url)
    await progress.update()
    try:
        return await _import(payload, request, current_user, db, progress)
    except HTTPException as exc:
        await progress.update(stage="error", error=str(exc.detail))
        raise
    except Exception:
        await progress.update(stage="error", error="Внутренняя ошибка импорта")
        raise


async def _import(
    payload: ImportRequest, request: Request, current_user, db: Session, progress: _Progress
) -> ImportResult:
    url = await _normalize_url(payload.url)
    source, kind = _detect(url)

    if source == "yandex" and kind == "profile":
        return await _import_yandex_profile(payload, request, url, current_user, db, progress)

    imports: List[ExternalTrackImport] = []
    matched = 0
    skipped = 0
    title = cover = None

    native = None
    if source == "soundcloud" and kind == "playlist":
        native = await _soundcloud_playlist_native(request, url)
    elif source == "ytmusic" and kind == "playlist":
        native = await _ytmusic_playlist_native(url)

    if native:
        title, cover, imports = native
    else:
        title, cover, entries = await _extract_collection(request, url, source, kind)
        if not entries:
            raise HTTPException(status_code=404, detail="По ссылке не найдено треков")
        await progress.update(stage="matching", total=len(entries), collection=title)
        imports, matched, skipped = await _resolve_entries(
            request, source, entries, on_done=progress.step
        )

    if not imports:
        raise HTTPException(
            status_code=422,
            detail="Не удалось сделать играбельным ни один трек из коллекции",
        )

    await progress.update(
        stage="saving",
        total=progress.state["total"] or len(imports),
        saved=0,
        save_total=len(imports),
    )
    new_playlist, imported = await asyncio.to_thread(
        _save_playlist,
        db,
        current_user,
        payload.playlist_name or title or "Импортированный плейлист",
        f"Импортировано из {_SOURCE_LABELS.get(source, source)}"
        + (" (избранное)" if kind == "likes" else ""),
        cover,
        imports,
        progress.saved_step,
        payload.add_to_favorites,
    )
    await _refresh_flow_after_import(current_user.id, request, explicit_signal=payload.add_to_favorites)
    await progress.update(
        stage="done",
        done=progress.state["total"],
        imported=imported,
        skipped=skipped,
        playlist_ids=[new_playlist.id],
    )
    playlist = PlaylistResponse.model_validate(new_playlist)

    return ImportResult(
        playlist=playlist,
        playlists=[playlist],
        imported=imported,
        matched=matched,
        skipped=skipped,
    )
