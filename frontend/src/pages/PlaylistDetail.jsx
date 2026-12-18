import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { usePlayerStore } from '../store/playerStore'
import { Share, Shuffle } from '@/components/icons'
import HeartPlusIcon from '../components/HeartPlusIcon'
import api from '../services/api'
import {
  peekCache,
  writeCache,
  invalidateCache,
  playlistCacheKey,
  PLAYLIST_PAGE_SIZE,
} from '../services/pageCache'
import Spinner from '../components/Spinner'
import PageLoadError from '../components/PageLoadError'
import TrackTableRow from '../components/TrackTableRow'
import VirtualTrackBody from '../components/VirtualTrackBody'
import OfflinePlaylistDownloadButton from '../components/OfflinePlaylistDownloadButton'
import PlaylistPlayButton from '../components/PlaylistPlayButton'
import { useTrackContextMenu, TrackContextMenu } from '../components/TrackContextMenu'
import { useInfiniteScroll } from '../hooks/useInfiniteScroll'
import { toast } from '../store/toastStore'
import { titleFitStyle } from '../utils/titleFit'
import { plural } from '../utils/format'
import CoverBackdrop, { useCoverBackdrop } from '../components/CoverBackdrop'
import { shareLink } from '../utils/shareLink'
import './PlaylistDetail.css'
// Шапка и фон в тон обложки (CoverBackdrop) — как у исполнителя.
import './Artist.css'
import { useOffline } from '../hooks/useOffline'
import { useOfflineTracks } from '../services/offlineTracks'
import { offlineCollections } from '../services/offlineLibrary'

const TRACKS_PAGE_SIZE = PLAYLIST_PAGE_SIZE

function PlaylistDetail() {
  const { id } = useParams()
  const offline = useOffline()
  const offlineState = useOfflineTracks()
  const navigate = useNavigate()
  // Первая страница из кэша (прошлый заход или прогрев по наведению) рисуется
  // сразу, без спиннера; свежая версия приезжает фоном (см. fetchPlaylist).
  const [onlinePlaylist, setPlaylist] = useState(() => peekCache(playlistCacheKey(id))?.playlist ?? null)
  const playlist = offline ? offlineCollections(offlineState).playlists.find((item) => String(item.id) === String(id)) : onlinePlaylist
  const [onlineLoading, setLoading] = useState(() => !peekCache(playlistCacheKey(id)))
  const loading = offline ? !offlineState.ready : onlineLoading
  const [onlineTotal, setTotalTracks] = useState(() => peekCache(playlistCacheKey(id))?.total ?? 0)
  const totalTracks = offline ? playlist?.tracks.length || 0 : onlineTotal
  const [loadingMore, setLoadingMore] = useState(false)
  // Упавший запрос гасит автоподгрузку и возвращает кнопку: иначе наблюдатель
  // пересоберётся, снова упрётся в видимый маячок и страница уйдёт в цикл
  // падающих запросов.
  const [loadError, setLoadError] = useState(false)
  // Взведён, пока «Перемешать» добирает окно треков перед стартом (см.
  // shufflePlaylist в store) — иначе нажатие ничем не отвечает.
  const [shuffling, setShuffling] = useState(false)
  const [likingAll, setLikingAll] = useState(false)
  const [undoTrackIds, setUndoTrackIds] = useState(null)
  // Атомарные селекторы вместо подписки на весь store: страница со списком
  // треков больше не перерисовывается на каждом тике currentTime (~4/сек).
  const playPlaylist = usePlayerStore((s) => s.playPlaylist)
  const shufflePlaylist = usePlayerStore((s) => s.shufflePlaylist)
  // Только id: страница отмечает текущую строку, а подписка на весь объект
  // перерисовывала её и тогда, когда трек тот же, а объект новый.
  const currentTrackId = usePlayerStore((s) => s.currentTrack?.id)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds)
  const toggleTrackLike = usePlayerStore((s) => s.toggleTrackLike)
  const fetchLikedTracks = usePlayerStore((s) => s.fetchLikedTracks)
  const unlikeTracksBatch = usePlayerStore((s) => s.unlikeTracksBatch)
  const backdrop = useCoverBackdrop(
    playlist?.cover_url || playlist?.cover_urls?.[0] || playlist?.tracks?.[0]?.cover_url,
    { forceHero: true },
  )

  useEffect(() => {
    // Смена id без размонтирования: подставляем кэш нового плейлиста, а не
    // показываем старый до ответа сети.
    const cached = peekCache(playlistCacheKey(id))
    if (cached) {
      setPlaylist(cached.playlist)
      setTotalTracks(cached.total)
      setLoading(false)
    } else if (!playlist || String(playlist.id) !== String(id)) {
      setLoading(true)
    }
    fetchPlaylist()
    fetchLikedTracks()
  }, [id, offline])

  // Кэш следует за списком, но хранит только первую страницу — остальное
  // догружается прокруткой.
  useEffect(() => {
    if (offline || loading || !playlist || String(playlist.id) !== String(id)) return
    writeCache(playlistCacheKey(id), {
      playlist: { ...playlist, tracks: playlist.tracks.slice(0, TRACKS_PAGE_SIZE) },
      total: totalTracks,
    })
  }, [playlist, totalTracks, loading, id, offline])

  const fetchPlaylist = async () => {
    if (!peekCache(playlistCacheKey(id))) setLoading(true)
    try {
      const response = await api.get(`/playlists/${id}`, {
        params: { skip: 0, limit: TRACKS_PAGE_SIZE },
        skipErrorToast: true,
      })
      const fresh = response.data
      const total = Number(response.headers['x-total-count']) || fresh.tracks.length
      // Фоновое обновление не должно схлопывать уже догруженные страницы:
      // свежая голова, дальше то, что пользователь успел домотать.
      setPlaylist((prev) =>
        prev && String(prev.id) === String(fresh.id) && prev.tracks.length > fresh.tracks.length
          ? { ...fresh, tracks: [...fresh.tracks, ...prev.tracks.slice(fresh.tracks.length)] }
          : fresh
      )
      setTotalTracks(total)
    } catch (error) {
      console.error('Error fetching playlist:', error)
      // Упавшее фоновое обновление оставляет на экране кэш — кроме случая,
      // когда плейлиста больше нет.
      if (error.response?.status === 404 || !peekCache(playlistCacheKey(id))) {
        invalidateCache(playlistCacheKey(id))
        setPlaylist(null)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleLoadMore = async () => {
    if (loadingMore) return
    setLoadingMore(true)
    setLoadError(false)
    try {
      const response = await api.get(`/playlists/${id}`, {
        params: { skip: playlist.tracks.length, limit: TRACKS_PAGE_SIZE },
      })
      setPlaylist((prev) => ({ ...prev, tracks: [...prev.tracks, ...response.data.tracks] }))
      setTotalTracks(Number(response.headers['x-total-count']) || totalTracks)
    } catch (error) {
      console.error('Error loading more tracks:', error)
      setLoadError(true)
      toast.error('Не удалось загрузить ещё треки')
    } finally {
      setLoadingMore(false)
    }
  }

  const hasMoreTracks = !!playlist && playlist.tracks.length < totalTracks
  // Следующая страница тянется сама, когда пользователь доскроллил до низа
  // списка. Кнопка остаётся только как способ повторить упавший запрос.
  const loadMoreRef = useInfiniteScroll(handleLoadMore, {
    enabled: hasMoreTracks && !loadingMore && !loadError,
    itemCount: playlist?.tracks.length ?? 0,
  })

  // Очередь плеера — это то, что успела загрузить страница, а грузит она
  // постранично. Без пейджера воспроизведение вставало на последнем
  // загруженном треке: для плеера это выглядело как конец плейлиста. Пейджер
  // говорит плееру, откуда дотянуть хвост самому, не дожидаясь прокрутки.
  const queuePager = () => offline ? null : ({ url: `/playlists/${id}`, total: totalTracks })
  const playOptions = { context: { kind: 'playlist', title: playlist?.name, playlistId: id } }

  const handleShuffle = async () => {
    if (shuffling || !playlist.tracks || playlist.tracks.length === 0) return
    setShuffling(true)
    try {
      await shufflePlaylist(playlist.tracks, null, queuePager(), playOptions)
    } finally {
      setShuffling(false)
    }
  }

  const handlePlayTrack = (track, index) => {
    playPlaylist(playlist.tracks, index, null, queuePager(), playOptions)
  }

  const handleToggleLike = async (track, e) => {
    e.stopPropagation()
    try {
      await toggleTrackLike(track.id)
      setUndoTrackIds(null)
    } catch (error) {
      console.error('Error toggling like:', error)
      toast.error('Не удалось обновить понравившиеся')
    }
  }

  const revertFavorites = async (idsToRemove) => {
    if (likingAll || !idsToRemove?.length) return
    setLikingAll(true)
    try {
      const data = await unlikeTracksBatch(idsToRemove)
      setUndoTrackIds(null)
      toast.info(`Убрано из любимых: ${data?.removed ?? idsToRemove.length}`)
    } catch (error) {
      console.error('Error reverting playlist favorites:', error)
      toast.error('Не удалось убрать треки из любимых')
    } finally {
      setLikingAll(false)
    }
  }

  const handleAddAllToFavorites = async () => {
    if (!usePlayerStore.getState().requireAccount()) return
    if (likingAll || offline || !playlist || totalTracks === 0) return
    if (allTracksLiked) {
      const idsToRemove = undoTrackIds?.length ? undoTrackIds : playlist.tracks.map((t) => t.id)
      await revertFavorites(idsToRemove)
      return
    }
    setLikingAll(true)
    try {
      const { data } = await api.post(`/playlists/${id}/like-all`)
      await fetchLikedTracks(true)
      const added = data?.added ?? 0
      const addedIds = data?.added_ids || []
      setUndoTrackIds(addedIds.length ? addedIds : null)
      if (added > 0) {
        toast.success(`Добавлено в любимые: ${added}`)
      } else {
        toast.success('Все треки уже в любимых')
      }
    } catch (error) {
      console.error('Error adding playlist tracks to favorites:', error)
      toast.error('Не удалось добавить треки в любимые')
    } finally {
      setLikingAll(false)
    }
  }

  // Свежие обработчики для мемоизированных строк (см. TrackTableRow):
  // ref стабилен, поэтому пересоздание функций на рендере строки не задевает.
  const trackMenu = useTrackContextMenu()
  const rowActions = useRef(null)
  rowActions.current = {
    openMenu: trackMenu.open,
    play: handlePlayTrack,
    toggleLike: handleToggleLike,
  }
  const likedSet = useMemo(() => new Set(likedTrackIds), [likedTrackIds])
  const allTracksLiked =
    Boolean(undoTrackIds?.length) ||
    (!hasMoreTracks &&
      (playlist?.tracks?.length ?? 0) > 0 &&
      playlist.tracks.every((track) => likedSet.has(track.id)))

  if (loading) {
    return (
      <Spinner page />
    )
  }

  if (!playlist) return <PageLoadError title="Не удалось загрузить плейлист" onRetry={fetchPlaylist} />

  return (
    <div className={`page-container hero-page playlist-page${backdrop.hero ? ' has-cover-hero' : ''}`}>
      <CoverBackdrop {...backdrop} />
      <header className="artist-hero">
        <div className="artist-hero-content">
          <div className="artist-hero-info">
            <div className="artist-kicker">Плейлист</div>
            <h1 className="artist-name" style={titleFitStyle(playlist.name)}>{playlist.name}</h1>
            {playlist.description && (
              <p className="playlist-hero-description">{playlist.description}</p>
            )}
            <ul className="artist-stats">
              <li>{playlist.owner?.username || 'Пользователь'}</li>
              {totalTracks > 0 && <li>{totalTracks} {plural(totalTracks, 'трек', 'трека', 'треков')}</li>}
            </ul>
          </div>
        </div>
      </header>

      <div className="artist-toolbar">
        <div className="playlist-actions round-actions">
          <button
            className="btn btn--secondary btn--lg play-button-large round-actions__icon round-actions__near-play"
            onClick={handleShuffle}
            disabled={shuffling}
            title="Перемешать и воспроизвести"
            aria-label="Перемешать"
          >
            <Shuffle size={20} />
            <span className="round-actions__label">{shuffling ? 'Загрузка…' : 'Перемешать'}</span>
          </button>
          <PlaylistPlayButton tracks={playlist.tracks} playOptions={playOptions} getQueuePager={queuePager} />
          <OfflinePlaylistDownloadButton playlist={playlist} totalTracks={totalTracks} />
          {!playlist.is_liked && (
            <button
              type="button"
              className={`btn btn--secondary btn--lg play-button-large round-actions__icon${allTracksLiked ? ' liked' : ''}`}
              onClick={handleAddAllToFavorites}
              disabled={likingAll || offline || totalTracks === 0}
              aria-label={allTracksLiked ? 'Убрать из любимых' : 'Добавить в любимые'}
              title={allTracksLiked ? 'Убрать треки из любимых' : 'Добавить все треки в любимые'}
            >
              <HeartPlusIcon size={20} filled={allTracksLiked} />
              <span className="round-actions__label">
                {likingAll ? 'Обновляем…' : allTracksLiked ? 'В любимых' : 'В любимые'}
              </span>
            </button>
          )}
          <button
            className="btn btn--secondary btn--lg play-button-large round-actions__icon"
            onClick={() =>
              shareLink({
                title: playlist.name,
                text: playlist.name,
                url: `${window.location.origin}/playlists/${playlist.id}`,
              })
            }
            aria-label="Поделиться"
            title="Поделиться"
          >
            <Share size={20} />
            <span className="round-actions__label">Поделиться</span>
          </button>
        </div>
      </div>

      <div className="playlist-tracks hero-page-sheet">
        {playlist.tracks && playlist.tracks.length > 0 ? (
          <table className="tracks-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Название</th>
                <th className="track-artist-heading">Артист</th>
                <th className="track-album-heading">Альбом</th>
                <th>Длительность</th>
                <th></th>
              </tr>
            </thead>
            <VirtualTrackBody tracks={playlist.tracks}>
              {(track, index, rowRef) => {
                const isCurrent = currentTrackId === track.id
                const isLiked = likedSet.has(track.id)
                return (
                  <TrackTableRow
                    key={track.id}
                    rowRef={rowRef}
                    track={track}
                    index={index}
                    isCurrent={isCurrent}
                    isPlaying={isCurrent && isPlaying}
                    isLiked={isLiked}
                    excludePlaylistId={id}
                    actionsRef={rowActions}
                  />
                )
              }}
            </VirtualTrackBody>
          </table>
        ) : (
          <div className="empty-playlist">
            <p>В этом плейлисте пока нет треков</p>
          </div>
        )}
        {hasMoreTracks && (
          <div className="load-more-wrapper" ref={loadMoreRef}>
            {loadError ? (
              <button
                type="button"
                className="btn btn--secondary load-more-btn"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Загрузка…' : 'Показать ещё'}
              </button>
            ) : (
              <Spinner label="Загрузка треков…" />
            )}
          </div>
        )}
      </div>
      <TrackContextMenu menu={trackMenu.menu} menuRef={trackMenu.menuRef} onClose={trackMenu.close} />
    </div>
  )
}

export default PlaylistDetail
