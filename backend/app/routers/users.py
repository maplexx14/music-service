import asyncio
import os
import uuid

import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from pathlib import Path
from sqlalchemy import case, func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Literal, Optional
import json
import logging
import re
from pydantic import BaseModel, Field
from app.identifiers import UUIDString, normalize_uuid, uuid_or_none
from app.database import get_db
from app.cache import get_cache, set_cache, delete_cache, redis_client
from app.models import (
    Playlist,
    Track,
    User,
    UserPlayerState,
    playback_events,
    playlist_tracks,
    user_play_events,
    user_liked_tracks,
    user_track_plays,
)
from app.schemas import (
    PROFILE_WIDGET_KEY_SET,
    ProfileFavoriteArtist,
    ProfileFavoriteGenre,
    ProfileFavoriteTrack,
    UserProfileWidgetsData,
    ArtistCard,
    GenreOption,
    PlaylistSummaryResponse,
    TrackResponse,
    UserPreferencesUpdate,
    UserProfileResponse,
    UserProfileUpdate,
    UserProfileUpdateResponse,
    UserResponse,
)
from app import artist_cards
from app import lastfm_genres
from app.genre_keywords import GENRE_KEYWORDS, GENRE_LABELS, infer_genre_from_text, resolve_internal_key
from app.dependencies import get_current_active_user, get_current_admin_user
from app.trusted_devices import device_label_from_user_agent
from app.routers import flow, ytdlp
from app.routers.flow import _taste_profile
from app.routers.ytdlp import search_ytmusic_artists
from app.artist_utils import artist_key, effective_track_artist_title
from app.flow_tuning import parse as parse_flow_tuning
from app.playlist_covers import playlist_cover_urls_map
from app.recommendation_cache import invalidate_flow_ready, invalidate_recommendation_cache
from app.auth import create_access_token

router = APIRouter()

logger = logging.getLogger(__name__)

PROFILE_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
PROFILE_IMAGE_MAX_BYTES = 8 * 1024 * 1024
PROFILE_IMAGE_DIR = Path(
    os.getenv("COVER_FILES_DIR", os.path.join(os.path.dirname(__file__), "..", "..", "cover_files"))
)
PROFILE_IMAGE_DIR.mkdir(parents=True, exist_ok=True)


def _remove_local_profile_image(url: Optional[str]) -> None:
    if not url or not url.startswith("/cover_files/"):
        return
    path = (PROFILE_IMAGE_DIR / url.removeprefix("/cover_files/")).resolve()
    try:
        path.relative_to(PROFILE_IMAGE_DIR.resolve())
        path.unlink(missing_ok=True)
    except (OSError, ValueError):
        logger.warning("profile image cleanup skipped: %s", url)


async def _save_profile_image(file: UploadFile) -> str:
    extension = Path(file.filename or "").suffix.lower()
    if extension not in PROFILE_IMAGE_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported image type")
    content = await file.read(PROFILE_IMAGE_MAX_BYTES + 1)
    if len(content) > PROFILE_IMAGE_MAX_BYTES:
        raise HTTPException(status_code=413, detail="Image is too large")
    filename = f"profile-{uuid.uuid4()}{extension}"
    async with aiofiles.open(PROFILE_IMAGE_DIR / filename, "wb") as target:
        await target.write(content)
    return f"/cover_files/{filename}"


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_active_user)):
    return current_user


@router.put("/me/profile", response_model=UserProfileUpdateResponse)
def update_my_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    data = payload.model_dump(exclude_unset=True)
    access_token = None
    if "username" in data:
        username = data.get("username")
        if not username:
            raise HTTPException(status_code=422, detail="Username is required")
        if username != current_user.username:
            taken = (
                db.query(User)
                .filter(func.lower(User.username) == username.lower(), User.id != current_user.id)
                .first()
            )
            if taken:
                raise HTTPException(status_code=409, detail="Username already taken")
            current_user.username = username
            access_token = create_access_token({"sub": username})
    if "full_name" in data:
        current_user.full_name = (data.get("full_name") or "").strip() or None
    if "bio" in data:
        current_user.bio = (data.get("bio") or "").strip() or None
    if "profile_accent" in data:
        current_user.profile_accent = data.get("profile_accent") or "#ff2d55"
    if "profile_show_likes" in data:
        current_user.profile_show_likes = bool(data["profile_show_likes"])
    if "profile_show_playlists" in data:
        current_user.profile_show_playlists = bool(data["profile_show_playlists"])
    if "profile_widgets" in data and data["profile_widgets"] is not None:
        current_user.profile_widgets = list(data["profile_widgets"])
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Username already taken")
    db.refresh(current_user)
    response = UserProfileUpdateResponse.model_validate(current_user)
    response.access_token = access_token
    return response


@router.post("/me/profile/avatar", response_model=UserResponse)
async def upload_my_avatar(
    avatar: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    old_url = current_user.avatar_url
    current_user.avatar_url = await _save_profile_image(avatar)
    db.commit()
    db.refresh(current_user)
    _remove_local_profile_image(old_url)
    return current_user


@router.post("/me/profile/banner", response_model=UserResponse)
async def upload_my_banner(
    banner: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    old_url = current_user.banner_url
    current_user.banner_url = await _save_profile_image(banner)
    db.commit()
    db.refresh(current_user)
    _remove_local_profile_image(old_url)
    return current_user


@router.post("/me/onboarding/complete", response_model=UserResponse)
def complete_onboarding(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Запоминает и пустой выбор, не меняя предпочтения и импортированную музыку."""
    if not current_user.onboarding_completed or not current_user.profile_setup_seen:
        current_user.onboarding_completed = True
        current_user.profile_setup_seen = True
        db.commit()
        db.refresh(current_user)
    return current_user


@router.post("/me/player-setup/complete", response_model=UserResponse)
def complete_player_setup(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Распаковка и оформление идут после музыкального онбординга, один раз на аккаунт."""
    if not current_user.onboarding_completed:
        raise HTTPException(status_code=409, detail="Сначала завершите выбор музыкальных предпочтений")
    if not current_user.player_setup_completed or not current_user.player_unboxing_seen:
        current_user.player_setup_completed = True
        current_user.player_unboxing_seen = True
        db.commit()
        db.refresh(current_user)
    return current_user


@router.post("/me/profile-setup/complete", response_model=UserResponse)
def complete_profile_setup(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Фиксирует показ выбора тега/аватара для старого аккаунта на всех устройствах."""
    if not current_user.profile_setup_seen:
        current_user.profile_setup_seen = True
        db.commit()
        db.refresh(current_user)
    return current_user


# --- Музыкальные предпочтения (онбординг / настройки) ---
# NB: эти GET-маршруты обязаны идти ДО /{user_id}, иначе "genres"
# будет попадать в параметр user_id: UUIDString и давать 422.
@router.get("/genres", response_model=List[GenreOption])
async def list_genres():
    """Список жанров для выбора — теги Last.fm плюс наши ключи.

    Каталог собирает lastfm_genres (кэш в Redis, фолбэк на встроенный словарь,
    если Last.fm недоступен), поэтому здесь только отдача.
    """
    return [GenreOption(**option) for option in await lastfm_genres.genre_catalog_async()]


def _genre_filter(wanted: List[str]):
    """Условие «трек одного из жанров»: по Track.genre и по ключевым словам
    нашей ветки («hip-hop» ловит и «Rap», и «Хип-хоп»)."""
    patterns = set()
    for tag in wanted:
        patterns.add(tag.lower())
        key = resolve_internal_key(tag)
        if key:
            patterns.update(word.lower() for word in GENRE_KEYWORDS.get(key, []))
    return or_(*(Track.genre.ilike(f"%{p}%") for p in sorted(patterns)))


# Глубже подгрузка не ходит: дальше хвосты тегов Last.fm уже мимо жанра.
_ARTISTS_BY_GENRES_MAX = 300


@router.get("/artists/by-genres", response_model=List[str])
async def artists_by_genres(
    genres: List[str] = Query(default=[]),
    limit: int = 24,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Артисты под выбранные жанры — второй шаг онбординга.

    Источник — топ артистов тега в Last.fm (`tag.getTopArtists`), по кругу из
    каждого выбранного жанра. Не хватает — добираем самыми слушаемыми
    артистами локального каталога, но при выбранных жанрах только теми, чьи
    треки этих жанров: общий топ каталога делал подсказки одинаковыми для
    любых жанров (а с подгрузкой при прокрутке — заполнял ими всю сетку).
    Без жанров — весь каталог: подсказки должны
    быть непустыми даже без сети.
    """
    wanted: List[str] = []
    for raw in genres:
        # Клиент может прислать и ?genres=a&genres=b, и ?genres=a,b.
        for part in str(raw or "").split(","):
            name = part.strip()
            if name and name.lower() not in {w.lower() for w in wanted}:
                wanted.append(name)

    limit = min(max(limit, 1), 60)
    # offset — подгрузка сетки при прокрутке. Список строится детерминированно
    # (кэш Last.fm, стабильная сортировка), так что страница — срез одного и
    # того же списка длины offset + limit.
    offset = min(max(offset, 0), _ARTISTS_BY_GENRES_MAX - limit)
    total = offset + limit
    names: List[str] = []
    if wanted:
        names = await lastfm_genres.artists_for_genres_async(wanted, limit=total)

    if len(names) < total:
        existing = {artist_key(n) for n in names}
        # GROUP BY по всей таблице треков — в тредпул: хендлер async, и
        # синхронный SQLAlchemy в event loop останавливал весь воркер.
        query = db.query(Track.artist).filter(Track.artist.isnot(None))
        if wanted:
            query = query.filter(_genre_filter(wanted))
        rows = await asyncio.to_thread(
            query.group_by(Track.artist)
            .order_by(func.coalesce(func.sum(Track.play_count), 0).desc())
            .limit(total * 2)
            .all
        )
        for (artist,) in rows:
            if not artist or artist_key(artist) in existing:
                continue
            existing.add(artist_key(artist))
            names.append(artist)
            if len(names) >= total:
                break

    return names[offset:total]


@router.get("/artists/suggest", response_model=List[str])
async def suggest_artists(
    q: str = "",
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Подсказки артистов: локальный каталог + YouTube Music."""
    term = (q or "").strip()
    local_names: List[str] = []
    yt_names: List[str] = []

    query = db.query(Track.artist).filter(Track.artist.isnot(None))
    if term:
        query = query.filter(Track.artist.ilike(f"%{term}%"))
    # Локальный GROUP BY — в тредпул (не держать event loop на SQL), и
    # параллельно с YouTube Music: эндпоинт дёргается на каждый ввод символа,
    # и последовательно ответ ждал сумму двух задержек.
    local_rows = asyncio.to_thread(
        query.group_by(Track.artist)
        .order_by(func.coalesce(func.sum(Track.play_count), 0).desc())
        .limit(min(max(limit, 1), 50))
        .all
    )
    if term:
        rows, yt_names = await asyncio.gather(
            local_rows, search_ytmusic_artists(term, limit=limit)
        )
    else:
        rows = await local_rows
    local_names = [r[0] for r in rows if r[0]]

    merged: List[str] = list(local_names)
    existing_keys = {artist_key(n) for n in merged}
    for name in yt_names:
        if artist_key(name) not in existing_keys:
            existing_keys.add(artist_key(name))
            merged.append(name)

    return merged[:limit]


def _clean_names(raw: List[str], cap: int) -> List[str]:
    # Имена списком повторяющегося параметра (?names=a&names=b), не через
    # запятую: запятая бывает в самом имени («Tyler, The Creator»).
    return [name.strip() for name in raw if name and name.strip()][:cap]


@router.get("/artists/cards", response_model=List[ArtistCard])
async def artist_cards_for_names(
    names: List[str] = Query(default=[]),
    current_user: User = Depends(get_current_active_user),
):
    """Фото и число фанатов для имён из подсказок.

    Отдельно от /by-genres и /suggest: имена там приходят мгновенно из
    Last.fm/каталога, а карточки дозагружаются, не задерживая сетку.
    """
    return await artist_cards.artist_cards(_clean_names(names, 60))


@router.get("/artists/similar", response_model=List[ArtistCard])
async def similar_artist_cards(
    artist: str,
    limit: int = 3,
    exclude: List[str] = Query(default=[]),
    current_user: User = Depends(get_current_active_user),
):
    """Похожие на выбранного артиста — сетка онбординга вставляет их рядом
    с ним. exclude — имена, уже показанные в сетке."""
    return await artist_cards.similar_cards(
        artist, limit=min(max(limit, 1), 12), exclude=_clean_names(exclude, 200)
    )


@router.get("/me/taste")
def get_detected_taste(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Предпочтения, ВЫВЕДЕННЫЕ из прослушиваний (лайки, плейлисты, история).

    Тот же профиль, по которому строится волна (flow._taste_profile), — чтобы
    в настройках юзер видел, что сервис о нём понял, и мог перенести это в
    свой явный выбор. Жанры фильтруем по словарю: в Track.genre встречаются
    произвольные строки от провайдеров, а в предпочтениях храним только ключи.
    """
    profile = _taste_profile(db, current_user.id)
    counts = profile.get("genre_counts") or {}
    genres = sorted(
        (g for g in counts if g in GENRE_KEYWORDS), key=lambda g: -counts[g]
    )
    # excluded_artists — подсказки, которые юзер скрыл крестиком. Волну они
    # не трогают (см. flow._taste_profile), только этот список.
    hidden = {artist_key(name) for name in current_user.excluded_artists or []}
    artists = [a for a in profile.get("artists") or [] if artist_key(a) not in hidden]
    return {"genres": genres[:12], "artists": artists[:12]}


@router.put("/me/preferences", response_model=UserResponse)
def update_preferences(
    prefs: UserPreferencesUpdate,
    request: Request,
    hour: Optional[int] = Query(None, ge=0, le=23),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Обновляет явные предпочтения пользователя.

    Жанры валидируются ОФФЛАЙН-данными (наши ключи + теги, которые узнаёт
    beets — см. lastfm_genres.is_known_genre): каталог для выбора приходит из
    Last.fm, поэтому сводить его к 12 ключам нельзя, а зависеть от сети при
    сохранении — нельзя тем более. Артисты чистятся от пустых/дублей.
    """
    valid_genres = [
        g
        for g in dict.fromkeys(
            str(raw).strip().lower() for raw in prefs.preferred_genres if raw
        )
        if lastfm_genres.is_known_genre(g)
    ]
    artists: List[str] = []
    seen = set()
    for raw in prefs.preferred_artists:
        name = (raw or "").strip()
        key = name.lower()
        if name and key not in seen:
            seen.add(key)
            artists.append(name)
    current_user.preferred_genres = valid_genres[:20]
    current_user.preferred_artists = artists[:50]
    explicit_keys = {artist_key(name) for name in artists}
    excluded: List[str] = []
    seen_excluded = set()
    for raw in prefs.excluded_artists:
        name = (raw or "").strip()
        key = artist_key(name)
        if name and key and key not in explicit_keys and key not in seen_excluded:
            seen_excluded.add(key)
            excluded.append(name)
    current_user.excluded_artists = excluded[:50]
    # Мягкий prior на открытие новых артистов. Не прислали — не трогаем: клиент,
    # который сохраняет только жанры, не должен сбрасывать баланс в дефолт.
    if prefs.discovery_ratio is not None:
        current_user.discovery_ratio = round(float(prefs.discovery_ratio), 2)
    if prefs.flow_tuning is not None:
        current_user.flow_tuning = parse_flow_tuning(prefs.flow_tuning.model_dump()).as_dict()
    db.commit()
    db.refresh(current_user)
    # Следующий запрос должен сразу учитывать новый выбор, а не отдавать
    # пятиминутную выдачу, построенную до сохранения предпочтений.
    invalidate_recommendation_cache(current_user.id)
    invalidate_flow_ready(current_user.id)
    # Новичок идёт из онбординга прямо в волну — порция должна быть готова.
    flow.request_precompute_blocking(
        current_user.id, str(request.base_url).rstrip("/"), hour
    )
    return current_user


@router.get("/stats/count")
def get_user_count(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    cached = get_cache("users:count")
    if cached is not None:
        return cached
    total = db.query(User).count()
    result = {"total": total}
    set_cache("users:count", result, expire=300)
    return result


def _online_user_ids() -> set:
    """Id юзеров онлайн: живой presence-маркер в Redis (TTL 120 с, см.
    dependencies) или играющий now-playing.

    Второе — ради фона: слушатель с погашенным экраном ходит на сервер только
    на смене трека (пульсов нет, см. update_now_playing), то есть реже, чем
    живёт маркер, и без now-playing мигал бы «не в сети» посреди трека.
    """
    try:
        ids = {
            user_id
            for key in redis_client.scan_iter(match="users:online:*")
            if (user_id := uuid_or_none(key.rsplit(":", 1)[-1]))
        }
    except Exception:
        logger.exception("failed to read online markers")
        ids = set()
    for user_id, state in _now_playing_states().items():
        if isinstance(state, dict) and state.get("is_playing"):
            if parsed_id := uuid_or_none(user_id):
                ids.add(parsed_id)
    return ids


# Профиль вкуса для карточки админки живёт в Redis: _taste_profile — это
# полдесятка запросов и проход по всей коллекции юзера, а панель открывают
# повторно (кнопка «Обновить», возврат на вкладку). Для админки хватает
# свежести в несколько минут — это справка, а не сигнал для волны.
_ADMIN_TASTE_TTL = 600


def _admin_taste(db: Session, user_id: UUIDString) -> dict:
    cache_key = f"admin:taste:{user_id}"
    cached = get_cache(cache_key)
    if cached is not None:
        return cached
    # Профиль вкуса — самая хрупкая часть дашборда (он читает лайки,
    # историю и плейлисты). Один пользователь с битыми данными не должен
    # ронять всю панель: его карточка просто едет без detected_*.
    try:
        detected = _taste_profile(db, user_id) or {}
    except Exception:
        logger.exception("taste profile failed for user %s", user_id)
        db.rollback()
        return {"detected_genres": [], "detected_artists": []}
    result = {
        "detected_genres": sorted((detected.get("genre_counts") or {}).keys())[:12],
        "detected_artists": (detected.get("artists") or [])[:12],
    }
    set_cache(cache_key, result, expire=_ADMIN_TASTE_TTL)
    return result


def _admin_last_tracks(db: Session, user_ids: List[str]) -> Dict[str, dict]:
    """Последний прослушанный трек каждого юзера страницы — одним запросом.

    Берётся из агрегата user_track_plays (last_played обновляется на каждом
    прослушивании), а не из now-playing: тот живёт в Redis до конца трека и у
    офлайн-юзеров пуст.
    """
    if not user_ids:
        return {}
    latest = (
        db.query(
            user_track_plays.c.user_id,
            func.max(user_track_plays.c.last_played).label("last_played"),
        )
        .filter(user_track_plays.c.user_id.in_(user_ids))
        .group_by(user_track_plays.c.user_id)
        .subquery()
    )
    rows = (
        db.query(user_track_plays.c.user_id, user_track_plays.c.last_played, Track)
        .join(
            latest,
            (latest.c.user_id == user_track_plays.c.user_id)
            & (latest.c.last_played == user_track_plays.c.last_played),
        )
        .join(Track, Track.id == user_track_plays.c.track_id)
        .all()
    )
    result: Dict[str, dict] = {}
    for user_id, played_at, track in rows:
        result.setdefault(user_id, {
            "id": track.id,
            "title": track.title,
            "artist": track.artist,
            "cover_url": track.cover_url,
            "played_at": played_at,
        })
    return result


def _admin_profile(
    db: Session,
    user: User,
    online_ids: set,
    with_taste: bool = True,
    last_track: Optional[dict] = None,
) -> dict:
    profile = {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "preferred_genres": user.preferred_genres or [],
        "preferred_artists": user.preferred_artists or [],
        "created_at": user.created_at,
        "last_seen": user.last_seen,
        "is_online": user.id in online_ids,
        "is_active": user.is_active,
        "last_device": (
            device_label_from_user_agent(user.last_user_agent) if user.last_user_agent else None
        ),
        "last_user_agent": user.last_user_agent,
        "last_track": last_track,
    }
    if with_taste:
        profile.update(_admin_taste(db, user.id))
    return profile


def _admin_users_page(
    db: Session, online_ids: set, limit: int, offset: int, with_taste: bool = True
) -> tuple:
    """Страница профилей: сначала онлайн, дальше по последнему онлайну.

    Онлайн поднимаем явно: last_seen пишется на запросах, а слушатель с
    погашенным экраном ходит на сервер только на смене трека — его last_seen
    отстаёт на трек, и ушедший минуту назад оказался бы выше него. NULL
    (никогда не заходил после появления колонки) — в конце.
    """
    order = [User.last_seen.desc().nullslast(), User.created_at.desc()]
    if online_ids:
        order.insert(0, case((User.id.in_(online_ids), 0), else_=1))
    query = db.query(User).order_by(*order)
    total = query.count()
    users = query.limit(limit).offset(offset).all()
    last_tracks = _admin_last_tracks(db, [user.id for user in users])
    # Для всех, а не только без засчитанных: вернувшийся юзер мог включить
    # трек и уйти до порога, и карточка показала бы вчерашний засчитанный.
    last_heard = _admin_last_heard([user.id for user in users])
    from app.rec_rollout import rec_v2_assignment_for_user

    profiles = []
    for user in users:
        profile = _admin_profile(db, user, online_ids, with_taste, last_tracks.get(user.id))
        profile["last_heard"] = last_heard.get(user.id)
        rec_mode, rec_bucket = rec_v2_assignment_for_user(user.id, user.username)
        profile["rec_v2_mode"] = rec_mode
        profile["rec_v2_bucket"] = rec_bucket
        profiles.append(profile)
    return total, profiles


def _admin_last_heard(user_ids: List[str]) -> Dict[str, dict]:
    """Последний игравший трек из событий now-playing (см. LAST_HEARD_TTL),
    в том числе не дослушанный до порога user_track_plays."""
    if not user_ids:
        return {}
    try:
        raw = redis_client.mget([f"{_LAST_HEARD_PREFIX}{uid}" for uid in user_ids])
    except Exception:
        return {}
    result: Dict[str, dict] = {}
    for uid, value in zip(user_ids, raw):
        if not value:
            continue
        try:
            result[uid] = json.loads(value)
        except ValueError:
            continue
    return result


@router.get("/admin/dashboard")
def get_admin_dashboard(
    taste: bool = Query(default=True),
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
):
    """Dashboard metrics and safe user profiles for administrators.

    Профили приезжают первой страницей (USERS_PAGE_SIZE); остальное панель
    догружает по /admin/users — прогонять _taste_profile по всем юзерам
    сразу значило бы делать панель линейно дороже с каждым регистрацией.

    taste=false отдаёт профили без detected_* — панель показывается сразу, а
    профили вкуса догружает отдельно через /admin/users/taste.
    """
    online_ids = _online_user_ids()
    users_total, profiles = _admin_users_page(
        db, online_ids, limit=50, offset=0, with_taste=taste
    )
    # COUNT(DISTINCT artist) — полный проход по таблице треков; каталог за
    # минуты не меняется, поэтому счётчики кэшируются как users:count.
    catalog = get_cache("admin:catalog_counts")
    if catalog is None:
        catalog = {
            "tracks_count": db.query(Track).count(),
            "artists_count": db.query(func.count(func.distinct(Track.artist))).scalar() or 0,
        }
        set_cache("admin:catalog_counts", catalog, expire=120)
    return {
        "users_count": users_total,
        "online_users_count": len(online_ids),
        **catalog,
        "users": profiles,
        "users_total": users_total,
    }


@router.get("/admin/users")
def get_admin_users(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    taste: bool = Query(default=True),
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
):
    """Следующая страница профилей для ленивой загрузки админ-панели."""
    online_ids = _online_user_ids()
    total, profiles = _admin_users_page(db, online_ids, limit, offset, with_taste=taste)
    return {"total": total, "users": profiles}


@router.get("/admin/users/taste")
def get_admin_users_taste(
    ids: str = Query(..., description="id через запятую"),
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
):
    """Профили вкуса (detected_*) для уже показанных карточек админки."""
    try:
        user_ids = list(dict.fromkeys(normalize_uuid(raw.strip()) for raw in ids.split(",") if raw.strip()))
    except ValueError:
        raise HTTPException(status_code=422, detail="ids must be comma-separated UUIDs")
    if len(user_ids) > 200:
        raise HTTPException(status_code=422, detail="too many ids")
    return {"profiles": {str(uid): _admin_taste(db, uid) for uid in user_ids}}


# «Что сейчас играет» — эфемерное состояние плеера, в БД ему не место. Клиент
# шлёт его только на событиях: смена трека, play/pause, перемотка (frontend
# hooks/useNowPlayingReporter). Пульса нет: большую часть прослушивания экран
# погашен, а на мобильной сети каждый запрос посреди трека будит модем на
# ~5–10 с, и пульс раз в 30 с держал радио включённым весь трек. Поэтому ключ
# играющего трека живёт до его конца с запасом (_now_playing_ttl): следующий
# трек придёт событием раньше, чем ключ истечёт, а позицию между событиями
# админка досчитывает сама по updated_at. Закрытую вкладку клиент снимает на
# pagehide; выгруженная из памяти PWA (iOS события не шлёт) висит в «сейчас
# слушает» до конца своего трека.
NOW_PLAYING_MIN_TTL = 90
# Запас к остатку трека: буферизация и неточная длительность (позиция в ADTS
# плывёт на 1–2%) сдвигают реальный конец позже расчётного.
NOW_PLAYING_GRACE = 60
# Длительность неизвестна — ключ на типичную длину трека.
NOW_PLAYING_UNKNOWN_TTL = 10 * 60
# Потолок для многочасовых миксов.
NOW_PLAYING_MAX_TTL = 3 * 3600
# Пауза: вкладка могла остаться открытой, а могла уйти в фон и замолчать
# насовсем (iOS замораживает PWA без звука) — без пульса их не отличить.
NOW_PLAYING_PAUSED_TTL = 10 * 60
_NOW_PLAYING_PREFIX = "users:now_playing:"
# Последний трек, который реально играл (is_playing в событии), — для карточки
# админки. user_track_plays пишется только после порога прослушивания (60 с
# или половина трека), и новичок, послушавший полминуты, выглядел бы как
# «ещё ничего не слушал».
LAST_HEARD_TTL = 30 * 24 * 3600
_LAST_HEARD_PREFIX = "users:last_heard:"


class PlayContextPayload(BaseModel):
    """Откуда запущена очередь: kind — источник плеера (flow, album, artist,
    wave, external), path — экран, где нажали play, title — имя, если клиент
    его знает (альбом)."""
    kind: Optional[str] = Field(None, max_length=40)
    path: Optional[str] = Field(None, max_length=300)
    title: Optional[str] = Field(None, max_length=300)


_PLAYLIST_PATH = re.compile(r"^/playlists/([0-9a-fA-F-]{36})$")


def _play_context(db: Session, user_id: UUIDString, context: Optional[PlayContextPayload]) -> Optional[dict]:
    """Контекст для админки; имя плейлиста клиент не шлёт — берём из БД.
    Только свой или публичный: чужой приватный плейлист по id не раскрываем."""
    if context is None:
        return None
    result = context.model_dump()
    match = _PLAYLIST_PATH.match(context.path or "")
    playlist_id = uuid_or_none(match.group(1)) if match else None
    if playlist_id and not result.get("title"):
        playlist = db.get(Playlist, playlist_id)
        if playlist is not None and (playlist.owner_id == user_id or playlist.is_public):
            result["title"] = playlist.name
            result["liked"] = bool(playlist.is_liked)
    return result


class PlayClickPayload(BaseModel):
    action: Literal["track", "playlist", "shuffle", "flow", "resume"]
    via: str = Field(..., min_length=1, max_length=40)
    path: Optional[str] = Field(None, max_length=300)
    source: Optional[str] = Field(None, max_length=40)
    track_id: Optional[str] = Field(None, max_length=200)
    track_source: Optional[str] = Field(None, max_length=40)
    external_id: Optional[str] = Field(None, max_length=512)
    title: Optional[str] = Field(None, max_length=512)
    artist: Optional[str] = Field(None, max_length=512)
    position: float = Field(0, ge=0, allow_inf_nan=False)
    queue_length: Optional[int] = Field(None, ge=0)
    was_playing: bool = False
    flow_loading: bool = False
    client_time: datetime
    build: Optional[str] = Field(None, max_length=64)


@router.post("/me/play-click", status_code=204)
def record_play_click(
    payload: PlayClickPayload,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Keep Play intent even when no track was selected or audio never started."""
    metadata = payload.model_dump(mode="json", exclude_none=True)
    metadata["user_agent"] = request.headers.get("user-agent", "")[:512]
    db.execute(playback_events.insert().values(
        user_id=current_user.id,
        event_type="play_click",
        occurred_at=datetime.now(timezone.utc),
        metadata=metadata,
    ))
    db.commit()


class NowPlayingPayload(BaseModel):
    # Внешние треки (ytmusic/soundcloud) ещё не в БД, поэтому id — строка,
    # а название/артист/обложка приходят от клиента, а не из Track.
    track_id: Optional[str] = Field(None, max_length=200)
    title: str = Field(..., max_length=300)
    artist: Optional[str] = Field(None, max_length=300)
    cover_url: Optional[str] = Field(None, max_length=1000)
    source: Optional[str] = Field(None, max_length=40)
    position: float = Field(0, ge=0)
    duration: float = Field(0, ge=0)
    is_playing: bool = True
    context: Optional[PlayContextPayload] = None


def _now_playing_ttl(payload: NowPlayingPayload) -> int:
    """Сколько живёт ключ now-playing до следующего события (см. выше)."""
    if not payload.is_playing:
        return NOW_PLAYING_PAUSED_TTL
    if payload.duration <= 0:
        return NOW_PLAYING_UNKNOWN_TTL
    remaining = max(0.0, payload.duration - payload.position)
    return int(min(NOW_PLAYING_MAX_TTL, max(NOW_PLAYING_MIN_TTL, remaining + NOW_PLAYING_GRACE)))


@router.put("/me/now-playing")
def update_now_playing(
    payload: NowPlayingPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    state = payload.model_dump()
    state["context"] = _play_context(db, current_user.id, payload.context)
    state["updated_at"] = datetime.now(timezone.utc).isoformat()
    set_cache(f"{_NOW_PLAYING_PREFIX}{current_user.id}", state, expire=_now_playing_ttl(payload))
    if payload.is_playing:
        set_cache(
            f"{_LAST_HEARD_PREFIX}{current_user.id}",
            {
                "title": payload.title,
                "artist": payload.artist,
                "position": payload.position,
                "played_at": state["updated_at"],
            },
            expire=LAST_HEARD_TTL,
        )
    return {"ok": True}


@router.delete("/me/now-playing")
def clear_now_playing(current_user: User = Depends(get_current_active_user)):
    delete_cache(f"{_NOW_PLAYING_PREFIX}{current_user.id}")
    return {"ok": True}


# «Что юзер делает» для админки: экран приложения и видна ли вкладка. Клиент
# шлёт на смене экрана, в минутном пульсе (только на экране — он же держит
# presence-маркер) и один раз при уходе в фон. Видимую активность держим чуть
# дольше пульса: пропал пульс — юзер ушёл. Уход в фон помним как паузу
# now-playing: дальше вкладку могли закрыть, а iOS выгрузить PWA молча.
ACTIVITY_VISIBLE_TTL = 150
ACTIVITY_HIDDEN_TTL = NOW_PLAYING_PAUSED_TTL
_ACTIVITY_PREFIX = "users:activity:"


class ActivityPayload(BaseModel):
    screen: str = Field(..., max_length=300)
    visible: bool = True


@router.put("/me/activity")
def update_activity(
    payload: ActivityPayload,
    current_user: User = Depends(get_current_active_user),
):
    state = payload.model_dump()
    state["updated_at"] = datetime.now(timezone.utc).isoformat()
    set_cache(
        f"{_ACTIVITY_PREFIX}{current_user.id}",
        state,
        expire=ACTIVITY_VISIBLE_TTL if payload.visible else ACTIVITY_HIDDEN_TTL,
    )
    return {"ok": True}


# --- Состояние плеера между устройствами (см. models.UserPlayerState) ---

# Снимок несёт окно очереди до ~300 треков с метаданными; потолок с запасом,
# чтобы один клиент не мог складывать в БД мегабайты.
PLAYER_STATE_MAX_BYTES = 1_000_000
# Снимок живёт двое суток: позже продолжать с того же места уже не ждут.
# Срок считаем по updated_at сервера — часам клиента (saved_at) не верим.
PLAYER_STATE_TTL = timedelta(hours=48)


class PlayerStatePayload(BaseModel):
    state: Dict[str, Any]
    saved_at: float = Field(..., ge=0)


@router.get("/me/player-state")
def get_player_state(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    row = db.get(UserPlayerState, current_user.id)
    if not row:
        return {"state": None, "saved_at": None}
    updated_at = row.updated_at
    if updated_at is not None and updated_at.tzinfo is None:
        # sqlite отдаёт func.now() без зоны, но это UTC.
        updated_at = updated_at.replace(tzinfo=timezone.utc)
    if updated_at is not None and datetime.now(timezone.utc) - updated_at > PLAYER_STATE_TTL:
        db.delete(row)
        db.commit()
        return {"state": None, "saved_at": None}
    return {"state": row.state, "saved_at": row.saved_at}


@router.put("/me/player-state")
def save_player_state(
    payload: PlayerStatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if len(json.dumps(payload.state, ensure_ascii=False).encode()) > PLAYER_STATE_MAX_BYTES:
        raise HTTPException(status_code=413, detail="Player state too large")
    row = db.get(UserPlayerState, current_user.id)
    if row is None:
        row = UserPlayerState(user_id=current_user.id)
        db.add(row)
    row.state = payload.state
    row.saved_at = payload.saved_at
    db.commit()
    return {"ok": True}


# Юзер выключил запоминание в настройках — забываем и серверную копию.
@router.delete("/me/player-state")
def delete_player_state(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    row = db.get(UserPlayerState, current_user.id)
    if row is not None:
        db.delete(row)
        db.commit()
    return {"ok": True}


def _now_playing_states() -> Dict[str, dict]:
    """{user_id: state} всех живых now-playing ключей — только Redis."""
    return _user_states(_NOW_PLAYING_PREFIX)


def _user_states(prefix: str) -> Dict[str, dict]:
    """{user_id: state} всех живых ключей `<prefix><user_id>` — только Redis."""
    try:
        keys = list(redis_client.scan_iter(match=f"{prefix}*", count=200))
        values = redis_client.mget(keys) if keys else []
    except Exception:
        logger.exception("failed to read %s states", prefix)
        return {}
    result = {}
    for key, raw in zip(keys, values):
        if not raw:
            continue
        try:
            result[key.rsplit(":", 1)[-1]] = json.loads(raw)
        except ValueError:
            continue
    return result


@router.get("/admin/now-playing")
def get_admin_now_playing(current_user: User = Depends(get_current_admin_user)):
    """Текущее состояние плееров всех, у кого живой now-playing ключ, и экран,
    на котором юзер сейчас (см. update_activity).

    Ответ — {user_id: state}; панель опрашивает его часто и вливает в уже
    показанные карточки, поэтому здесь только Redis, без запросов в БД.
    """
    return {
        "now_playing": _now_playing_states(),
        "activity": _user_states(_ACTIVITY_PREFIX),
    }


def _user_liked_tracks(
    db: Session,
    user_id: UUIDString,
    include_tracks: bool = True,
    limit: int = 80,
) -> tuple[int, List[Track]]:
    """Return (liked_count, liked_tracks) from the liked playlist, with legacy fallback."""
    liked_playlist = (
        db.query(Playlist.id)
        .filter(Playlist.owner_id == user_id, Playlist.is_liked.is_(True))
        .order_by(Playlist.created_at, Playlist.id)
        .first()
    )
    liked_count = 0
    liked_tracks: List[Track] = []
    if liked_playlist is not None:
        liked_playlist_id = liked_playlist[0]
        liked_count = (
            db.query(func.count())
            .select_from(playlist_tracks)
            .filter(playlist_tracks.c.playlist_id == liked_playlist_id)
            .scalar()
            or 0
        )
        if include_tracks and liked_count > 0:
            liked_tracks = (
                db.query(Track)
                .join(playlist_tracks, playlist_tracks.c.track_id == Track.id)
                .filter(playlist_tracks.c.playlist_id == liked_playlist_id)
                .order_by(playlist_tracks.c.added_at.desc().nullslast())
                .limit(limit)
                .all()
            )
    if liked_count == 0:
        liked_count = (
            db.query(func.count())
            .select_from(user_liked_tracks)
            .filter(user_liked_tracks.c.user_id == user_id)
            .scalar()
            or 0
        )
        if include_tracks and liked_count > 0:
            liked_tracks = (
                db.query(Track)
                .join(user_liked_tracks, user_liked_tracks.c.track_id == Track.id)
                .filter(user_liked_tracks.c.user_id == user_id)
                .order_by(user_liked_tracks.c.liked_at.desc().nullslast())
                .limit(limit)
                .all()
            )
    return int(liked_count), liked_tracks


def _profile_widgets_data(
    db: Session,
    user: User,
    liked_count: int,
    liked_sample: List[Track],
) -> UserProfileWidgetsData:
    """Compute profile widget metrics from listening history, likes, and preferences."""
    events_seconds = (
        db.query(
            func.coalesce(
                func.sum(
                    Track.duration
                    * case(
                        (user_play_events.c.completion < 0, 0.0),
                        (user_play_events.c.completion > 1, 1.0),
                        else_=func.coalesce(user_play_events.c.completion, 1.0),
                    )
                ),
                0.0,
            )
        )
        .select_from(user_play_events)
        .join(Track, Track.id == user_play_events.c.track_id)
        .filter(user_play_events.c.user_id == user.id, Track.duration > 0)
        .scalar()
        or 0.0
    )
    plays_seconds = (
        db.query(
            func.coalesce(
                func.sum(Track.duration * func.coalesce(user_track_plays.c.play_count, 1)),
                0,
            )
        )
        .select_from(user_track_plays)
        .join(Track, Track.id == user_track_plays.c.track_id)
        .filter(user_track_plays.c.user_id == user.id, Track.duration > 0)
        .scalar()
        or 0
    )
    listening_time_seconds = max(int(round(float(events_seconds))), int(round(float(plays_seconds))))

    played_rows = (
        db.query(Track, user_track_plays.c.play_count, user_track_plays.c.last_played)
        .join(user_track_plays, user_track_plays.c.track_id == Track.id)
        .filter(user_track_plays.c.user_id == user.id)
        .order_by(user_track_plays.c.play_count.desc(), user_track_plays.c.last_played.desc().nullslast())
        .limit(400)
        .all()
    )
    if not played_rows:
        played_rows = (
            db.query(
                Track,
                func.count(user_play_events.c.id).label("play_count"),
                func.max(user_play_events.c.played_at).label("last_played"),
            )
            .join(user_play_events, user_play_events.c.track_id == Track.id)
            .filter(user_play_events.c.user_id == user.id)
            .group_by(Track.id)
            .order_by(func.count(user_play_events.c.id).desc(), func.max(user_play_events.c.played_at).desc().nullslast())
            .limit(200)
            .all()
        )

    favorite_track: Optional[ProfileFavoriteTrack] = None
    if played_rows:
        top_track, top_plays, _ = played_rows[0]
        favorite_track = ProfileFavoriteTrack(
            id=top_track.id,
            title=top_track.title,
            artist=top_track.artist,
            cover_url=top_track.cover_url,
            play_count=int(top_plays or 1),
        )

    artist_counts: Counter = Counter()
    artist_display: Dict[str, str] = {}
    artist_cover: Dict[str, Optional[str]] = {}
    genre_counts: Counter = Counter()

    for track, raw_count, _ in played_rows:
        weight = max(1, int(raw_count or 1))
        effective_artist, _ = effective_track_artist_title(track)
        key = artist_key(effective_artist)
        if key:
            artist_counts[key] += weight
            artist_display.setdefault(key, effective_artist or track.artist)
            if not artist_cover.get(key) and track.cover_url:
                artist_cover[key] = track.cover_url
        genre_key = resolve_internal_key(track.genre) or infer_genre_from_text(track.title, track.artist)
        if genre_key:
            genre_counts[genre_key] += weight

    for track in liked_sample:
        genre_key = resolve_internal_key(track.genre) or infer_genre_from_text(track.title, track.artist)
        if genre_key:
            genre_counts[genre_key] += 2

    favorite_artist: Optional[ProfileFavoriteArtist] = None
    if artist_counts:
        top_artist_key, top_artist_count = artist_counts.most_common(1)[0]
        favorite_artist = ProfileFavoriteArtist(
            name=artist_display[top_artist_key],
            play_count=int(top_artist_count),
            cover_url=artist_cover.get(top_artist_key),
        )
    elif user.preferred_artists:
        favorite_artist = ProfileFavoriteArtist(
            name=str(user.preferred_artists[0]).strip(),
            play_count=0,
            cover_url=None,
        )

    favorite_genre: Optional[ProfileFavoriteGenre] = None
    if genre_counts:
        top_genre_key, _ = genre_counts.most_common(1)[0]
        favorite_genre = ProfileFavoriteGenre(
            key=top_genre_key,
            label=GENRE_LABELS.get(top_genre_key, top_genre_key.title()),
        )
    elif user.preferred_genres:
        raw_genre = str(user.preferred_genres[0]).strip()
        if raw_genre:
            resolved = resolve_internal_key(raw_genre) or raw_genre.lower()
            favorite_genre = ProfileFavoriteGenre(
                key=resolved,
                label=GENRE_LABELS.get(resolved) or raw_genre.capitalize(),
            )

    return UserProfileWidgetsData(
        listening_time_seconds=listening_time_seconds,
        member_since=user.created_at,
        liked_tracks_count=liked_count,
        favorite_track=favorite_track,
        favorite_artist=favorite_artist,
        favorite_genre=favorite_genre,
    )


def _build_user_profile(
    db: Session,
    username: str,
    current_user: User,
) -> UserProfileResponse:
    user = (
        db.query(User)
        .filter(func.lower(User.username) == username.strip().lower(), User.is_active.is_(True))
        .first()
    )
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    is_owner = current_user.id == user.id
    show_playlists = bool(user.profile_show_playlists)
    owner_playlists = (
        db.query(Playlist)
        .filter(
            Playlist.owner_id == user.id,
            Playlist.is_liked.is_(False),
        )
        .order_by(Playlist.updated_at.desc().nullslast(), Playlist.created_at.desc())
        .limit(60)
        .all()
    ) if is_owner else []
    if show_playlists:
        playlists = [item for item in owner_playlists if item.is_public] if is_owner else (
            db.query(Playlist)
            .filter(
                Playlist.owner_id == user.id,
                Playlist.is_public.is_(True),
                Playlist.is_liked.is_(False),
            )
            .order_by(Playlist.updated_at.desc().nullslast(), Playlist.created_at.desc())
            .limit(60)
            .all()
        )
    else:
        playlists = []
    liked_count, all_liked_sample = _user_liked_tracks(db, user.id, include_tracks=True, limit=80)
    liked_tracks = all_liked_sample if user.profile_show_likes else []
    active_widgets = [w for w in dict.fromkeys(user.profile_widgets or []) if w in PROFILE_WIDGET_KEY_SET]
    widgets_data = _profile_widgets_data(db, user, liked_count, all_liked_sample)

    playlist_covers = playlist_cover_urls_map(db, [*playlists, *owner_playlists])
    return UserProfileResponse(
        id=user.id,
        username=user.username,
        full_name=user.full_name,
        avatar_url=user.avatar_url,
        banner_url=user.banner_url,
        bio=user.bio,
        profile_accent=user.profile_accent or "#ff2d55",
        profile_show_likes=bool(user.profile_show_likes),
        profile_show_playlists=show_playlists,
        profile_widgets=active_widgets,
        widgets_data=widgets_data,
        preferred_genres=user.preferred_genres or [],
        preferred_artists=user.preferred_artists or [],
        created_at=user.created_at,
        is_owner=is_owner,
        stats={
            "public_playlists": len(playlists) if show_playlists else 0,
            "liked_tracks": liked_count if user.profile_show_likes else 0,
        },
        playlists=[
            PlaylistSummaryResponse.model_validate(item).model_copy(
                update={"cover_urls": playlist_covers.get(item.id, [])}
            )
            for item in playlists
        ],
        owner_playlists=[
            PlaylistSummaryResponse.model_validate(item).model_copy(
                update={"cover_urls": playlist_covers.get(item.id, [])}
            )
            for item in owner_playlists
        ],
        liked_tracks=[TrackResponse.model_validate(item) for item in liked_tracks],
    )


@router.get("/profiles/{username}", response_model=UserProfileResponse)
async def get_user_profile(
    username: str,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    profile = await asyncio.to_thread(_build_user_profile, db, username, current_user)
    if profile.widgets_data.favorite_artist and profile.widgets_data.favorite_artist.name:
        artist_photo = await ytdlp.ytmusic_artist_cover(profile.widgets_data.favorite_artist.name)
        if artist_photo:
            profile.widgets_data.favorite_artist.cover_url = artist_photo
    return profile


@router.get("/{user_id}", response_model=UserResponse)
def get_user(user_id: UUIDString, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
