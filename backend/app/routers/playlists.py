from fastapi import APIRouter, Depends, HTTPException, Query, Response, status, UploadFile, File
from sqlalchemy import exists, or_, tuple_
from sqlalchemy.orm import Session
from typing import List
import os
import uuid
import aiofiles
from pathlib import Path
from app.identifiers import UUIDString, uuid_or_none
from app.database import get_db
from app.models import Playlist, Track, User, playlist_tracks
from app.schemas import PlaylistResponse, PlaylistSummaryResponse, PlaylistCreate, PlaylistUpdate, TrackResponse
from app.schemas import OfflineLibraryRequest
from app.dependencies import get_current_active_user
from app.routers.tracks import add_tracks_to_favorites, get_or_create_liked_playlist
from app.playlist_covers import playlist_cover_urls_map, serialize_playlist_summaries
from app.recommendation_cache import invalidate_recommendation_cache, mark_flow_signal

# Дефолт для страницы плейлиста: показываем DEFAULT_TRACKS_LIMIT треков,
# остальное подгружается кнопкой «Показать ещё» (см. get_playlist/
# get_my_liked_playlist) постранично тем же limit-ом.
DEFAULT_TRACKS_LIMIT = 20


def _track_in_playlist(db: Session, playlist_id: UUIDString, track_id: UUIDString) -> bool:
    """EXISTS по таблице связей: `track in playlist.tracks` грузил весь
    плейлист ORM-объектами ради проверки одной строки."""
    return db.query(
        exists().where(
            playlist_tracks.c.playlist_id == playlist_id,
            playlist_tracks.c.track_id == track_id,
        )
    ).scalar()


def _paginated_playlist_response(
    db: Session, playlist: Playlist, response: Response, skip: int, limit: int
) -> PlaylistResponse:
    """Строит PlaylistResponse с треками playlist, подгруженными постранично.

    Не трогает playlist.tracks (ORM-relationship) напрямую — присвоение ему
    пометило бы объект dirty и при случайном commit() где-то ещё в запросе
    могло бы разъехаться с реальным составом плейлиста. Вместо этого треки
    запрашиваются отдельным запросом с order_by/offset/limit, а метаданные
    плейлиста берутся из самого ORM-объекта.

    Порядок — по числу прослушиваний (Track.play_count) по убыванию: самое
    заигранное сверху. Дальше position и id как тай-брейкеры: без полностью
    детерминированного ORDER BY постраничная подгрузка (skip/limit тем же
    запросом, см. фронтовый пейджер и очередь плеера) могла бы отдать один
    трек дважды, а другой пропустить — у треков с равным play_count порядок
    между страницами не гарантирован.

    Исключение — «Понравившиеся» (is_liked): там порядок — добавление
    пользователем, свежий лайк сверху (тот же принцип, что у
    /tracks/me/liked). Заигранность менялась бы при каждом прослушивании и
    перетасовывала бы страницу; position назначается монотонно (max+1),
    added_at страхует от старых строк с одинаковым position.

    Импортированные (origin="imported") — в порядке источника: импорт пишет
    position по порядку треков в исходном плейлисте, а сортировка по
    заигранности перемешивала его сразу после импорта.
    """
    if playlist.is_liked:
        order = (
            playlist_tracks.c.position.desc(),
            playlist_tracks.c.added_at.desc(),
            playlist_tracks.c.track_id.desc(),
        )
    elif playlist.origin == "imported":
        order = (playlist_tracks.c.position, Track.id)
    else:
        order = (Track.play_count.desc(), playlist_tracks.c.position, Track.id)
    tracks_query = (
        db.query(Track)
        .join(playlist_tracks, playlist_tracks.c.track_id == Track.id)
        .filter(playlist_tracks.c.playlist_id == playlist.id)
        .order_by(*order)
    )
    total = tracks_query.count()
    response.headers["X-Total-Count"] = str(total)
    tracks = tracks_query.offset(skip).limit(limit).all()

    return PlaylistResponse(
        id=playlist.id,
        owner_id=playlist.owner_id,
        name=playlist.name,
        description=playlist.description,
        cover_url=playlist.cover_url,
        cover_urls=playlist_cover_urls_map(db, [playlist]).get(playlist.id, []),
        is_public=playlist.is_public,
        is_liked=playlist.is_liked,
        origin=playlist.origin,
        created_at=playlist.created_at,
        updated_at=playlist.updated_at,
        track_count=total,
        tracks=[TrackResponse.model_validate(t) for t in tracks],
    )

ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
COVER_DIR = Path(os.getenv("COVER_FILES_DIR", os.path.join(os.path.dirname(__file__), "..", "..", "cover_files")))
COVER_DIR.mkdir(parents=True, exist_ok=True)

router = APIRouter()


@router.get("/", response_model=List[PlaylistSummaryResponse])
def get_playlists(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    # Get user's playlists and public playlists.
    # Summary-схема: без треков (их никто из потребителей списка не рендерит),
    # track_count приходит из column_property в том же SELECT.
    playlists = db.query(Playlist).filter(
        (Playlist.owner_id == current_user.id) | (Playlist.is_public == True)
    ).filter(Playlist.is_liked == False).offset(skip).limit(limit).all()
    return serialize_playlist_summaries(db, playlists)


@router.get("/me", response_model=List[PlaylistSummaryResponse])
def get_my_playlists(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    playlists = (
        db.query(Playlist)
        .filter(Playlist.owner_id == current_user.id, Playlist.is_liked == False)
        .all()
    )
    return serialize_playlist_summaries(db, playlists)


@router.post("/me/offline-library")
def get_offline_library(
    request: OfflineLibraryRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Membership metadata only for files the device has actually downloaded."""
    ids = {value for track in request.tracks for value in (uuid_or_none(track.id), track.db_id) if value}
    external = {(track.source, track.external_id) for track in request.tracks if track.source and track.external_id}
    filters = []
    if ids:
        filters.append(Track.id.in_(ids))
    if external:
        filters.append(tuple_(Track.source, Track.external_id).in_(external))
    if not filters:
        return {"playlists": [], "likedKeys": []}
    rows = (
        db.query(Playlist, Track)
        .join(playlist_tracks, playlist_tracks.c.playlist_id == Playlist.id)
        .join(Track, Track.id == playlist_tracks.c.track_id)
        .filter(Playlist.owner_id == current_user.id, or_(*filters))
        .order_by(Playlist.id, playlist_tracks.c.position, Track.id)
        .all()
    )
    playlists = {}
    liked_keys = []
    for playlist, track in rows:
        key = f"{track.source}:{track.external_id}" if track.source and track.external_id else str(track.id)
        if playlist.is_liked:
            liked_keys.append(key)
            continue
        if playlist.id not in playlists:
            playlists[playlist.id] = {
                **PlaylistSummaryResponse.model_validate(playlist).model_dump(mode="json"),
                "cover_urls": [],
                "track_keys": [],
            }
        if not playlist.cover_url and track.cover_url and len(playlists[playlist.id]["cover_urls"]) < 4:
            if track.cover_url not in playlists[playlist.id]["cover_urls"]:
                playlists[playlist.id]["cover_urls"].append(track.cover_url)
        playlists[playlist.id]["track_keys"].append(key)
    return {"playlists": list(playlists.values()), "likedKeys": list(dict.fromkeys(liked_keys))}


@router.get("/me/liked", response_model=PlaylistResponse)
def get_my_liked_playlist(
    response: Response,
    skip: int = Query(0, ge=0),
    limit: int = Query(DEFAULT_TRACKS_LIMIT, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    playlist = get_or_create_liked_playlist(db, current_user)
    db.refresh(playlist)
    return _paginated_playlist_response(db, playlist, response, skip, limit)


@router.get("/{playlist_id}", response_model=PlaylistResponse)
def get_playlist(
    playlist_id: UUIDString,
    response: Response,
    skip: int = Query(0, ge=0),
    limit: int = Query(DEFAULT_TRACKS_LIMIT, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")

    # Check if user has access
    if not playlist.is_public and playlist.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    return _paginated_playlist_response(db, playlist, response, skip, limit)


@router.post("/", response_model=PlaylistResponse, status_code=status.HTTP_201_CREATED)
def create_playlist(
    playlist: PlaylistCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    # Playlist provenance is server-owned.  Public playlist creation is always
    # manual; importer.py is the only path allowed to create ``imported``.
    db_playlist = Playlist(**playlist.dict(), origin="manual", owner_id=current_user.id)
    db.add(db_playlist)
    db.commit()
    db.refresh(db_playlist)
    invalidate_recommendation_cache(current_user.id)
    return db_playlist


@router.put("/{playlist_id}", response_model=PlaylistResponse)
def update_playlist(
    playlist_id: UUIDString,
    playlist_update: PlaylistUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")
    
    if playlist.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    update_data = playlist_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(playlist, field, value)
    
    db.commit()
    db.refresh(playlist)
    invalidate_recommendation_cache(current_user.id)
    return playlist


@router.post("/{playlist_id}/cover", response_model=PlaylistResponse)
async def upload_playlist_cover(
    playlist_id: UUIDString,
    cover: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")

    if playlist.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    cover_ext = Path(cover.filename).suffix.lower()
    if cover_ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cover type not allowed. Allowed types: {', '.join(ALLOWED_IMAGE_EXTENSIONS)}"
        )

    cover_filename = f"{uuid.uuid4()}{cover_ext}"
    cover_path = COVER_DIR / cover_filename
    try:
        async with aiofiles.open(cover_path, 'wb') as f:
            content = await cover.read()
            await f.write(content)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save cover: {str(e)}"
        )

    playlist.cover_url = f"/cover_files/{cover_filename}"
    db.commit()
    db.refresh(playlist)
    return playlist


@router.delete("/{playlist_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_playlist(
    playlist_id: UUIDString,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")
    
    if playlist.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    if playlist.is_liked:
        raise HTTPException(status_code=400, detail="Cannot delete liked songs playlist")

    db.delete(playlist)
    db.commit()
    invalidate_recommendation_cache(current_user.id)
    return None


@router.post("/{playlist_id}/tracks/{track_id}", status_code=status.HTTP_200_OK)
def add_track_to_playlist(
    playlist_id: UUIDString,
    track_id: UUIDString,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")
    
    if playlist.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=404, detail="Track not found")
    
    if _track_in_playlist(db, playlist_id, track_id):
        raise HTTPException(status_code=400, detail="Track already in playlist")
    
    # Get current max position
    from app.models import playlist_tracks
    from sqlalchemy import func
    max_position = db.query(func.max(playlist_tracks.c.position)).filter(
        playlist_tracks.c.playlist_id == playlist_id
    ).scalar()
    
    # Add track with next position
    from sqlalchemy import insert
    stmt = insert(playlist_tracks).values(
        playlist_id=playlist_id,
        track_id=track_id,
        position=(max_position if max_position is not None else -1) + 1
    )
    db.execute(stmt)
    # Трек вставляется в таблицу связей напрямую, мимо ORM-объекта плейлиста,
    # поэтому onupdate у Playlist.updated_at не срабатывает. Обновляем явно:
    # окно «Добавить в плейлист» сортирует по нему, и плейлист, куда только
    # что добавляли, должен подниматься наверх.
    playlist.updated_at = func.now()
    db.commit()
    invalidate_recommendation_cache(current_user.id)
    
    return {"message": "Track added to playlist"}


@router.delete("/{playlist_id}/tracks/{track_id}", status_code=status.HTTP_200_OK)
def remove_track_from_playlist(
    playlist_id: UUIDString,
    track_id: UUIDString,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")
    
    if playlist.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=404, detail="Track not found")
    
    # Прямой DELETE вместо playlist.tracks.remove: тот грузил весь плейлист
    # ORM-объектами ради одной строки связи.
    deleted = db.execute(
        playlist_tracks.delete().where(
            playlist_tracks.c.playlist_id == playlist_id,
            playlist_tracks.c.track_id == track_id,
        )
    ).rowcount
    if not deleted:
        raise HTTPException(status_code=400, detail="Track not in playlist")
    db.commit()
    invalidate_recommendation_cache(current_user.id)
    return {"message": "Track removed from playlist"}


@router.post("/{playlist_id}/like-all", status_code=status.HTTP_200_OK)
def add_playlist_tracks_to_favorites(
    playlist_id: UUIDString,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Добавляет все треки плейлиста в «Понравившиеся» пользователя."""
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")
    if not playlist.is_public and playlist.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    track_ids = [
        row[0]
        for row in db.query(playlist_tracks.c.track_id)
        .filter(playlist_tracks.c.playlist_id == playlist_id)
        .order_by(playlist_tracks.c.position)
        .all()
    ]
    added_ids = add_tracks_to_favorites(db, current_user, track_ids)
    if added_ids:
        invalidate_recommendation_cache(current_user.id)
        mark_flow_signal(current_user.id, "explicit")
    return {"added": len(added_ids), "added_ids": added_ids, "total": len(track_ids)}
