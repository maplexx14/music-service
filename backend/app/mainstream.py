"""Мейнстрим-фильтр волны: у нелюбимых артистов — только их хиты.

Цель продукта: подходящим артистам давать их известные треки, а глубокий
каталог — только любимым (см. ``flow._DEEP_CATALOG_MIN_TRACKS``). Телеметрия
(2026-10-01, 30 дней) это подтверждала: кандидаты без признаков популярности
принимались в 0.5% случаев при 76–88% «плохо», с популярностью от 0.4 — в 17–26%.

«Хит» — трек из первых ``HIT_TOP_TRACKS`` (3) артиста по Last.fm, и сам артист
известен: не меньше ``MIN_ARTIST_LISTENERS`` слушателей. Своих счётчиков на это
нет: у ``local`` и у части радио play_count пуст, и «0» значил одновременно
«непопулярный» и «неизвестно».

Порог — топ-3, а не топ-10 (правило владельца, 2026-10-14): пока артист не
стал любимым, от него только самые известные песни. С Last.fm берётся топ
глубже (``TOP_TRACKS``) — он нужен источникам хитов похожих и жанров.

Ответ по артисту кэшируется на неделю (известность и топ меняются медленно).
Запросы, не успевшие к сроку, продолжают работать в фоне и греют кэш; пока
ответа нет, трек считается не доказанным хитом.
"""
from __future__ import annotations

import asyncio
import logging
import os
from collections import Counter
from typing import Iterable, Optional

import httpx

from app.artist_utils import artist_key, same_artist
from app.cache import get_cache_async, set_cache_async

logger = logging.getLogger(__name__)

MIN_ARTIST_LISTENERS = 50_000
MIN_DEEZER_FANS = 25_000
TOP_TRACKS = 10
HIT_TOP_TRACKS = 3
_API_URL = "https://ws.audioscrobbler.com/2.0/"
_CACHE_KEY = "mainstream:artist:v1:{}"
_SIMILAR_KEY = "mainstream:similar:v1:{}"
SIMILAR_LIMIT = 30
_TTL = 7 * 24 * 60 * 60
# Last.fm не знает артиста — это тоже ответ («не известен»), но имя могло прийти
# с опечаткой провайдера, так что держим его меньше.
_UNKNOWN_TTL = 24 * 60 * 60
# Last.fm просит не больше ~5 запросов в секунду с IP; на артиста их два.
_CONCURRENCY = 3
_NOT_FOUND = 6
_TIMEOUT = 6.0

# Семафор и задачи в полёте привязаны к своему event loop (тесты гоняют
# несколько loop'ов в одном процессе).
_semaphores: dict[int, asyncio.Semaphore] = {}
_inflight: dict[tuple[int, str], asyncio.Task] = {}


# Last.fm перевёл getinfo/gettoptracks/getsimilar в Pro (403 error 33),
# поэтому при 403/Pro-ошибке автоматически переключаемся на бесплатный Deezer API.
_DEEZER_API = "https://api.deezer.com"
_LFM_BLOCKED_KEY = "mainstream:lastfm_pro_blocked"
_LFM_BLOCKED_TTL = 24 * 3600
_DEEZER_HEADERS = {"User-Agent": "BoltMusic/1.0 (+https://boltms.ru)"}


def available() -> bool:
    return bool(
        os.getenv("LASTFM_API_KEY")
        or os.getenv("DEEZER_MAINSTREAM_ENABLED", "").lower() in ("1", "true", "yes")
    )


def _lastfm_configured() -> bool:
    return bool(os.getenv("LASTFM_API_KEY"))


def _sem() -> asyncio.Semaphore:
    loop_id = id(asyncio.get_running_loop())
    semaphore = _semaphores.get(loop_id)
    if semaphore is None:
        semaphore = _semaphores[loop_id] = asyncio.Semaphore(_CONCURRENCY)
    return semaphore


async def _find_deezer_artist(client: httpx.AsyncClient, artist: str) -> Optional[dict]:
    resp = await client.get(
        f"{_DEEZER_API}/search/artist",
        params={"q": artist, "limit": 5},
        headers=_DEEZER_HEADERS,
    )
    resp.raise_for_status()
    payload = resp.json() or {}
    if "error" in payload:
        raise RuntimeError(f"deezer error: {payload['error']}")
    items = payload.get("data") or []
    if not items:
        return None
    for item in items:
        cand_name = str(item.get("name") or "")
        if cand_name and same_artist(cand_name, artist):
            return item
    return None


async def _fetch_deezer_hits(artist: str) -> Optional[dict]:
    key = _CACHE_KEY.format(artist_key(artist))
    try:
        async with _sem():
            async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
                found = await _find_deezer_artist(client, artist)
                if not found or not found.get("id"):
                    result = {"listeners": 0, "top": [], "src": "deezer"}
                    await set_cache_async(key, result, expire=_UNKNOWN_TTL)
                    return result
                aid = found["id"]
                fans = int(found.get("nb_fan") or 0)
                top_resp = await client.get(
                    f"{_DEEZER_API}/artist/{aid}/top",
                    params={"limit": TOP_TRACKS},
                    headers=_DEEZER_HEADERS,
                )
                top_resp.raise_for_status()
                top_payload = top_resp.json() or {}
                if "error" in top_payload:
                    raise RuntimeError(f"deezer top error: {top_payload['error']}")
                tracks = top_payload.get("data") or []
    except Exception as exc:  # noqa: BLE001
        logger.info("mainstream deezer lookup failed artist=%r: %s", artist, exc)
        return None
    # Берём title_short, чтобы не мешались хвосты "(Remastered 2021)", и сохраняем rank/preview
    names = []
    ranks: dict[str, int] = {}
    for t in tracks[:TOP_TRACKS]:
        title = str(t.get("title_short") or t.get("title") or "").strip()
        if not title:
            continue
        names.append(title)
        try:
            ranks[title.lower()] = int(t.get("rank") or 0)
        except (TypeError, ValueError):
            pass
    result = {
        "listeners": fans,
        "top": names,
        "ranks": ranks,
        "deezer_id": int(aid),
        "src": "deezer",
    }
    await set_cache_async(key, result, expire=_TTL if names else _UNKNOWN_TTL)
    return result


async def _fetch_deezer_similar(artist: str) -> list[str]:
    key = _SIMILAR_KEY.format(artist_key(artist))
    try:
        async with _sem():
            async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
                found = await _find_deezer_artist(client, artist)
                if not found or not found.get("id"):
                    await set_cache_async(key, [], expire=_UNKNOWN_TTL)
                    return []
                aid = found["id"]
                rel_resp = await client.get(
                    f"{_DEEZER_API}/artist/{aid}/related",
                    params={"limit": SIMILAR_LIMIT},
                    headers=_DEEZER_HEADERS,
                )
                rel_resp.raise_for_status()
                rel_payload = rel_resp.json() or {}
                if "error" in rel_payload:
                    raise RuntimeError(f"deezer related error: {rel_payload['error']}")
                related = rel_payload.get("data") or []
    except Exception as exc:  # noqa: BLE001
        logger.info("mainstream deezer similar failed artist=%r: %s", artist, exc)
        return []
    names = [str(item.get("name") or "").strip() for item in related if item.get("name")]
    await set_cache_async(key, names, expire=_TTL if names else _UNKNOWN_TTL)
    return names


async def _call(client: httpx.AsyncClient, method: str, artist: str, **params) -> dict:
    response = await client.get(
        _API_URL,
        params={
            "method": method,
            "artist": artist,
            "api_key": os.getenv("LASTFM_API_KEY", ""),
            "format": "json",
            "autocorrect": 1,
            **params,
        },
    )
    response.raise_for_status()
    return response.json()


async def _fetch(artist: str) -> Optional[dict]:
    """{"listeners", "top"} из Last.fm (или Deezer при Pro/403) и в кэш; None — сеть не ответила."""
    key = _CACHE_KEY.format(artist_key(artist))
    lfm_blocked = await get_cache_async(_LFM_BLOCKED_KEY)
    if not _lastfm_configured() or lfm_blocked:
        return await _fetch_deezer_hits(artist)
    try:
        async with _sem():
            async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
                info, top = await asyncio.gather(
                    _call(client, "artist.getinfo", artist),
                    _call(client, "artist.gettoptracks", artist, limit=TOP_TRACKS),
                )
    except httpx.HTTPStatusError as exc:
        if exc.response is not None and exc.response.status_code == 403:
            await set_cache_async(_LFM_BLOCKED_KEY, True, expire=_LFM_BLOCKED_TTL)
            logger.info("mainstream last.fm returned 403 — switching to Deezer for 24h")
            return await _fetch_deezer_hits(artist)
        logger.info("mainstream lookup failed artist=%r: %s", artist, exc)
        return None
    except Exception as exc:  # noqa: BLE001 — внешний сервис не должен ронять волну
        logger.info("mainstream lookup failed artist=%r: %s", artist, exc)
        return None
    errors = {payload.get("error") for payload in (info, top) if "error" in payload}
    if errors:
        if 33 in errors:
            await set_cache_async(_LFM_BLOCKED_KEY, True, expire=_LFM_BLOCKED_TTL)
            return await _fetch_deezer_hits(artist)
        if errors != {_NOT_FOUND}:
            # Лимит частоты, временный сбой, плохой ключ — это не ответ про
            # артиста, кэшировать и подменять нельзя.
            logger.info("mainstream lookup error artist=%r: %s", artist, sorted(errors))
            return None
        result = {"listeners": 0, "top": []}
        await set_cache_async(key, result, expire=_UNKNOWN_TTL)
        return result
    try:
        listeners = int((info.get("artist") or {}).get("stats", {}).get("listeners") or 0)
    except (TypeError, ValueError):
        listeners = 0
    tracks = (top.get("toptracks") or {}).get("track") or []
    if isinstance(tracks, dict):
        tracks = [tracks]
    result = {
        "listeners": listeners,
        "top": [str(t.get("name") or "") for t in tracks[:TOP_TRACKS] if t.get("name")],
    }
    await set_cache_async(key, result, expire=_TTL)
    return result


def _task(artist: str) -> asyncio.Task:
    key = (id(asyncio.get_running_loop()), artist_key(artist))
    task = _inflight.get(key)
    if task is None or task.done():
        task = asyncio.create_task(_fetch(artist))
        _inflight[key] = task
        task.add_done_callback(lambda _t, k=key: _inflight.pop(k, None))
    return task


async def artist_hits(
    artists: Iterable[str], timeout: float, *, fetch_missing: bool = True
) -> dict[str, Optional[dict]]:
    """{artist_key: {"listeners", "top"} | None} для имён; None — ответа нет.

    Кэш читается сразу, остальное спрашивается параллельно не дольше
    ``timeout`` секунд. Неуспевшие запросы НЕ отменяются: они дописывают кэш,
    и следующая подгрузка волны уже их видит. fetch_missing=False — только
    кэш, без сети (живой /flow под нагрузкой, см. flow._pool_cache_only).
    """
    names = {artist_key(a): a for a in artists if artist_key(a)}
    result: dict[str, Optional[dict]] = {}
    missing = {}
    # Одним пакетом: get_cache_async склеивает одновременные чтения в MGET, а
    # последовательный await делал по round-trip'у на артиста.
    keys = list(names)
    values = await asyncio.gather(
        *(get_cache_async(_CACHE_KEY.format(key)) for key in keys)
    )
    for key, cached in zip(keys, values):
        if isinstance(cached, dict):
            result[key] = cached
        else:
            missing[key] = names[key]
    if not missing or not available() or not fetch_missing:
        return {**{key: None for key in missing}, **result}
    tasks = {key: _task(name) for key, name in missing.items()}
    if timeout > 0:
        await asyncio.wait(set(tasks.values()), timeout=timeout)
    for key, task in tasks.items():
        if task.done() and not task.cancelled() and task.exception() is None:
            result[key] = task.result()
        else:
            result[key] = None
    return result


async def similar_artists(artist: str) -> list[str]:
    """Соседи артиста по Last.fm (или Deezer при Pro/403), самые похожие первыми.

    Кэш на ``_TTL``: граф похожести меняется медленно.
    """
    key = _SIMILAR_KEY.format(artist_key(artist))
    cached = await get_cache_async(key)
    if isinstance(cached, list):
        return cached
    lfm_blocked = await get_cache_async(_LFM_BLOCKED_KEY)
    if not _lastfm_configured() or lfm_blocked:
        return await _fetch_deezer_similar(artist)
    try:
        async with _sem():
            async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
                payload = await _call(
                    client, "artist.getsimilar", artist, limit=SIMILAR_LIMIT
                )
    except httpx.HTTPStatusError as exc:
        if exc.response is not None and exc.response.status_code == 403:
            await set_cache_async(_LFM_BLOCKED_KEY, True, expire=_LFM_BLOCKED_TTL)
            return await _fetch_deezer_similar(artist)
        logger.info("mainstream similar failed artist=%r: %s", artist, exc)
        return []
    except Exception as exc:  # noqa: BLE001 — внешний сервис не должен ронять волну
        logger.info("mainstream similar failed artist=%r: %s", artist, exc)
        return []
    if "error" in payload:
        if payload.get("error") == 33:
            await set_cache_async(_LFM_BLOCKED_KEY, True, expire=_LFM_BLOCKED_TTL)
            return await _fetch_deezer_similar(artist)
        if payload.get("error") == _NOT_FOUND:
            await set_cache_async(key, [], expire=_UNKNOWN_TTL)
        return []
    found = (payload.get("similarartists") or {}).get("artist") or []
    if isinstance(found, dict):
        found = [found]
    names = [str(item.get("name") or "") for item in found if item.get("name")]
    await set_cache_async(key, names, expire=_TTL if names else _UNKNOWN_TTL)
    return names


async def cached_similar_artists(artist: str) -> list[str]:
    """Соседи из кэша similar_artists, без сети (выдача волны — миллисекунды)."""
    cached = await get_cache_async(_SIMILAR_KEY.format(artist_key(artist)))
    return cached if isinstance(cached, list) else []


def is_famous(info: Optional[dict]) -> bool:
    if not info:
        return False
    threshold = MIN_DEEZER_FANS if info.get("src") == "deezer" else MIN_ARTIST_LISTENERS
    return int(info.get("listeners") or 0) >= threshold


def is_hit(info: Optional[dict], title_key: str, norm_title, top: int = HIT_TOP_TRACKS) -> bool:
    """Трек — хит известного артиста, из первых ``top`` его топа? ``norm_title``
    нормализует название из топа так же, как ``title_key`` у кандидата."""
    if not is_famous(info):
        return False
    if not title_key:
        return False
    for name in (info.get("top") or [])[:top]:
        top_key = norm_title(name)
        if not top_key:
            continue
        if top_key == title_key:
            return True
        # «Track (Remastered 2011)» и подобные хвосты у провайдера и Last.fm
        # чистятся по-разному; короткие названия префиксом не сравниваем.
        shorter, longer = sorted((top_key, title_key), key=len)
        if len(shorter) >= 5 and longer.startswith(shorter):
            return True
    return False


def gate(
    items: list,
    *,
    infos: dict,
    exempt,
    artist_of,
    title_of,
    norm_title,
    limit: int,
    popularity,
    familiar=None,
    familiar_slots: int = 0,
    familiar_per_artist: int = 2,
    novel=None,
    novel_slots: int = 0,
    novel_per_artist: int = 2,
) -> tuple[list, dict[int, bool]]:
    """Оставляет хиты; ``exempt`` (лайки, любимые артисты) проходит без проверки.

    ``infos`` — ответ ``artist_hits`` по ключам ``artist_of(item)``. Если
    прошедших меньше ``limit``, добирает отсеянных в хвост: пустая выдача хуже
    нарушения правила. Первыми идут песни из топ-``TOP_TRACKS`` известного
    артиста, затем по числу слушателей артиста и только потом по
    ``popularity``: у внешних кандидатов play_count почти всегда пуст, и добор
    по нему одному шёл в случайном порядке — нишевые артисты с малоизвестными
    песнями. Возвращает (оставленные в исходном порядке, {id(item): хит ли}) —
    второе только для проверенных, в телеметрию.

    ``familiar`` / ``familiar_slots`` и ``novel`` / ``novel_slots`` гарантируют,
    что при деградации Last.fm (например 403/таймаут) или узком кэше хитов
    знакомые и новые артисты не вымываются из пула целиком.
    """
    hit_by_item: dict[int, bool] = {}
    kept, reserve = [], []
    for item in items:
        if exempt(item):
            kept.append(item)
            continue
        hit = is_hit(infos.get(artist_of(item)), title_of(item), norm_title)
        hit_by_item[id(item)] = hit
        (kept if hit else reserve).append(item)

    def _fame(item):
        info = infos.get(artist_of(item))
        return (
            is_hit(info, title_of(item), norm_title, top=TOP_TRACKS),
            int((info or {}).get("listeners") or 0),
            popularity(item) or 0,
        )

    reserve.sort(key=_fame, reverse=True)
    if len(kept) < limit and reserve:
        taken = limit - len(kept)
        kept.extend(reserve[:taken])
        reserve = reserve[taken:]
    if familiar is not None and familiar_slots > 0 and reserve:
        missing = familiar_slots - sum(1 for item in kept if familiar(item))
        per_artist = Counter(artist_of(item) for item in kept)
        remaining = []
        for item in reserve:
            if missing > 0 and familiar(item) and per_artist[artist_of(item)] < familiar_per_artist:
                kept.append(item)
                per_artist[artist_of(item)] += 1
                missing -= 1
            else:
                remaining.append(item)
        reserve = remaining
    if novel is not None and novel_slots > 0 and reserve:
        missing_novel = novel_slots - sum(1 for item in kept if novel(item))
        per_artist = Counter(artist_of(item) for item in kept)
        for item in reserve:
            if missing_novel <= 0:
                break
            if not novel(item) or per_artist[artist_of(item)] >= novel_per_artist:
                continue
            # Если Last.fm вернул реальные данные по артисту и отклонил трек (не хит / <MIN_LISTENERS),
            # уважаем вердикт. Добираем только когда Last.fm не ответил (403/таймаут/нет в кэше).
            if infos.get(artist_of(item)):
                continue
            kept.append(item)
            per_artist[artist_of(item)] += 1
            missing_novel -= 1
    return kept, hit_by_item
