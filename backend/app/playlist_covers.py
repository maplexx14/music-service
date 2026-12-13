"""Batched lookup of up to 4 unique track cover URLs for playlists without a custom cover."""

from collections import defaultdict
from typing import Dict, List, Sequence

from sqlalchemy.orm import Session

from app import storage
from app.models import Playlist, Track, playlist_tracks
from app.schemas import PlaylistSummaryResponse


def playlist_cover_urls_map(
    db: Session,
    playlists: Sequence[Playlist],
    limit: int = 4,
) -> Dict[str, List[str]]:
    """Return {playlist_id: [cover_url, ...]} for playlists missing an explicit cover_url."""
    target_ids = list({p.id for p in playlists if p is not None and not p.cover_url})
    if not target_ids:
        return {}

    rows = (
        db.query(playlist_tracks.c.playlist_id, Track.cover_url)
        .join(Track, Track.id == playlist_tracks.c.track_id)
        .filter(
            playlist_tracks.c.playlist_id.in_(target_ids),
            Track.cover_url.isnot(None),
            Track.cover_url != "",
        )
        .order_by(
            playlist_tracks.c.playlist_id,
            playlist_tracks.c.position,
            playlist_tracks.c.added_at,
        )
        .all()
    )

    result: Dict[str, List[str]] = defaultdict(list)
    seen: Dict[str, set] = defaultdict(set)
    for playlist_id, raw_url in rows:
        if len(result[playlist_id]) >= limit:
            continue
        normalized = storage.normalize_cover_url(raw_url)
        if not normalized or normalized in seen[playlist_id]:
            continue
        seen[playlist_id].add(normalized)
        result[playlist_id].append(normalized)
    return dict(result)


def serialize_playlist_summaries(
    db: Session,
    playlists: Sequence[Playlist],
    limit: int = 4,
) -> List[PlaylistSummaryResponse]:
    """Serialize playlists to PlaylistSummaryResponse with batched cover_urls."""
    covers = playlist_cover_urls_map(db, playlists, limit=limit)
    return [
        PlaylistSummaryResponse.model_validate(item).model_copy(
            update={"cover_urls": covers.get(item.id, [])}
        )
        for item in playlists
    ]
