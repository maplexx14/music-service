import asyncio
import base64
import binascii
import logging
import os
import re
import uuid
from typing import List, NamedTuple, Optional
from urllib.parse import urljoin, urlparse

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import RedirectResponse

from app.cache import get_cache_async, set_cache_async
from app.provider_work import audio_call, provider_call
from app.artist_utils import is_derivative_title, names_whole_artist, resolve_track_artist
from app.lang import is_cyrillic
from app.soundcloud_urls import is_soundcloud_track_url
from app.routers.ytdlp import (
    CACHE_DIR,
    MEDIA_TYPES,
    TrackUnavailable,
    TransientResolveError,
    _cached_file,
    _enforce_cache_limit,
    _mask_proxy,
    _serve_file,
    cached_ydl,
    clean_title,
    schedule_prefetch,
    prefetch_is_ready,
    single_flight_resolve,
    stream_cached_audio,
)
from app.schemas import (
    ExternalPlaylistDetail,
    ExternalPlaylistResponse,
    ExternalTrackResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter()

# Таймауты сетевых операций yt-dlp. Без socket_timeout yt-dlp оставляет сокет на
# дефолте Python (None) и ждёт таймаут ОС, а сверху накладывает свои ретраи:
# при деградации сети до SoundCloud один поиск уходил на десятки секунд (замер:
# /api/soundcloud/search 0.5с в норме против 52с при сбое api-v2). У YouTube-пути
# такой предел стоит с самого начала (см. ytdlp._SOCKET_TIMEOUT).
_SC_SOCKET_TIMEOUT = 8
# Общий бюджет фолбэка на yt-dlp. socket_timeout ограничивает ОДНУ операцию,
# а экстрактор делает их несколько (резолв client_id, сам поиск), поэтому
# суммарное время ограничиваем отдельно: /api/recommendations/ веерит несколько
# поисков сразу, и один флапающий источник не должен вешать главную.
_SC_SEARCH_BUDGET = 10

# ─── Прокси для метаданных SoundCloud ───
#
# ПОКА ВЫКЛЮЧЕН: обе переменные закомментированы в docker-compose.yml и
# docker-compose.prod.yml, поэтому soundcloud_proxy() отдаёт None и весь путь
# идёт прямым выходом. Механизм оставлен целиком — чтобы включить, достаточно
# раскомментировать SOUNDCLOUD_PROXY_FILE и прописать выход
# (invidious/proxy-pool/pick-soundcloud-proxy.sh), перезапуск не нужен.
#
# Провайдер режет SoundCloud целиком: soundcloud.com не открывается вообще
# (ConnectTimeout, проверено и с хоста, мимо Docker), а api-v2 с ВАЛИДНЫМ
# client_id отвечает 403 на прямой запрос и 200 через прокси. То есть закрыт
# весь метаданный путь, а не один хост, поэтому проксировать надо и скрейп
# client_id, и все запросы к api-v2.
#
# Знак намеренно свой, а не общий STREAM_PROXY (см. ytdlp.stream_proxy): тот
# включает платный выход для скачивания googlevideo, и починка метаданных
# SoundCloud не должна попутно загонять туда весь YouTube-трафик.
#
# Само аудио SoundCloud (playback.media-streaming.soundcloud.cloud) остаётся
# прямым: byte-range запрос отдаёт 200 и мимо прокси, и через него, то есть к
# IP выхода ссылка не привязана — в отличие от googlevideo. Поэтому
# ytdlp.proxy_for_url менять не нужно, и платный трафик тратится только на
# JSON метаданных.
_SC_PROXY_STATIC = os.getenv("SOUNDCLOUD_PROXY", "").strip()
# Файл важнее переменной, ровно как у стрим-прокси: активный выход пишет
# сторонний скрипт ротации, а бэкенд перечитывает файл по mtime — смена прокси
# не требует перезапуска контейнера.
_SC_PROXY_FILE = os.getenv("SOUNDCLOUD_PROXY_FILE", "").strip()
# (mtime, url) последнего чтения файла; -1.0 — «ещё не читали».
_sc_proxy_cache: tuple[float, Optional[str]] = (-1.0, None)


def soundcloud_proxy() -> Optional[str]:
    """Прокси для api-v2 и скрейпа client_id или None (прямой выход).

    Читает первую непустую строку не с ``#`` из ``SOUNDCLOUD_PROXY_FILE`` и
    перечитывает только при смене mtime: вызывается на каждый запрос к api-v2,
    так что дешёвый stat вместо открытия файла здесь принципиален.
    """
    global _sc_proxy_cache
    if not _SC_PROXY_FILE:
        return _SC_PROXY_STATIC or None
    try:
        mtime = os.path.getmtime(_SC_PROXY_FILE)
    except OSError:
        return _SC_PROXY_STATIC or None
    cached_mtime, cached = _sc_proxy_cache
    if mtime != cached_mtime:
        cached = None
        try:
            with open(_SC_PROXY_FILE, encoding="utf-8") as fh:
                for line in fh:
                    line = line.strip()
                    if line and not line.startswith("#"):
                        cached = line
                        break
        except OSError as exc:
            logger.warning("SoundCloud proxy file unreadable: %s", exc)
        _sc_proxy_cache = (mtime, cached)
        logger.info("SoundCloud proxy reloaded: %s", _mask_proxy(cached))
    return cached or _SC_PROXY_STATIC or None


def _sc_ydl_opts(opts: dict) -> dict:
    """Опции yt-dlp с прокси для SoundCloud, если он настроен.

    Ключ добавляется только когда прокси есть: с ``proxy`` в опциях yt-dlp
    перестаёт смотреть на переменные окружения, и без этой проверки поведение
    ненастроенного стенда изменилось бы молча.
    """
    proxy = soundcloud_proxy()
    return {**opts, "proxy": proxy} if proxy else opts


def _metric_count(value) -> int:
    if isinstance(value, str):
        raw = value.strip().lower().replace(",", "")
        match = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*([kmb])?", raw)
        if match:
            try:
                multiplier = {"k": 1_000, "m": 1_000_000, "b": 1_000_000_000}.get(
                    match.group(2), 1
                )
                return max(0, int(float(match.group(1)) * multiplier))
            except (TypeError, ValueError, OverflowError):
                return 0
    try:
        return max(0, int(value or 0))
    except (TypeError, ValueError):
        return 0

# Резолв SoundCloud идёт через yt-dlp (тот же движок, что и YouTube Music).
# Отдельного SDK/ключа не нужно — yt-dlp сам добывает client_id.

# Подписанный cf-media URL SoundCloud живёт всего ~4-5 минут (в отличие от
# googlevideo-ссылок YouTube, живущих часами). Кэшировать его на часы нельзя:
# из кэша прилетал бы заведомо протухший URL → 403 от CDN → трек, «который
# только что играл», переставал запускаться. TTL держим заметно ниже срока
# подписи, чтобы отданный из кэша URL всегда имел запас валидности на старт
# стрима и докачку (полностью проигранный трек оседает в диск-кэше и дальше
# отдаётся с диска, без CDN). Дедуп прогрев→клик (секунды) этот TTL сохраняет.
_RESOLVE_TTL = 120
_UNAVAILABLE_TTL = 600
_TRANSIENT_TTL = 25

# Предохранитель на HLS-ремукс: ffmpeg обрежет вывод на этом размере. Тот же
# смысл, что у ARCHIVE_MAX_AUDIO_BYTES в external_archive — многочасовой микс
# не должен занять весь дисковый кэш.
_HLS_MAX_BYTES = int(os.getenv("ARCHIVE_MAX_AUDIO_BYTES", str(60 * 1024 * 1024)))


def _declared_artist(entry: dict) -> str:
    """Исполнитель из метаданных yt-dlp (не имя аккаунта). '' — метаданных нет."""
    artists = entry.get("artists") or []
    name = ", ".join(a for a in artists if a).strip()
    return name or (entry.get("artist") or "").strip()


def _thumb(entry: dict) -> Optional[str]:
    thumbs = entry.get("thumbnails") or []
    if thumbs:
        return thumbs[-1].get("url")
    return entry.get("thumbnail")


def _encode_token(track_id: str, permalink: str) -> str:
    """Кладёт id и permalink в безопасный для URL токен.

    Для резолва yt-dlp нужен permalink (в нём есть слуг пользователя), а для
    имени кэш-файла — стабильный числовой id. Упаковываем оба в один токен пути.
    """
    raw = f"{track_id}|{permalink}".encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _decode_token(token: str) -> tuple[str, str]:
    pad = "=" * (-len(token) % 4)
    try:
        raw = base64.urlsafe_b64decode(token + pad).decode("utf-8")
        track_id, permalink = raw.split("|", 1)
    except (binascii.Error, ValueError, UnicodeDecodeError) as exc:
        raise HTTPException(status_code=400, detail="Некорректный id") from exc
    if not is_soundcloud_track_url(track_id, permalink):
        raise HTTPException(status_code=400, detail="Некорректный id")
    return track_id, permalink


def _normalize(request: Request, entry: dict) -> Optional[ExternalTrackResponse]:
    track_id = entry.get("id")
    permalink = entry.get("webpage_url") or entry.get("url")
    # SoundcloudIE accepts both public permalinks and the numeric API track URLs
    # supplied by flat playlist entries. Do not create a token the decoder rejects.
    if not track_id or not permalink or not is_soundcloud_track_url(str(track_id), permalink):
        return None

    base_url = str(request.base_url).rstrip("/")
    token = _encode_token(str(track_id), permalink)
    # Имя аккаунта — последний резерв: у перезаливщика оно не имя исполнителя
    # (см. artist_utils.resolve_track_artist).
    artist, title = resolve_track_artist(
        entry.get("title") or "Unknown",
        uploader=entry.get("uploader") or "",
        declared=_declared_artist(entry),
    )
    return ExternalTrackResponse(
        id=f"soundcloud:{track_id}",
        source="soundcloud",
        external_id=str(track_id),
        title=clean_title(title),
        artist=artist,
        album=None,
        duration=int(entry.get("duration") or 0),
        cover_url=_thumb(entry),
        stream_url=f"{base_url}/api/soundcloud/stream/{token}",
        download_url=None,
        download_allowed=False,
        genre=entry.get("genre") or None,
        play_count=_metric_count(
            entry.get("playback_count") or entry.get("view_count")
        ),
    )


def entry_to_import(request: Request, entry: dict) -> Optional["ExternalTrackImport"]:
    """yt-dlp entry (из поиска/плейлиста/профиля) → ExternalTrackImport.

    Нативная материализация SoundCloud-трека: тот же токен-URL, что и в поиске.
    Используется импортером. Возвращает None, если entry не резолвится в трек.
    """
    from app.schemas import ExternalTrackImport

    track = _normalize(request, entry)
    if track is None:
        return None
    return ExternalTrackImport(
        source=track.source,
        external_id=track.external_id,
        title=track.title,
        artist=track.artist,
        album=track.album,
        duration=track.duration,
        cover_url=track.cover_url,
        stream_url=track.stream_url,
        genre=track.genre,
    )


# --- Быстрый поиск через api-v2 -------------------------------------------
# SoundcloudSearchIE в yt-dlp делает по HTTP-запросу на каждый найденный трек
# (~0.3с/трек → ~10с на выдачу из 30), из-за чего весь агрегатный поиск ждал
# SoundCloud. Прямой запрос к api-v2 /search/tracks отдаёт ту же выдачу одним
# запросом (~0.4с) через уже имеющийся _api_get (client_id в Redis, авто-
# обновление при 401/403). yt-dlp остаётся фолбэком на случай смены API.


def _api_artist_title(item: dict) -> tuple[str, str]:
    """(исполнитель, название) из полного объекта трека api-v2.

    publisher_metadata — метаданные дистрибуции самого правообладателя, они
    точнее и имени аккаунта, и разбора заголовка. Их нет у любительских
    загрузок — там опознаём перезаливщика по заголовку «Артист - Название»
    (см. artist_utils.resolve_track_artist).
    """
    publisher = item.get("publisher_metadata") or {}
    return resolve_track_artist(
        item.get("title") or "Unknown",
        uploader=(item.get("user") or {}).get("username") or "",
        declared=publisher.get("artist") or "",
        album=publisher.get("album_title") or "",
    )


def _normalize_api(request: Request, item: dict) -> Optional[ExternalTrackResponse]:
    """Трек из api-v2 /search/tracks → ExternalTrackResponse."""
    track_id = item.get("id")
    permalink = item.get("permalink_url") or ""
    if not track_id or "soundcloud.com/" not in permalink:
        return None
    artwork = item.get("artwork_url") or (item.get("user") or {}).get("avatar_url")
    if artwork:
        # api отдаёт превью -large (100x100) — просим 500x500.
        artwork = artwork.replace("-large.", "-t500x500.")
    base_url = str(request.base_url).rstrip("/")
    token = _encode_token(str(track_id), permalink)
    artist, title = _api_artist_title(item)
    return ExternalTrackResponse(
        id=f"soundcloud:{track_id}",
        source="soundcloud",
        external_id=str(track_id),
        title=clean_title(title),
        artist=artist,
        album=None,
        duration=int((item.get("duration") or 0) / 1000),
        cover_url=artwork,
        stream_url=f"{base_url}/api/soundcloud/stream/{token}",
        download_url=None,
        download_allowed=False,
        genre=item.get("genre") or None,
        play_count=_metric_count(
            item.get("playback_count") or item.get("view_count")
        ),
    )


async def _search_api(request: Request, q: str, limit: int) -> List[ExternalTrackResponse]:
    data = await _api_get("/search/tracks", {"q": q, "limit": limit})
    if not isinstance(data, dict):
        raise RuntimeError("SoundCloud api-v2 search returned no data")
    results: List[ExternalTrackResponse] = []
    for item in data.get("collection") or []:
        # Go+-треки анонимному клиенту SoundCloud отдаёт 30-секундным превью,
        # монетизированные — под DRM. В выдаче они выглядели обычными треками
        # (длительность 0:30) и играли обрывок; та же запись почти всегда есть
        # в выдаче ytmusic и играет целиком (Deezer/Soulseek/YouTube).
        if not _is_full_stream(item):
            continue
        track = _normalize_api(request, item)
        if track:
            results.append(track)
        if len(results) >= limit:
            break
    return results


async def related_soundcloud_tracks(
    request: Request, track_id: str, limit: int = 25
) -> List[ExternalTrackResponse]:
    """Нативное радио SoundCloud (api-v2 /tracks/{id}/related) с фильтром полных стримов."""
    try:
        data = await _api_get(f"/tracks/{track_id}/related", {"limit": limit})
    except Exception as exc:  # noqa: BLE001
        logger.debug("SoundCloud related failed for %s: %s", track_id, exc)
        return []
    if not isinstance(data, dict):
        return []
    results: List[ExternalTrackResponse] = []
    for idx, item in enumerate(data.get("collection") or []):
        if not _is_full_stream(item):
            continue
        track = _normalize_api(request, item)
        if track:
            track.provider_rank = idx + 1
            results.append(track)
        if len(results) >= limit:
            break
    return results


def _search_blocking(q: str, limit: int) -> list:
    # Переиспользуем YoutubeDL в рамках потока (см. ytdlp.cached_ydl) —
    # конструктор на каждый поиск заново грузил бы реестр экстракторов.
    opts = _sc_ydl_opts(
        {
            "quiet": True,
            "no_warnings": True,
            "extract_flat": True,  # только метаданные, без резолва аудио (быстро)
            "skip_download": True,
            "noplaylist": True,
            "socket_timeout": _SC_SOCKET_TIMEOUT,
        }
    )
    # Прокси — часть ключа кэша: инстанс переживает вызовы внутри потока, и
    # после ротации выхода закэшированный YoutubeDL иначе продолжал бы ходить
    # через уже снятый прокси.
    ydl = cached_ydl(("soundcloud:search", opts.get("proxy")), opts)
    info = ydl.extract_info(f"scsearch{limit}:{q}", download=False)
    return (info or {}).get("entries") or []


# Кэш выдачи поиска. Страница артиста и поиск ходят сюда на каждый заход, а
# это ~1с через прокси (платный трафик); выдача по строке меняется медленно.
_SEARCH_CACHE_TTL = 6 * 3600


async def search_soundcloud(
    request: Request,
    q: str,
    limit: int = 20,
) -> List[ExternalTrackResponse]:
    """Поиск по SoundCloud: быстрый api-v2, при сбое — фолбэк на yt-dlp.

    Выдача кэшируется коротко. base_url — часть ключа: в stream_url зашит
    хост, через который пришёл запрос (прод и туннель — разные адреса).
    """
    base_url = str(request.base_url).rstrip("/")
    normalized_q = " ".join((q or "").lower().split())
    cache_key = f"soundcloud:search:v1:{base_url}:{normalized_q}:{limit}"
    cached = await get_cache_async(cache_key)
    if cached is not None:
        return [ExternalTrackResponse(**t) for t in cached]

    results = await _search_soundcloud_uncached(request, q, limit)
    # Пустую выдачу не кэшируем: чаще это сбой провайдера, а не «ничего нет».
    if results:
        await set_cache_async(
            cache_key, [t.model_dump(mode="json") for t in results], expire=_SEARCH_CACHE_TTL
        )
    return results


_SC_UNHEALTHY_KEY = "sc:search:unhealthy"
_SC_UNHEALTHY_TTL = 300


async def _search_soundcloud_uncached(
    request: Request,
    q: str,
    limit: int,
) -> List[ExternalTrackResponse]:
    if await get_cache_async(_SC_UNHEALTHY_KEY):
        return []
    try:
        return await _search_api(request, q, limit)
    except Exception as exc:  # noqa: BLE001 — сменилась разметка/API, идём в yt-dlp
        logger.warning("SoundCloud api-v2 search failed (%s), falling back to yt-dlp", exc)

    try:
        raw = await asyncio.wait_for(
            provider_call(_search_blocking, q, limit),
            timeout=_SC_SEARCH_BUDGET,
        )
    except asyncio.TimeoutError:
        # Поток отменить нельзя, он доработает сам — socket_timeout не даст ему
        # висеть долго. Ставим circuit-breaker на 5 мин, чтобы не выжигать _foreground пул.
        logger.warning(
            "SoundCloud yt-dlp fallback exceeded %ss for %r", _SC_SEARCH_BUDGET, q
        )
        await set_cache_async(_SC_UNHEALTHY_KEY, True, expire=_SC_UNHEALTHY_TTL)
        return []
    except Exception:  # noqa: BLE001 — нет сети / yt-dlp не установлен
        logger.exception("SoundCloud search failed")
        await set_cache_async(_SC_UNHEALTHY_KEY, True, expire=_SC_UNHEALTHY_TTL)
        return []

    results: List[ExternalTrackResponse] = []
    for entry in raw:
        track = _normalize(request, entry)
        if track:
            results.append(track)
        if len(results) >= limit:
            break
    return results


def _pick_progressive(info: dict) -> Optional[dict]:
    """Выбирает прогрессивный (http) аудио-формат.

    HLS-плейлисты (m3u8_native) наш стрим-прокси отдавать не умеет — берём
    только цельный http/https-файл, предпочитая больший битрейт и mp3/m4a.
    """
    formats = info.get("formats") or []
    progressive = [
        f
        for f in formats
        if f.get("acodec") not in (None, "none")
        and f.get("url")
        and f.get("protocol") in ("http", "https")
    ]
    if not progressive:
        return None
    progressive.sort(
        key=lambda f: (f.get("abr") or 0, 1 if f.get("ext") in ("mp3", "m4a") else 0),
        reverse=True,
    )
    return progressive[0]


def _resolve_blocking(permalink: str) -> tuple[str, str, Optional[int]]:
    import yt_dlp

    # Переиспользуем YoutubeDL в рамках потока — конструктор грузит реестр
    # экстракторов заново на каждый вызов, это заметная накладная трата
    # (см. ytdlp.cached_ydl).
    opts = _sc_ydl_opts(
        {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
            "noplaylist": True,
            # См. ytdlp._extract_with_clients: без format дефолтный селектор
            # может не смэтчиться и упасть с "Requested format is not
            # available" ещё до того, как _pick_progressive выберет формат.
            "format": "bestaudio/best",
            # И подстраховка: даже если селектор не смэтчился, не кидаем
            # ошибку — формат всё равно выбирает _pick_progressive.
            "ignore_no_formats_error": True,
            "socket_timeout": _SC_SOCKET_TIMEOUT,
        }
    )
    # Прокси в ключе кэша — см. _search_blocking.
    ydl = cached_ydl(("soundcloud", opts.get("proxy")), opts)
    try:
        info = ydl.extract_info(permalink, download=False)
    except yt_dlp.utils.DownloadError as exc:
        raise RuntimeError(str(exc)) from exc

    fmt = _pick_progressive(info or {})
    if not fmt:
        raise RuntimeError("нет прогрессивного аудио-формата")
    ext = "." + (fmt.get("ext") or "mp3").lower()
    size = fmt.get("filesize")
    total = int(size) if isinstance(size, (int, float)) and size > 0 else None
    return fmt["url"], ext, total


async def _resolve_cached(
    track_id: str, permalink: str, force: bool = False
) -> tuple[str, str, Optional[int], bool]:
    """Резолв прямого URL с кэшем в Redis.

    Явно недоступный трек даёт TrackUnavailable, остальные ошибки резолва —
    TransientResolveError: сбой yt-dlp или сети не должен превращаться в 404.

    Четвёртый элемент — ``fresh`` (см. аналогичное поле в ytdlp._resolve_cached).
    """
    key = f"soundcloud:resolve:{track_id}"
    cached = None if force else await get_cache_async(key)
    if cached:
        if cached.get("unavailable"):
            # Не используем отрицательный кэш старых версий: он мог быть
            # записан из-за 404 yt-dlp, хотя трек доступен в SoundCloud.
            logger.info("ignoring legacy unavailable cache entry for SoundCloud track %s", track_id)
        if cached.get("transient"):
            raise TransientResolveError(track_id)
        if cached.get("url"):
            return cached["url"], cached.get("ext", ".mp3"), cached.get("total"), False

    # Однополётность (см. ytdlp.single_flight_resolve): прогрев и настоящий
    # /stream-GET часто метят в один и тот же трек почти одновременно — не
    # гоняем два параллельных yt-dlp-резолва.
    return await single_flight_resolve(
        f"soundcloud:{track_id}",
        lambda: _resolve_and_cache(track_id, permalink, key),
    )


class _NoProgressiveStream(RuntimeError):
    """У трека нет прогрессивного MP3-потока (не DRM — пробуем HLS напрямую)."""


async def _resolve_and_cache(
    track_id: str, permalink: str, key: str
) -> tuple[str, str, Optional[int], bool]:
    try:
        url, ext, total = await audio_call(_resolve_blocking, permalink)
    except Exception as ytdlp_exc:  # noqa: BLE001
        try:
            url, ext, total = await _resolve_via_api(track_id)
            logger.info("SoundCloud API fallback resolved track %s after yt-dlp failure", track_id)
        except Exception as api_exc:  # noqa: BLE001
            if isinstance(api_exc, TrackUnavailable):
                raise api_exc from ytdlp_exc
            if isinstance(api_exc, _NoProgressiveStream):
                logger.info("SoundCloud track %s has no progressive stream — handing off to HLS", track_id)
            else:
                logger.warning(
                    "SoundCloud resolve failed for %s; yt-dlp: %s; API fallback: %s",
                    track_id,
                    ytdlp_exc,
                    api_exc,
                    exc_info=True,
                )
            await set_cache_async(key, {"transient": True}, expire=_TRANSIENT_TTL)
            raise TransientResolveError(track_id) from api_exc

    await set_cache_async(key, {"url": url, "ext": ext, "total": total}, expire=_RESOLVE_TTL)
    return url, ext, total, True


@router.get("/search", response_model=List[ExternalTrackResponse])
async def search_endpoint(
    request: Request,
    q: str = Query(..., min_length=1),
    limit: int = Query(20, ge=1, le=50),
):
    return await search_soundcloud(request, q, limit)


# ---------------------------------------------------------------------------
# Поиск плейлистов (sets). yt-dlp'шный scsearch ищет только треки, поэтому
# ходим в api-v2 напрямую. client_id добываем так же, как yt-dlp: скрейпим
# скрипты с главной soundcloud.com; храним в Redis, при 401/403 обновляем.
# ---------------------------------------------------------------------------

_CLIENT_ID_KEY = "soundcloud:client_id"
_CLIENT_ID_TTL = 24 * 3600
_API_V2 = "https://api-v2.soundcloud.com"
_SHORT_LINK_HOSTS = {"on.soundcloud.com", "soundcloud.app.goo.gl"}
_WEB_HOSTS = {"soundcloud.com", "www.soundcloud.com", "m.soundcloud.com"}

# Клэмп параллельности к api-v2. Все запросы метаданных SoundCloud идут через
# ОДИН прокси-выход (soundcloud_proxy), и веер фоновых прогревов рекомендаций
# (Last.fm-резолвы, теги, поиск) мог выстрелить в него десятками запросов
# разом — а выход платный и ограниченный. Очередь тут дешевле, чем 403 от
# CloudFront на весь стек. Прецедент и размер — как у ytdlp._WARM_SEM.
_API_V2_SEMAPHORE = asyncio.Semaphore(8)

# Один httpx-клиент на (прокси, event loop) вместо нового на каждый запрос.
# Создание AsyncClient — это SSL-контекст с разбором certifi, ~22 мс CPU прямо
# в event loop, плюс новое TLS-рукопожатие без keep-alive. Фоновые матчи
# (schedule_ytmusic_soundcloud_match) зовут api-v2 сотнями: замер 2026-10-13 —
# половина CPU воркера под /flow уходила сюда, и loop отставал до WORKER
# TIMEOUT. Ключ по loop — как у mainstream._semaphores: пул соединений
# привязан к loop, а тесты гоняют каждый TestClient в своём. Ключ по прокси —
# ротация меняет выход, старый клиент закрываем с запасом на запросы в полёте.
_api_v2_clients: dict = {}
_API_V2_CLIENT_GRACE = 120.0


def _api_v2_client() -> "httpx.AsyncClient":
    import httpx

    loop = asyncio.get_running_loop()
    proxy = soundcloud_proxy()
    current = _api_v2_clients.get(id(loop))
    if current is not None and current[0] == proxy and current[1] is loop:
        return current[2]
    client = httpx.AsyncClient(
        # connect отдельно и коротким: недоступный/зафильтрованный api-v2
        # должен отваливаться быстро (замер: с общим timeout=15 один такой
        # вызов стоил ровно 15с), а вот чтение ответа по медленному каналу
        # ждём дольше. proxy: прямой выход к api-v2 отдаёт 403 даже с
        # валидным client_id, см. soundcloud_proxy.
        timeout=httpx.Timeout(15.0, connect=5.0),
        follow_redirects=True,
        proxy=proxy,
    )
    _api_v2_clients[id(loop)] = (proxy, loop, client)
    if current is not None and current[1] is loop:
        loop.call_later(
            _API_V2_CLIENT_GRACE, lambda old=current[2]: loop.create_task(old.aclose())
        )
    return client


def is_short_link(url: str) -> bool:
    parsed = urlparse(url or "")
    return parsed.scheme in ("http", "https") and parsed.hostname in _SHORT_LINK_HOSTS


async def resolve_short_link(url: str) -> str:
    """Мобильная ссылка → permalink, включая ключ доступа приватного плейлиста."""
    import httpx

    if not is_short_link(url):
        return url
    client = _api_v2_client()
    try:
        for _ in range(5):
            # Используем тот же прокси, что и для метаданных. Конечную страницу
            # не загружаем: для импорта нужен Location, а HTML может быть закрыт.
            response = await client.get(
                url, headers={"User-Agent": "Mozilla/5.0"}, follow_redirects=False
            )
            if not response.is_redirect or not response.headers.get("location"):
                break
            target = urljoin(url, response.headers["location"])
            parsed = urlparse(target)
            if parsed.scheme not in ("http", "https"):
                break
            if parsed.hostname in _WEB_HOSTS:
                return target
            if not is_short_link(target):
                break
            url = target
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("SoundCloud short link resolve failed: %s", type(exc).__name__)
    raise HTTPException(
        status_code=502,
        detail="Не удалось раскрыть короткую ссылку SoundCloud. Попробуйте ещё раз "
        "или скопируйте полную ссылку на soundcloud.com.",
    )


async def _scrape_client_id(client: "httpx.AsyncClient") -> Optional[str]:
    try:
        page = (await client.get("https://soundcloud.com/")).text
        script_urls = re.findall(r'<script[^>]+src="([^"]+)"', page)
        # client_id живёт в одном из последних бандлов — идём с конца.
        for src in reversed(script_urls):
            if not src.startswith("https://"):
                continue
            js = (await client.get(src)).text
            match = re.search(r'client_id\s*:\s*"([0-9a-zA-Z]{32})"', js)
            if match:
                return match.group(1)
    except Exception:  # noqa: BLE001 — сеть/разметка поменялась
        logger.exception("SoundCloud client_id scrape failed")
    return None


async def _api_get(path: str, params: dict) -> Optional[dict | list]:
    """GET к api-v2 с client_id из Redis; при 401/403 скрейпит новый и повторяет."""
    import httpx

    # Таймауты и прокси — у общего клиента, см. _api_v2_client.
    async with _API_V2_SEMAPHORE:
        client = _api_v2_client()
        client_id = await get_cache_async(_CLIENT_ID_KEY)
        for attempt in range(2):
            if not client_id:
                client_id = await _scrape_client_id(client)
                if not client_id:
                    return None
                await set_cache_async(_CLIENT_ID_KEY, client_id, expire=_CLIENT_ID_TTL)
            try:
                resp = await client.get(
                    f"{_API_V2}{path}", params={**params, "client_id": client_id}
                )
            except httpx.HTTPError:
                logger.exception("SoundCloud api-v2 request failed: %s", path)
                return None
            if resp.status_code in (401, 403) and attempt == 0:
                client_id = None  # протух — скрейпим заново и повторяем
                continue
            if resp.status_code != 200:
                logger.warning("SoundCloud api-v2 %s: HTTP %s", path, resp.status_code)
                return None
            return resp.json()
    return None


class _TranscodingGone(RuntimeError):
    """Эндпоинт транскодирования ответил 404 — этого пресета у трека больше нет."""


async def _transcoding_direct_url(transcoding_url: str) -> str:
    """Второй шаг SoundCloud: URL транскодирования → прямая ссылка на аудио.

    Транскодер отвечает либо JSON с ``url``, либо сразу 302 на CDN. Редирект
    здесь нельзя проходить автоматически: CDN-URL одноразовый/короткоживущий,
    и его 404 не является ответом эндпоинта транскодирования.
    """
    import httpx

    # proxy: эндпоинт транскодирования — тот же api-v2, закрытый для прямого
    # выхода (см. soundcloud_proxy). Проксируется только он: выданная им ссылка
    # на аудио к IP не привязана и качается напрямую. Редиректы общий клиент
    # проходит, поэтому здесь follow_redirects=False на уровне запроса.
    client = _api_v2_client()
    client_id = await get_cache_async(_CLIENT_ID_KEY)
    for attempt in range(2):
        if not client_id:
            client_id = await _scrape_client_id(client)
            if not client_id:
                raise RuntimeError("could not obtain SoundCloud client_id")
            await set_cache_async(_CLIENT_ID_KEY, client_id, expire=_CLIENT_ID_TTL)
        try:
            response = await client.get(
                transcoding_url,
                params={"client_id": client_id},
                follow_redirects=False,
                timeout=15,
            )
        except httpx.HTTPError as exc:
            raise RuntimeError("SoundCloud transcoding request failed") from exc
        if response.status_code in (401, 403) and attempt == 0:
            client_id = None
            continue
        if response.status_code == 404:
            raise _TranscodingGone("SoundCloud transcoding returned HTTP 404")
        if response.is_error:
            raise RuntimeError(f"SoundCloud transcoding returned HTTP {response.status_code}")
        direct_url = response.headers.get("location") if response.is_redirect else None
        if not direct_url:
            try:
                direct_url = response.json().get("url")
            except ValueError as exc:
                raise RuntimeError("SoundCloud transcoding returned invalid response") from exc
        if not direct_url:
            raise RuntimeError("SoundCloud transcoding response has no audio URL")
        return direct_url

    raise RuntimeError("SoundCloud client_id was rejected")


async def _resolve_via_api(track_id: str) -> tuple[str, str, Optional[int]]:
    """Получает HTTP-поток трека через api-v2, минуя web-метаданные yt-dlp.

    HLS здесь намеренно не выбираем: общий stream-прокси работает с byte-range
    HTTP-аудио, а не с m3u8-плейлистами. Трек, у которого остался только HLS,
    играется отдельным путём — см. ``resolve_hls_via_api`` и ``_stream_via_hls``.
    """
    track = await _api_get(f"/tracks/{track_id}", {})
    if not isinstance(track, dict):
        raise RuntimeError("SoundCloud API did not return track metadata")
    if track.get("access") == "blocked":
        raise TrackUnavailable(track_id)

    transcodings = ((track.get("media") or {}).get("transcodings") or [])
    # Монетизированные (policy=MONETIZE) треки SoundCloud раздаёт только как
    # посегментно зашифрованный HLS (протоколы ctr-/cbc-encrypted-hls) — это
    # DRM: yt-dlp его намеренно не расшифровывает ("This video is DRM
    # protected"), а ffmpeg не соберёт из него файл. Прогрессивный mp3-пресет у
    # таких треков ещё числится в метаданных, но его эндпоинт мёртв (404). Флаг
    # отличает «DRM, играть реально нечем» (→ TrackUnavailable → 404 → чистый
    # скип на фронте) от случайного 404 у обычного трека (→ transient → 503
    # с ретраем).
    has_drm = any(
        str(item.get("format", {}).get("protocol", "")).startswith(("ctr-", "cbc-"))
        for item in transcodings
    )
    progressive = [
        item for item in transcodings
        if item.get("url") and item.get("format", {}).get("protocol") == "progressive"
    ]
    if not progressive:
        if has_drm:
            raise TrackUnavailable(track_id)
        raise _NoProgressiveStream(f"SoundCloud track {track_id} has no progressive audio stream")
    progressive.sort(
        key=lambda item: (
            "mpeg" in str(item.get("format", {}).get("mime_type", "")),
            item.get("preset") == "mp3_1_0",
        ),
        reverse=True,
    )

    try:
        direct_url = await _transcoding_direct_url(progressive[0]["url"])
    except _TranscodingGone as exc:
        if has_drm:
            # У DRM-трека прогрессивный mp3-пресет числится в метаданных, но
            # эндпоинт отдаёт 404 (реально остался только зашифрованный HLS).
            # Играть нечем — трек недоступен.
            raise TrackUnavailable(track_id) from exc
        # У обычного трека URL транскодирования может устареть/меняться
        # независимо от самого трека — это не повод помечать удалённым.
        raise RuntimeError("SoundCloud transcoding returned HTTP 404") from exc

    mime = str(progressive[0].get("format", {}).get("mime_type", "")).lower()
    ext = ".mp3" if "mpeg" in mime else ".m4a"
    return direct_url, ext, None


async def resolve_hls_via_api(track_id: str) -> Optional[tuple[str, str]]:
    """(URL m3u8, расширение файла) для трека, у которого остался только HLS.

    Возвращает None, если пригодного HLS нет: либо транскодов нет вовсе, либо
    все они зашифрованные (DRM) — такое ffmpeg не соберёт. Тогда вызывающий код
    оставляет свою исходную ошибку резолва.
    """
    track = await _api_get(f"/tracks/{track_id}", {})
    if not isinstance(track, dict):
        return None
    if track.get("access") == "blocked":
        return None

    transcodings = ((track.get("media") or {}).get("transcodings") or [])
    # Только чистый "hls": ctr-/cbc-encrypted-hls — DRM, его не расшифровать.
    hls = [
        item for item in transcodings
        if item.get("url") and item.get("format", {}).get("protocol") == "hls"
    ]
    if not hls:
        return None
    # AAC-пресеты у SoundCloud качественнее mp3 при том же битрейте, а m4a
    # ремуксится из HLS без перекодирования. Внутри AAC берём старший битрейт
    # (aac_160k > aac_96k) — он зашит в имя пресета.
    def _preset_kbps(item: dict) -> int:
        match = re.search(r"(\d+)k", str(item.get("preset", "")))
        return int(match.group(1)) if match else 0

    hls.sort(
        key=lambda item: (
            "mp4" in str(item.get("format", {}).get("mime_type", "")),
            _preset_kbps(item),
        ),
        reverse=True,
    )
    try:
        m3u8_url = await _transcoding_direct_url(hls[0]["url"])
    except Exception:  # noqa: BLE001 — нет HLS-ссылки: пусть останется исходная ошибка
        logger.warning("SoundCloud HLS transcoding unavailable for %s", track_id, exc_info=True)
        return None

    mime = str(hls[0].get("format", {}).get("mime_type", "")).lower()
    ext = ".mp3" if "mpeg" in mime else ".m4a"
    return m3u8_url, ext


# ---------------------------------------------------------------------------
# DRM-треки → тот же трек в YouTube Music.
#
# Монетизированные загрузки (policy=MONETIZE) SoundCloud отдаёт только как
# FairPlay-HLS (METHOD=SAMPLE-AES, skd://…): прогрессивный mp3-пресет ещё
# числится в transcodings, но его эндпоинт мёртв (404), а yt-dlp говорит прямо
# — "This video is DRM protected". Играть с SoundCloud тут нечем, и раньше
# такой трек просто скипался. Но сама запись обычно есть в YouTube
# Music, где стрим не зашифрован, поэтому вместо скипа отдаём 307 на
# /api/ytdlp/stream/{videoId} — браузер идёт по редиректу сам, а весь путь
# кэша/прогрева/архивации дальше работает как у обычного ytmusic-трека.
#
# Подменяем ТОЛЬКО точное совпадение: артист и название совпали, длительность
# в пределах _MATCH_DURATION_TOLERANCE. Иначе на «Andante Risoluto» Бритела
# прилетел бы кавер London Music Works (1:27 против 2:29) или пиано-кавер —
# то есть пользователь молча слушал бы не ту запись. Не прошло порог — прежний
# честный 404 и чистый скип на фронте.
# ---------------------------------------------------------------------------

# Матч устойчив (мы его не переопределяем при каждом Range-запросе), поэтому
# кэшируем надолго. Отрицательный результат — короче: каталог YouTube Music
# пополняется, и «сегодня не нашли» не значит «не найдём никогда».
_MATCH_TTL = 7 * 24 * 3600
_MATCH_MISS_TTL = 6 * 3600
# ±5 с: у той же записи длительность на двух сервисах расходится на секунду-две
# (разный трим тишины в начале/конце), а кавер/радио-версия отличается сильнее.
_MATCH_DURATION_TOLERANCE = 5


def _match_key(text: str) -> str:
    """Название/имя артиста → форма для сравнения между сервисами.

    Регистр, пунктуация и служебные скобочные суффиксы у одной и той же записи
    на SoundCloud и в YouTube Music расходятся ("Succession - Andante Risoluto"
    против "Andante Risoluto (From \\"Succession\\")"), поэтому сравниваем
    только буквы и цифры.
    """
    return re.sub(r"[^a-z0-9а-яё]+", "", (text or "").lower())


def _is_exact_match(
    candidate,
    title: str,
    artist: str,
    duration: int,
    *,
    tolerance: int = _MATCH_DURATION_TOLERANCE,
) -> bool:
    """Точно ли ytmusic-кандидат — та же запись, что и DRM-трек SoundCloud.

    Требуем совпадения артиста, названия и длительности одновременно: любого
    из признаков по отдельности мало (у кавера то же название и тот же артист
    в метаданных, но другая длительность; у ремастера — та же длительность и
    другое название).

    tolerance — окно по длительности в секундах. По умолчанию soundcloud-шное
    ±5с; Soulseek передаёт шире (см. soulseek._MATCH_DURATION_TOLERANCE): у
    пиров свои рипы, и прегэп/трим тишины расходятся сильнее.
    """
    if duration <= 0 or not candidate.duration:
        return False
    if abs(candidate.duration - duration) > tolerance:
        return False

    cand_artist = _match_key(candidate.artist)
    want_artist = _match_key(artist)
    if not cand_artist or not want_artist:
        return False
    if (
        cand_artist != want_artist
        and want_artist not in cand_artist
        and cand_artist not in want_artist
    ):
        return False

    cand_title = _match_key(candidate.title)
    want_title = _match_key(title)
    if not cand_title or not want_title:
        return False
    # Вхождение, а не строгое равенство: у SoundCloud в названии часто есть
    # префикс сериала/релиза ("Succession - Andante Risoluto"), которого в
    # YouTube Music нет. Длительность уже отсекла чужие записи.
    return cand_title == want_title or want_title in cand_title or cand_title in want_title


def _search_youtube_blocking(query: str, limit: int = 8) -> list[dict]:
    """Плоский поиск по обычному YouTube: [{id, title, uploader, duration}].

    Каталог YouTube Music — лишь подмножество YouTube: у нишевых исполнителей
    записи часто есть только на обычном YouTube (проверено: «Врата Овертона —
    Небратья» в ytmusic отсутствует, на YouTube лежит ровно та же 240-секундная
    запись). extract_flat: нужны только метаданные для скоринга, прямой URL
    добудет обычный резолв по videoId.
    """
    import yt_dlp

    ydl = cached_ydl(
        "yt-flat-search",
        {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
            "extract_flat": True,
            "socket_timeout": _SC_SOCKET_TIMEOUT,
        },
    )
    try:
        info = ydl.extract_info(f"ytsearch{limit}:{query}", download=False)
    except yt_dlp.utils.DownloadError:
        logger.warning("plain-YouTube search failed for %r", query, exc_info=True)
        return []
    return [e for e in (info or {}).get("entries") or [] if e.get("id")]


def _youtube_entry_matches(entry: dict, title: str, artist: str, duration: int) -> bool:
    """Точно ли ролик с обычного YouTube — та же запись.

    Порог строже, чем у ytmusic: у YouTube нет отдельного поля артиста, поэтому
    имя исполнителя ищем в названии ролика (у реаплоада канал произвольный —
    «CuberGuesser» и т.п.), а название и длительность проверяем как обычно.
    Реаплоад той же записи — это ровно то, что нам нужно; slowed/reverb и
    «Анонс» отсекаются по длительности.
    """
    dur = entry.get("duration")
    if duration <= 0 or not isinstance(dur, (int, float)) or dur <= 0:
        return False
    if abs(int(dur) - duration) > _MATCH_DURATION_TOLERANCE:
        return False

    haystack = _match_key(f"{entry.get('title') or ''} {entry.get('uploader') or ''}")
    want_title = _match_key(title)
    want_artist = _match_key(artist)
    if not haystack or not want_title or not want_artist:
        return False
    # И название, и артист должны присутствовать: только вместе они отличают
    # ту же запись от одноимённого трека другого исполнителя.
    return want_title in haystack and want_artist in haystack


async def find_ytmusic_equivalent(track_id: str) -> Optional[str]:
    """videoId той же записи в YouTube Music для DRM-трека SoundCloud.

    None — точного совпадения нет (или поиск недоступен): вызывающий код
    оставляет свой 404, и фронт скипает трек, как раньше.
    """
    from app.routers import ytdlp

    key = f"soundcloud:ytmatch:{track_id}"
    cached = await get_cache_async(key)
    if cached:
        # Промах тоже кэшируем — иначе каждый Range-запрос браузера гонял бы
        # поиск в YouTube Music заново.
        return cached.get("video_id") or None

    track = await _api_get(f"/tracks/{track_id}", {})
    if not isinstance(track, dict):
        return None
    title = clean_title(track.get("title") or "")
    artist = (track.get("user") or {}).get("username") or ""
    duration = round((track.get("duration") or 0) / 1000)
    if not title or not artist:
        return None

    video_id = None
    try:
        # Ищем через нижний слой ytmusicapi, а не search_ytmusic: тому нужен
        # Request только чтобы собрать stream_url, а здесь достаточно
        # videoId — так матч доступен и из prefetch-эндпоинтов, где Request
        # для базового URL не нужен.
        if ytdlp._ytmusic is None:
            return None
        raw = await provider_call(
            ytdlp._ytmusic.search, f"{artist} {title}", "songs", None, 5
        )
        for item in raw or []:
            candidate = ytdlp._normalize(item)
            if candidate and _is_exact_match(candidate, title, artist, duration):
                video_id = candidate.external_id
                break

        if not video_id:
            # В YouTube Music записи нет — пробуем обычный YouTube. У нишевых
            # исполнителей это единственное место, где она лежит, а играется
            # она тем же /api/ytdlp/stream/{videoId}: эндпоинт резолвит любой
            # videoId, а не только из каталога Music.
            entries = await provider_call(
                _search_youtube_blocking, f"{artist} {title}"
            )
            for entry in entries:
                if _youtube_entry_matches(entry, title, artist, duration):
                    video_id = entry["id"]
                    break
    except Exception:  # noqa: BLE001 — поиск не должен ломать отдачу 404
        logger.exception("ytmusic fallback search failed for SoundCloud track %s", track_id)
        return None

    await set_cache_async(
        key,
        {"video_id": video_id},
        expire=_MATCH_TTL if video_id else _MATCH_MISS_TTL,
    )
    if video_id:
        logger.info(
            "SoundCloud DRM track %s (%s — %s) matched to ytmusic %s",
            track_id, artist, title, video_id,
        )
    else:
        logger.info("no ytmusic equivalent for DRM SoundCloud track %s", track_id)
    return video_id


# ---------------------------------------------------------------------------
# Обратное направление той же подмены: ytmusic остаётся каталогом метаданных,
# а аудио той же записи (название + артист + длительность) качаем с SoundCloud.
# Матч ищется ЗАРАНЕЕ, из поисковых эндпоинтов ytmusic: у /stream/{video_id}
# метаданных трека нет — только videoId, поэтому стрим проверяет один кэш.
# ---------------------------------------------------------------------------

class _ScMatchCandidate(NamedTuple):
    """Кандидат из /search/tracks в форме, понятной _is_exact_match."""

    title: str
    artist: str
    duration: int


def _is_full_stream(item: dict) -> bool:
    """Отдаёт ли SoundCloud этот трек целиком, без DRM, по данным выдачи поиска.

    Только такой матч можно ставить ВПЕРЕДИ YouTube (см. ytdlp.stream_ytmusic):
    Go+-треки для анонимного клиента — 30-секундные превью (policy=SNIP,
    snipped-транскоды), монетизированные — зашифрованный HLS (DRM, 404 на
    резолве). Остальные матчи годятся лишь в запасные, после отказа YouTube.
    """
    if item.get("access") not in (None, "playable"):
        return False
    if str(item.get("policy") or "").upper() in ("SNIP", "BLOCK"):
        return False
    transcodings = (item.get("media") or {}).get("transcodings") or []
    protocols = [str((t.get("format") or {}).get("protocol") or "") for t in transcodings]
    if any(p.startswith(("ctr-", "cbc-")) for p in protocols):
        return False
    return any(
        not t.get("snipped") and p in ("progressive", "hls")
        for t, p in zip(transcodings, protocols)
    )


_SC_MATCH_VERSION = 2


async def find_soundcloud_equivalent(
    video_id: str, title: str, artist: str, duration: int
) -> Optional[tuple[str, str]]:
    """(track_id, permalink) той же записи в SoundCloud для трека YouTube Music.

    None — точного совпадения нет (или поиск недоступен): вызывающий код
    остаётся на обычном скачивании с YouTube.
    """
    key = f"ytmusic:scmatch:{video_id}"
    cached = await get_cache_async(key)
    if cached and cached.get("version") == _SC_MATCH_VERSION:
        # Промах тоже кэшируем — иначе каждый запрос на стрим гонял бы
        # поиск в SoundCloud заново.
        track_id = cached.get("track_id")
        if track_id:
            return str(track_id), cached.get("permalink") or ""
        return None

    title = clean_title(title or "")
    if not title or not artist or duration <= 0:
        # Матчить нечего: без любого из трёх полей _is_exact_match всегда
        # False. Кэшируем промах, чтобы не гонять поиск на каждый вызов.
        await set_cache_async(
            key, {"track_id": None, "version": _SC_MATCH_VERSION}, expire=_MATCH_MISS_TTL
        )
        return None

    match: Optional[tuple[str, str]] = None
    full = False
    best_rank = (-1, -1, -1)
    matched_item = None
    try:
        from app.routers.aggregate import is_clean_edit

        data = await _api_get("/search/tracks", {"q": f"{artist} {title}", "limit": 8})
        if not isinstance(data, dict):
            # Поиск недоступен (прокси лёг, 403): промах не доказан — не
            # кэшируем, следующий вызов попробует снова.
            return None
        for item in data.get("collection") or []:
            track_id = str(item.get("id") or "")
            permalink = item.get("permalink_url") or ""
            if not track_id or "soundcloud.com/" not in permalink:
                continue
            cand_artist, cand_title = _api_artist_title(item)
            if not names_whole_artist(cand_artist, artist):
                continue
            # Совпадение по вхождению названия не должно пропускать clean,
            # ремикс или ускорение той же длительности.
            if is_clean_edit(cand_title) or (
                is_derivative_title(cand_title) and not is_derivative_title(title)
            ):
                continue
            candidate = _ScMatchCandidate(
                title=clean_title(cand_title),
                artist=cand_artist,
                duration=round((item.get("duration") or 0) / 1000),
            )
            if _is_exact_match(candidate, title, artist, duration):
                item_full = _is_full_stream(item)
                official = names_whole_artist(
                    (item.get("user") or {}).get("username") or "", artist
                )
                exact_title = _match_key(candidate.title) == _match_key(title)
                rank = (int(item_full), int(exact_title), int(official))
                if rank > best_rank:
                    match = (track_id, permalink)
                    full = item_full
                    best_rank = rank
                    matched_item = item
    except Exception:  # noqa: BLE001 — матч не должен ломать воспроизведение
        logger.exception("soundcloud search failed for ytmusic track %s", video_id)
        return None

    # Дистрибьютор мог заглушить слова и под флагом Explicit, в том числе
    # в Deezer. У русскоязычной записи предпочитаем SoundCloud даже своей
    # копии. Это предпочтение источника, не доказательство отсутствия цензуры
    # (проверка звука остаётся в censorship). Язык выясняем в фоне, не в стриме.
    preferred = False
    language_known = True
    if match and full and best_rank[1]:
        cand_artist, cand_title = _api_artist_title(matched_item)
        preferred = is_cyrillic(f"{artist} {title} {cand_artist} {cand_title}")
        if not preferred:
            from app import censorship

            russian = await censorship.russian_lyrics(title, artist, duration)
            preferred = russian is True
            language_known = russian is not None

    await set_cache_async(
        key,
        {
            "track_id": match[0], "permalink": match[1], "full": full,
            "preferred": preferred, "version": _SC_MATCH_VERSION,
        }
        if match
        else {"track_id": None, "version": _SC_MATCH_VERSION},
        expire=_MATCH_TTL if match and language_known else _MATCH_MISS_TTL,
    )
    if match:
        logger.info(
            "ytmusic track %s (%s — %s) matched to soundcloud %s (full=%s, preferred=%s)",
            video_id, artist, title, match[0], full, preferred,
        )
    else:
        logger.info("no soundcloud equivalent for ytmusic track %s", video_id)
    return match


async def soundcloud_match_for(
    video_id: str, full_only: bool = False, *, preferred_only: bool = False
) -> Optional[tuple[str, str]]:
    """Известный soundcloud-эквивалент ytmusic-трека.

    Только чтение кэша, без поиска: вызывается из /stream и /prefetch на
    каждый чих, поиск там неуместен (запускается заранее, из поиска ytmusic).
    ``full_only`` — только матч, который SoundCloud отдаёт целиком (см.
    _is_full_stream); записи старого формата без флага сюда не проходят.
    ``preferred_only`` — полная версия русскоязычной записи, приоритетная
    даже при наличии архивной копии или Explicit-матча из Deezer.
    """
    cached = await get_cache_async(f"ytmusic:scmatch:{video_id}")
    if not cached or not cached.get("track_id"):
        return None
    if (full_only or preferred_only) and not cached.get("full"):
        return None
    if preferred_only and not cached.get("preferred"):
        return None
    return str(cached["track_id"]), cached.get("permalink") or ""


# Сколько треков из одной выдачи уходит в фоновый матчинг: верхушка списка —
# то, что пользователь реально кликает/слушает; хвост греть незачем.
_SC_MATCH_SCHEDULE_LIMIT = 16
# Сколько /stream готов ждать идущий поиск эквивалента. Первый трек порции
# потока играет сразу после выдачи, и без ожидания матч (~1с через прокси)
# не успевал бы лечь в кэш — трек уходил бы на YouTube.
_SC_MATCH_STREAM_WAIT = 3.0
_sc_match_inflight: dict[str, asyncio.Task] = {}


def _sc_match_fields(track) -> Optional[tuple[str, str, str, int]]:
    """(video_id, title, artist, duration) ytmusic-трека.

    Понимает и объекты выдачи (поиск/каталог ytmusic), и dict'и (mix потока,
    кэш рекомендаций). None — трек не ytmusic или без external_id.
    """
    if isinstance(track, dict):
        get = track.get
    else:
        get = lambda name, default=None: getattr(track, name, default)  # noqa: E731
    if get("source") != "ytmusic":
        return None
    video_id = get("external_id")
    if not video_id:
        return None
    return str(video_id), get("title") or "", get("artist") or "", get("duration") or 0


def schedule_ytmusic_soundcloud_match(tracks) -> None:
    """Ищет soundcloud-эквиваленты ytmusic-треков в фоне (fire-and-forget).

    Вызывается из поисковых эндпоинтов ytmusic и из сборки порции потока:
    пока пользователь доходит до трека, матч уже лежит в Redis, и
    /api/ytdlp/stream/{id} отдаёт 307 на SoundCloud вместо скачивания с
    YouTube. Повторные вызовы дешёвые: промахи кэшируются на
    _MATCH_MISS_TTL, параллельные дубли режет _sc_match_inflight, а сам
    поиск ограничен _API_V2_SEMAPHORE.
    """
    for track in list(tracks)[:_SC_MATCH_SCHEDULE_LIMIT]:
        fields = _sc_match_fields(track)
        if fields is None or fields[0] in _sc_match_inflight:
            continue
        video_id, title, artist, duration = fields
        task = asyncio.create_task(_sc_match_job(video_id, title, artist, duration))
        _sc_match_inflight[video_id] = task
        task.add_done_callback(
            lambda _task, vid=video_id: _sc_match_inflight.pop(vid, None)
        )


async def _sc_match_job(
    video_id: str, title: str, artist: str, duration: int
) -> Optional[tuple[str, str]]:
    try:
        from app import soundcloud_originals

        if await soundcloud_originals.archived_path(video_id):
            return None
        return await find_soundcloud_equivalent(video_id, title, artist, duration)
    except Exception:  # noqa: BLE001 — фоновый матч, стрим его не ждёт
        logger.warning("sc match failed for ytmusic %s", video_id, exc_info=True)
        return None


async def await_soundcloud_match(
    video_id: str, timeout: float = _SC_MATCH_STREAM_WAIT, full_only: bool = False
) -> Optional[tuple[str, str]]:
    """Эквивалент из кэша; если поиск этого трека сейчас идёт — ждём его.

    До timeout, дальше — как получится (промах → вызывающий код играет с
    YouTube). shield: таймаут стрима не отменяет общий поиск — его результата
    ждут и другие вызовы.
    """
    await _wait_soundcloud_match(video_id, timeout)
    return await soundcloud_match_for(video_id, full_only=full_only)


async def _wait_soundcloud_match(video_id: str, timeout: float = _SC_MATCH_STREAM_WAIT) -> None:
    task = _sc_match_inflight.get(video_id)
    if task is not None:
        try:
            await asyncio.wait_for(asyncio.shield(task), timeout)
        except asyncio.TimeoutError:
            pass
        except Exception:  # noqa: BLE001 — матч не должен ломать стрим
            logger.warning("sc match wait failed for %s", video_id, exc_info=True)


async def preferred_soundcloud_match_for(video_id: str) -> Optional[tuple[str, str]]:
    """Русскоязычная запись: полный SoundCloud-матч раньше копии и Deezer.

    Коротко ждём уже запущенный фоновый матчинг первого трека порции.
    Поиск здесь не запускается, таймаут не отменяет общую задачу.
    """
    await _wait_soundcloud_match(video_id)
    return await soundcloud_match_for(video_id, preferred_only=True)


async def _soundcloud_match_ready(video_id: str) -> bool:
    """Готова ли soundcloud-подмена ytmusic-трека (только проверка, без поиска)."""
    match = await soundcloud_match_for(video_id)
    if not match:
        return False
    track_id, _permalink = match
    return await prefetch_is_ready(
        f"sc{track_id}",
        f"soundcloud:resolve:{track_id}",
        archive_key=f"soundcloud/{track_id}",
    )


# ---------------------------------------------------------------------------
# HLS-only треки. Часть каталога (как правило, загрузки лейблов) SoundCloud
# раздаёт вообще без прогрессивного транскода. Байт-range-прокси m3u8 играть не
# умеет, поэтому такой трек один раз собирается ffmpeg'ом в цельный файл: он
# ложится в тот же дисковый кэш, из которого stream_cached_audio отдаёт уже
# проигранные треки, и параллельно уходит в MinIO — дальше трек живёт как
# обычный заархивированный файл (и prefetch_is_ready видит его готовым).
# ---------------------------------------------------------------------------

# Один ремукс на трек в пределах процесса. Задача (а не lock) нужна из-за
# отмены запроса: вотчдог плеера рвёт долгий старт через audio.load(), и
# отмена ожидания убивала бы и саму сборку — ремукс начинался заново на
# каждой попытке и не доходил до os.replace ни разу (см. _ensure_hls_cached).
_hls_tasks: dict[str, asyncio.Task] = {}


async def _remux_hls_to_cache(cache_id: str, m3u8_url: str, ext: str) -> Optional[str]:
    """Собирает HLS в файл дискового кэша. Возвращает путь или None.

    Временный файл уникален для попытки. Прод крутит несколько воркеров
    (GUNICORN_WORKERS=4), и прогрев с самим /stream они обслуживают в разных
    процессах: общий asyncio.Lock их не различает, а раньше и имя ``*.part``
    было общим. Первый ffmpeg успевал сделать os.replace, после чего второй
    продолжал писать в уже ПЕРЕМЕЩЁННЫЙ файл — готовый кэш-файл оставался
    битым навсегда (_cached_file отдаёт его без проверок), и трек не играл
    уже никогда. С уникальным именем лишняя копия просто выбрасывается.
    """
    from app.transcode import remux_hls_to_file

    final_path = os.path.join(CACHE_DIR, f"{cache_id}{ext}")
    part_path = f"{final_path}.{os.getpid()}-{uuid.uuid4().hex[:8]}.part"
    container = "mp3" if ext == ".mp3" else "mp4"
    try:
        ok = await provider_call(
            remux_hls_to_file, m3u8_url, part_path, container, _HLS_MAX_BYTES
        )
        if not ok:
            return None
        # Пока собирали, файл мог собрать другой воркер — его копия целая
        # (установка ниже атомарна), свою не навязываем.
        installed = _cached_file(cache_id)
        if installed:
            return installed
        try:
            # Атомарно: _cached_file игнорирует *.part, поэтому недособранный
            # файл никогда не попадёт в отдачу.
            os.replace(part_path, final_path)
        except OSError:
            logger.exception("hls: не удалось сохранить %s", final_path)
            return None
    finally:
        # Свою копию убираем и при успехе (после replace её уже нет), и при
        # ошибке/таймауте/отмене — иначе брошенные .part копятся в кэше.
        try:
            os.remove(part_path)
        except OSError:
            pass
    _enforce_cache_limit()
    return final_path


async def _assemble_hls(track_id: str, cache_id: Optional[str] = None) -> Optional[str]:
    """Собирает HLS-only трек в дисковый кэш. Никогда не кидает наружу."""
    original_cache = cache_id is not None
    cache_id = cache_id or f"sc{track_id}"
    try:
        cached = _cached_file(cache_id)
        if cached:
            return cached
        hls = await resolve_hls_via_api(track_id)
        if not hls:
            return None
        m3u8_url, ext = hls
        logger.info("SoundCloud %s: прогрессивного потока нет, собираем HLS", track_id)
        cached = await _remux_hls_to_cache(cache_id, m3u8_url, ext)
        if not cached:
            return None
        # Дисковый кэш вытесняется по LRU — кладём копию в MinIO, чтобы
        # второй раз не ремуксить (и чтобы ленивая архивация, которая умеет
        # только прогрессивный резолв, больше не билась об этот трек).
        try:
            from app import external_archive

            if not original_cache:
                asyncio.create_task(
                    external_archive.adopt_local_file("soundcloud", track_id, cached)
                )
        except Exception:  # noqa: BLE001 — архивация не важнее воспроизведения
            logger.exception("hls: не удалось запланировать архивацию sc/%s", track_id)
        return cached
    except asyncio.CancelledError:
        raise
    except Exception:  # noqa: BLE001 — сборка best-effort, вызывающий отдаст 503
        logger.warning("hls: сборка sc/%s не удалась", track_id, exc_info=True)
        return None


def _hls_task_done(track_id: str, task: asyncio.Task) -> None:
    if _hls_tasks.get(track_id) is task:
        _hls_tasks.pop(track_id, None)
    if not task.cancelled():
        # Забрать исключение: если единственный ожидающий был отменён, asyncio
        # иначе ругался бы «Task exception was never retrieved».
        task.exception()


async def _ensure_hls_cached(track_id: str, *, cache_id: Optional[str] = None) -> Optional[str]:
    """Собирает HLS-only трек в дисковый кэш (если ещё нет) и возвращает путь.

    None — пригодного HLS нет (транскодов нет или только DRM). Зовут и /stream,
    и прогрев: собранный файл делает трек готовым (prefetch_is_ready видит
    кэш-файл), а следующий /stream отдаёт его с диска без ремукса.
    """
    cached = _cached_file(cache_id or f"sc{track_id}")
    if cached:
        return cached
    task_key = cache_id or track_id
    task = _hls_tasks.get(task_key)
    if task is None or task.done():
        job = _assemble_hls(track_id, cache_id) if cache_id else _assemble_hls(track_id)
        task = asyncio.ensure_future(job)
        _hls_tasks[task_key] = task
        task.add_done_callback(lambda t, tid=task_key: _hls_task_done(tid, t))
    # shield: разрыв клиентского запроса (вотчдог плеера зовёт load()) не
    # должен отменять общую сборку — иначе ремукс не доходит до установки
    # файла, и следующая попытка начинает всё заново.
    return await asyncio.shield(task)


async def _stream_via_hls(request: Request, track_id: str, *, cache_id: Optional[str] = None):
    """Отдаёт трек, у которого у SoundCloud остался только HLS.

    Возвращает None, если пригодного HLS нет — тогда вызывающий код оставляет
    исходную ошибку (503/404), как будто этого пути не существует.
    """
    cached = (await _ensure_hls_cached(track_id, cache_id=cache_id) if cache_id
              else await _ensure_hls_cached(track_id))
    if not cached:
        return None
    ext = os.path.splitext(cached)[1].lower()
    return await _serve_file(cached, MEDIA_TYPES.get(ext, "audio/mp4"), request)


def _upscale_artwork(url: Optional[str]) -> Optional[str]:
    # api-v2 отдаёт превью 100x100 ("-large") — просим полноразмерную.
    if url:
        return url.replace("-large.", "-t500x500.")
    return url


def _normalize_playlist(item: dict) -> Optional[ExternalPlaylistResponse]:
    pl_id = item.get("id")
    permalink = item.get("permalink_url")
    if not pl_id or not permalink or "soundcloud.com/" not in permalink:
        return None
    user = item.get("user") or {}
    # artwork_url плейлиста часто пустой — берём обложку первого трека.
    artwork = item.get("artwork_url")
    if not artwork:
        for t in item.get("tracks") or []:
            if t.get("artwork_url"):
                artwork = t["artwork_url"]
                break
    return ExternalPlaylistResponse(
        id=f"soundcloud:playlist:{pl_id}",
        source="soundcloud",
        external_id=str(pl_id),
        title=item.get("title") or "Unknown",
        owner=user.get("username"),
        cover_url=_upscale_artwork(artwork),
        permalink_url=permalink,
        track_count=int(item.get("track_count") or 0),
    )


def _track_from_api(request: Request, item: dict) -> Optional[ExternalTrackResponse]:
    """Полный объект трека api-v2 → играбельный ExternalTrackResponse."""
    track_id = item.get("id")
    permalink = item.get("permalink_url")
    if not track_id or not permalink or "soundcloud.com/" not in permalink:
        return None
    user = item.get("user") or {}
    artist, title = _api_artist_title(item)

    base_url = str(request.base_url).rstrip("/")
    token = _encode_token(str(track_id), permalink)
    return ExternalTrackResponse(
        id=f"soundcloud:{track_id}",
        source="soundcloud",
        external_id=str(track_id),
        title=clean_title(title),
        artist=artist,
        album=None,
        duration=int((item.get("duration") or 0) / 1000),
        cover_url=_upscale_artwork(item.get("artwork_url") or user.get("avatar_url")),
        stream_url=f"{base_url}/api/soundcloud/stream/{token}",
        download_url=None,
        download_allowed=False,
        genre=item.get("genre") or None,
    )


async def search_soundcloud_playlists(q: str, limit: int = 10) -> List[ExternalPlaylistResponse]:
    """Поиск плейлистов (sets) в SoundCloud через api-v2."""
    data = await _api_get("/search/playlists", {"q": q, "limit": limit})
    items = (data or {}).get("collection") or []
    results = []
    for item in items:
        pl = _normalize_playlist(item)
        if pl:
            results.append(pl)
        if len(results) >= limit:
            break
    return results


async def tracks_by_ids(request: Request, ids: List) -> dict:
    """Батч-дотяжка полных метаданных треков по числовым id через api-v2
    /tracks?ids= → {str(id): ExternalTrackResponse}. Используется, когда есть
    только id треков (плоский yt-dlp даёт лишь id/permalink без названия,
    артиста и длительности → иначе импорт помечает треки Unknown/0)."""
    numeric = [str(i) for i in ids if str(i).isdigit()]
    out: dict = {}
    for i in range(0, len(numeric), 50):
        batch = numeric[i : i + 50]
        fetched = await _api_get("/tracks", {"ids": ",".join(batch)})
        for t in fetched or []:
            track = _track_from_api(request, t)
            if track:
                out[str(t.get("id"))] = track
    return out


async def get_playlist_tracks(
    request: Request, playlist_id: str
) -> tuple[Optional[ExternalPlaylistResponse], List[ExternalTrackResponse]]:
    """Плейлист + полные метаданные всех его треков.

    api-v2 в объекте плейлиста отдаёт полными только первые ~5 треков,
    остальные — заглушки {id}. Дотягиваем их батчами через /tracks?ids=.
    """
    data = await _api_get(f"/playlists/{playlist_id}", {})
    if not data:
        return None, []
    return await _playlist_tracks_from_data(request, data)


async def _playlist_tracks_from_data(
    request: Request, data: dict
) -> tuple[Optional[ExternalPlaylistResponse], List[ExternalTrackResponse]]:
    """Метаданные плейлиста из /resolve или /playlists + дотяжка треков по id."""
    meta = _normalize_playlist(data)

    raw_tracks = data.get("tracks") or []
    full = {t["id"]: t for t in raw_tracks if t.get("permalink_url")}
    missing = [t["id"] for t in raw_tracks if not t.get("permalink_url") and t.get("id")]
    for i in range(0, len(missing), 50):
        batch = missing[i : i + 50]
        fetched = await _api_get("/tracks", {"ids": ",".join(map(str, batch))})
        for t in fetched or []:
            full[t["id"]] = t

    tracks: List[ExternalTrackResponse] = []
    for t in raw_tracks:  # исходный порядок плейлиста
        item = full.get(t.get("id"))
        if not item:
            continue
        track = _track_from_api(request, item)
        if track:
            tracks.append(track)
    return meta, tracks


async def resolve_playlist_url(
    request: Request, url: str
) -> tuple[Optional[ExternalPlaylistResponse], List[ExternalTrackResponse]]:
    """permalink плейлиста → (метаданные, треки). Для импортера."""
    data = await _api_get("/resolve", {"url": url})
    pl_id = (data or {}).get("id") if isinstance(data, dict) else None
    if not pl_id or (data or {}).get("kind") != "playlist":
        return None, []
    # /resolve уже вернул плейлист с учётом /s-... в URL. Повторный запрос
    # /playlists/{id} теряет этот доступ и для приватного плейлиста даёт 404.
    return await _playlist_tracks_from_data(request, data)


@router.get("/search/playlists", response_model=List[ExternalPlaylistResponse])
async def search_playlists_endpoint(
    q: str = Query(..., min_length=1),
    limit: int = Query(10, ge=1, le=30),
):
    return await search_soundcloud_playlists(q, limit)


@router.get("/playlists/{playlist_id}", response_model=ExternalPlaylistDetail)
async def playlist_detail_endpoint(playlist_id: str, request: Request):
    if not playlist_id.isdigit():
        raise HTTPException(status_code=400, detail="Некорректный id плейлиста")
    meta, tracks = await get_playlist_tracks(request, playlist_id)
    if meta is None:
        raise HTTPException(status_code=404, detail="Плейлист не найден")
    return ExternalPlaylistDetail(playlist=meta, tracks=tracks)


@router.get("/stream/{token}")
async def stream_soundcloud(
    token: str, request: Request, vid: str = Query(default=""), original: bool = False
):
    track_id, permalink = _decode_token(token)
    from app import soundcloud_originals

    original = original and isinstance(vid, str) and bool(re.fullmatch(r"[A-Za-z0-9_-]{5,20}", vid))
    if original:
        # Публичный URL не позволяет привязать произвольный SC-трек к чужому
        # id каталога. Нужен наш найденный матч либо уже опубликованный архив.
        match = await soundcloud_match_for(vid, preferred_only=True)
        original = match == (track_id, permalink) or bool(await soundcloud_originals.archived_path(vid))
    audio_cache_id = soundcloud_originals.cache_id(vid, track_id) if original else f"sc{track_id}"
    audio_archive_key = soundcloud_originals.archive_key(vid) if original else f"soundcloud/{track_id}"
    try:
        from app import external_archive

        job = (soundcloud_originals.archive(vid, track_id, permalink) if original else
               external_archive.schedule_archive_external("soundcloud", track_id, permalink))
        asyncio.create_task(job)
    except Exception:  # noqa: BLE001 — архивация не должна ломать воспроизведение
        logger.exception("lazy-archive-ext: не удалось запланировать архивацию sc/%s", track_id)
    try:
        return await stream_cached_audio(
            request,
            audio_cache_id,
            lambda force: _resolve_cached(track_id, permalink, force=force),
            archive_key=audio_archive_key,
        )
    except HTTPException as exc:
        # 503 значит «прогрессивного потока нет/резолв сорвался». У части
        # каталога (обычно лейбловые загрузки) прогрессивного транскода у
        # SoundCloud нет вовсе — такой трек играем через HLS, см. _stream_via_hls.
        if exc.status_code == 503:
            response = (await _stream_via_hls(request, track_id, cache_id=audio_cache_id) if original
                        else await _stream_via_hls(request, track_id))
            if response is not None:
                return response
        # vid — исходный ytmusic-трек, который подменили этим SoundCloud-матчем
        # (см. ytdlp.stream_ytmusic). SoundCloud не смог — играем оригинал с
        # YouTube. scfallback=1: Soulseek и SoundCloud уже пробовались, второй
        # раз сюда не возвращаемся.
        if re.fullmatch(r"[A-Za-z0-9_-]{5,20}", vid):
            logger.info(
                "soundcloud %s failed (%s), falling back to ytmusic %s",
                track_id, exc.status_code, vid,
            )
            return RedirectResponse(
                f"/api/ytdlp/stream/{vid}?scfallback=1", status_code=307
            )
        # 404 = подтверждённый TrackUnavailable, для монетизированных треков это
        # DRM: с SoundCloud играть нечем. Та же запись обычно есть в YouTube
        # Music — если нашли её точно, отдаём 307 туда вместо скипа. На 503
        # подмену НЕ делаем: это временный сбой (таймаут/сеть), трек жив, и
        # ретрай сыграет оригинал — молча заменять его чужой записью нельзя.
        if exc.status_code == 404:
            video_id = await find_ytmusic_equivalent(track_id)
            if video_id:
                # scfallback=1 не даёт зациклиться 307-редиректам: этот же
                # ytmusic-трек может сам подменяться на SoundCloud (см.
                # soundcloud_match_for), и без флага получился бы круг
                # ytmusic → SoundCloud → ytmusic → ...
                return RedirectResponse(
                    f"/api/ytdlp/stream/{video_id}?scfallback=1", status_code=307
                )
        raise


@router.post("/prefetch/{token}")
async def prefetch_soundcloud(token: str, original_vid: str = ""):
    """Ставит трек в фоновую очередь прогрева (резолв в Redis + первые байты
    на диск, см. ytdlp.schedule_prefetch) и отвечает сразу."""
    track_id, permalink = _decode_token(token)
    from app import soundcloud_originals

    if original_vid and not re.fullmatch(r"[A-Za-z0-9_-]{5,20}", original_vid):
        raise HTTPException(status_code=400, detail="Некорректный id")
    audio_cache_id = soundcloud_originals.cache_id(original_vid, track_id) if original_vid else f"sc{track_id}"
    status = schedule_prefetch(
        audio_cache_id,
        (lambda force=False: _resolve_for_prefetch(
            track_id, permalink, force=force, cache_id=audio_cache_id
        )) if original_vid else (lambda force=False: _resolve_for_prefetch(track_id, permalink, force=force)),
        f"soundcloud:resolve:{track_id}",
        _RESOLVE_TTL,
        archive_key=soundcloud_originals.archive_key(original_vid) if original_vid else f"soundcloud/{track_id}",
    )
    # Если у трека уже известна ytmusic-подмена (DRM), греем именно её: реально
    # играть будет она, и прогрев самого SoundCloud-резолва ничего не даст.
    # Матч кладётся в кэш первым /stream-запросом; сам поиск здесь не запускаем,
    # чтобы прогрев остался дешёвым и не ходил в YouTube за каждым треком.
    asyncio.create_task(_prefetch_ytmusic_match(track_id))
    return {"status": status}


async def _resolve_for_prefetch(
    track_id: str, permalink: str, force: bool = False, *, cache_id: Optional[str] = None
) -> tuple[str, str, Optional[int], bool]:
    """Резолв для прогрева. Прогрессивного потока нет — собираем HLS на диск,
    как это сделал бы /stream: иначе ready у такого трека не наступал никогда,
    и фронт держал гейт скипа вперёд до упора попыток (~24 с). Ошибку резолва
    пробрасываем: прогрев её глотает, а готовность видна по кэш-файлу."""
    try:
        return await _resolve_cached(track_id, permalink, force=force)
    except TransientResolveError:
        if cache_id:
            await _ensure_hls_cached(track_id, cache_id=cache_id)
        else:
            await _ensure_hls_cached(track_id)
        raise


async def _prefetch_ytmusic_match(track_id: str) -> None:
    """Ставит прогрев ytmusic-подмены, если она уже найдена для этого трека."""
    from app.routers import ytdlp

    try:
        cached = await get_cache_async(f"soundcloud:ytmatch:{track_id}")
        video_id = (cached or {}).get("video_id")
        if not video_id:
            return
        schedule_prefetch(
            video_id,
            lambda force=False: ytdlp._resolve_cached(video_id, force=force),
            f"ytdlp:resolve:v2:{video_id}",
            ytdlp._RESOLVE_TTL,
            archive_key=f"ytmusic/{video_id}",
        )
    except Exception:  # noqa: BLE001 — прогрев подмены best-effort
        logger.warning("ytmusic match prefetch failed for sc/%s", track_id, exc_info=True)


@router.get("/prefetch/{token}/ready")
async def prefetch_soundcloud_ready(token: str, original_vid: str = ""):
    """Готов ли прогрев трека (резолв в Redis или кэш-файл). Фронт поллит это
    после POST /prefetch и снимает гейт скипа вперёд только на ready=True."""
    track_id, _permalink = _decode_token(token)
    from app import soundcloud_originals

    if original_vid and not re.fullmatch(r"[A-Za-z0-9_-]{5,20}", original_vid):
        raise HTTPException(status_code=400, detail="Некорректный id")
    ready = await prefetch_is_ready(
        soundcloud_originals.cache_id(original_vid, track_id) if original_vid else f"sc{track_id}",
        f"soundcloud:resolve:{track_id}",
        archive_key=soundcloud_originals.archive_key(original_vid) if original_vid else f"soundcloud/{track_id}",
    )
    if not ready:
        # У DRM-трека резолв SoundCloud не даст готовности никогда, и фронт
        # поллил бы этот эндпоинт до упора попыток (~24 с), держа гейт скипа.
        # Если подмена уже найдена и прогрета — трек реально готов играть.
        ready = await _ytmusic_match_ready(track_id)
    return {"ready": ready}


async def _ytmusic_match_ready(track_id: str) -> bool:
    """Готова ли ytmusic-подмена для DRM-трека SoundCloud.

    Только проверка, без запуска поиска: сам матч ставится в POST /prefetch.
    """
    from app.routers import ytdlp

    cached = await get_cache_async(f"soundcloud:ytmatch:{track_id}")
    video_id = (cached or {}).get("video_id")
    if not video_id:
        return False
    return await prefetch_is_ready(
        video_id, f"ytdlp:resolve:v2:{video_id}", archive_key=f"ytmusic/{video_id}"
    )
