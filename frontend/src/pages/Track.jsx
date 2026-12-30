import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Flow, Pause, Play } from '@/components/icons'
import { usePlayerStore, trackLikeKey } from '../store/playerStore'
import api from '../services/api'
import Spinner from '../components/Spinner'
import PageLoadError from '../components/PageLoadError'
import ArtistLink from '../components/ArtistLink'
import LikeHeart from '../components/LikeHeart'
import { haptic, HAPTIC } from '../utils/haptics'
import { formatDuration } from '../utils/format'
import defaultCover from '../assets/default-cover.webp'
import { handleCoverError, resolveCoverUrl } from '../utils/media'
import './PlaylistDetail.css'

// Страница одного трека — сюда ведёт «Поделиться» из полноэкранного плеера
// (/track/:id, id записи в БД: внешний трек перед шарингом материализуется).
// Автозапуска нет: браузер не даст включить звук без жеста пользователя.
function Track() {
  const { id } = useParams()
  const [track, setTrack] = useState(null)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const startTrackFlow = usePlayerStore((s) => s.startTrackFlow)
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause)
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds)
  const pendingLikeKeys = usePlayerStore((s) => s.pendingLikeKeys)
  const toggleLikeForTrack = usePlayerStore((s) => s.toggleLikeForTrack)
  const fetchLikedTracks = usePlayerStore((s) => s.fetchLikedTracks)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setMissing(false)
    setLoadError(false)
    api
      .get(`/tracks/${id}`, { skipErrorToast: true })
      .then(({ data }) => {
        if (!cancelled) setTrack(data)
      })
      .catch((error) => {
        if (!cancelled) {
          if (error.response?.status === 404) setMissing(true)
          else setLoadError(true)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, retry])

  useEffect(() => {
    fetchLikedTracks().catch(() => {})
  }, [fetchLikedTracks])

  if (loading) return <Spinner page />
  if (loadError) return <PageLoadError title="Не удалось загрузить трек" onRetry={() => setRetry((value) => value + 1)} />

  if (missing || !track) {
    return (
      <div className="page-container">
        <div className="empty-playlist">
          <p>Трек не найден</p>
        </div>
      </div>
    )
  }

  const isCurrent = currentTrack?.id === track.id || currentTrack?.db_id === track.id
  const isLiked = likedTrackIds.includes(track.id) || pendingLikeKeys.includes(trackLikeKey(track))

  const handlePlay = () => {
    if (isCurrent) togglePlayPause('track')
    else playTrack(track, [track])
  }

  const handleLike = () => {
    haptic(HAPTIC.success)
    toggleLikeForTrack(track).catch((error) => console.error('Error toggling like:', error))
  }

  return (
    <div className="page-container">
      <div className="playlist-header">
        <img
          src={resolveCoverUrl(track.cover_url, true) || defaultCover}
          alt={track.title}
          className="playlist-header-cover"
          onError={handleCoverError}
        />
        <div className="playlist-header-info">
          <div className="playlist-type">Трек</div>
          <h1 className="playlist-title">{track.title}</h1>
          <div className="playlist-meta">
            {track.artist && <ArtistLink artist={track.artist} />}
            {track.album && (
              <>
                <span>•</span>
                <span>{track.album}</span>
              </>
            )}
            {track.duration > 0 && (
              <>
                <span>•</span>
                <span>{formatDuration(track.duration)}</span>
              </>
            )}
          </div>
          <div className="playlist-actions round-actions">
            <button
              className="btn btn--primary btn--lg play-button-large round-actions__play"
              onClick={handlePlay}
              aria-label={isCurrent && isPlaying ? 'Пауза' : 'Слушать'}
            >
              {isCurrent && isPlaying ? (
                <Pause size={24} fill="currentColor" />
              ) : (
                <Play size={24} fill="currentColor" />
              )}
              <span className="round-actions__label">{isCurrent && isPlaying ? 'Пауза' : 'Слушать'}</span>
            </button>
            <button
              className="btn btn--secondary btn--lg play-button-large round-actions__icon"
              onClick={() => startTrackFlow(track, 'track_page')}
              aria-label="Поток по треку"
              title="Поток по треку"
            >
              <Flow size={20} />
              <span className="round-actions__label">Поток</span>
            </button>
            <button
              className={`btn btn--secondary btn--lg play-button-large round-actions__icon${isLiked ? ' liked' : ''}`}
              onClick={handleLike}
              aria-pressed={isLiked}
              aria-label={isLiked ? 'В понравившихся' : 'Нравится'}
            >
              <LikeHeart size={20} liked={isLiked} />
              <span className="round-actions__label">{isLiked ? 'В понравившихся' : 'Нравится'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Track
