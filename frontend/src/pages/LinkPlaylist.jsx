import { isUuid } from '../utils/identifiers'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { usePlayerStore, trackLikeKey } from '../store/playerStore'
import { useImportStore } from '../store/importStore'
import { Plus } from '@/components/icons'
import HeartPlusIcon from '../components/HeartPlusIcon'
import api from '../services/api'
import { peekCache, writeCache } from '../services/pageCache'
import Spinner from '../components/Spinner'
import PageLoadError from '../components/PageLoadError'
import TrackTableRow from '../components/TrackTableRow'
import OfflinePlaylistDownloadButton from '../components/OfflinePlaylistDownloadButton'
import PlaylistPlayButton from '../components/PlaylistPlayButton'
import { useOffline } from '../hooks/useOffline'
import { useOfflineTracks } from '../services/offlineTracks'
import { offlineCollections } from '../services/offlineLibrary'
import { useTrackContextMenu, TrackContextMenu } from '../components/TrackContextMenu'
import { useLazyBatch } from '../hooks/useLazyBatch'
import { useInfiniteScroll } from '../hooks/useInfiniteScroll'
import { toast } from '../store/toastStore'
import { titleFitStyle } from '../utils/titleFit'
import { plural } from '../utils/format'
import CoverBackdrop, { useCoverBackdrop } from '../components/CoverBackdrop'
import './PlaylistDetail.css'
import './Artist.css'

// Ссылка Spotify/Deezer/Яндекс Музыки или плейлист YouTube Music: слушать
// сразу, без импорта. Треки
// подбираются в YouTube Music на бэке страницами (секунды на страницу), поэтому
// хвост длинной коллекции догружается по мере прокрутки, а очередь плеера
// дотягивает его сама по курсору (playerStore.extendQueueIfNeeded).
const PAGE_SIZE = 50
const LISTEN_URL = '/import/listen'

const SOURCE_LABELS = {
  spotify: 'Spotify',
  deezer: 'Deezer',
  yandex: 'Яндекс Музыка',
  ytmusic: 'YouTube Music',
}
const KIND_LABELS = {
  track: 'Трек',
  album: 'Альбом',
  playlist: 'Плейлист',
  artist: 'Популярное исполнителя',
  likes: 'Мне нравится',
}

function LinkPlaylist() {
  const [searchParams] = useSearchParams()
  const url = searchParams.get('url') || ''
  return <LinkPlaylistContent key={url} url={url} />
}

function LinkPlaylistContent({ url }) {
  const offline = useOffline()
  const offlineState = useOfflineTracks()
  const savedPlaylist = offlineCollections(offlineState).playlists.find((item) => item.id === `link:${url}`)
  const navigate = useNavigate()
  // Старые записи могли пометить оборванный список как полностью загруженный.
  const cacheKey = `link-page:${url}`
  const cached = useMemo(() => peekCache(cacheKey), [cacheKey])
  const [onlineInfo, setInfo] = useState(cached?.info ?? null)
  const [onlineTracks, setTracks] = useState(cached?.tracks ?? [])
  const [onlineNextOffset, setNextOffset] = useState(cached?.nextOffset ?? null)
  const [onlineSkipped, setSkipped] = useState(cached?.skipped ?? 0)
  const [onlineLoading, setLoading] = useState(!cached)
  const info = offline ? savedPlaylist && { ...savedPlaylist, total: savedPlaylist.tracks.length } : onlineInfo
  const tracks = offline ? savedPlaylist?.tracks || [] : onlineTracks
  const nextOffset = offline ? null : onlineNextOffset
  const skipped = offline ? 0 : onlineSkipped
  const loading = offline ? !offlineState.ready : onlineLoading
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState(false)
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)
  const moreRequest = useRef(null)
  const [importing, setImporting] = useState(false)
  const [likingAll, setLikingAll] = useState(false)
  const [undoTrackIds, setUndoTrackIds] = useState(null)
  const backdrop = useCoverBackdrop(info?.cover_url, { forceHero: true })

  const playPlaylist = usePlayerStore((s) => s.playPlaylist)
  const currentTrackId = usePlayerStore((s) => s.currentTrack?.id)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds)
  const pendingLikeKeys = usePlayerStore((s) => s.pendingLikeKeys)
  const toggleLikeForTrack = usePlayerStore((s) => s.toggleLikeForTrack)
  const fetchLikedTracks = usePlayerStore((s) => s.fetchLikedTracks)
  const likeTracksBatch = usePlayerStore((s) => s.likeTracksBatch)
  const unlikeTracksBatch = usePlayerStore((s) => s.unlikeTracksBatch)
  const materializeTrack = usePlayerStore((s) => s.materializeTrack)

  const { visibleItems: visibleTracks, sentinelRef: tracksSentinelRef } = useLazyBatch(tracks, {
    batchSize: 30,
    resetKey: url,
  })

  const fetchPage = async (skip, signal) => {
    const { data } = await api.get(LISTEN_URL, {
      params: { url, skip, limit: PAGE_SIZE },
      // Холодный подбор страницы — секунды, дольше глобального таймаута на
      // больших коллекциях не бывает, но и обрывать его незачем.
      timeout: 0,
      skipErrorToast: true,
      signal,
    })
    if (!Array.isArray(data?.tracks) ||
        (data.next_offset != null && (!Number.isInteger(data.next_offset) || data.next_offset <= skip))) {
      throw new Error('Invalid playlist page')
    }
    return data
  }

  useEffect(() => {
    if (!url) {
      navigate('/search', { replace: true })
      return
    }
    if (offline) return
    fetchLikedTracks()
    if (onlineInfo) return
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    fetchPage(0, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        const nextInfo = { source: data.source, kind: data.kind, title: data.title, cover_url: data.cover_url, total: data.total }
        setInfo(nextInfo)
        setTracks(data.tracks)
        setNextOffset(data.next_offset)
        setSkipped(data.skipped || 0)
        usePlayerStore.getState().prefetchTracks(data.tracks, 3)
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        const detail = err.response?.data?.detail
        setError(typeof detail === 'string' && detail ? detail : 'Не удалось открыть ссылку')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [url, offline, retry])

  // Кэш страницы: возврат назад не должен заново подбирать треки.
  useEffect(() => {
    if (!offline && !loading && info) writeCache(cacheKey, { info, tracks, nextOffset, skipped })
  }, [info, tracks, nextOffset, skipped, loading, offline])

  // Хвост коллекции — когда до конца отрисованного списка доскроллили.
  useEffect(() => () => moreRequest.current?.abort(), [offline])
  const loadMore = async () => {
    if (moreRequest.current || nextOffset == null) return
    const controller = new AbortController()
    moreRequest.current = controller
    setLoadingMore(true)
    setLoadMoreError(false)
    try {
      const data = await fetchPage(nextOffset, controller.signal)
      if (controller.signal.aborted) return
      setTracks((prev) => {
        const known = new Set(prev.map((t) => t.id))
        return [...prev, ...data.tracks.filter((t) => !known.has(t.id))]
      })
      setNextOffset(data.next_offset)
      setSkipped((n) => n + (data.skipped || 0))
    } catch (err) {
      if (controller.signal.aborted) return
      console.error('Link page load error:', err)
      setLoadMoreError(true)
    } finally {
      moreRequest.current = null
      setLoadingMore(false)
    }
  }
  const loadMoreSentinel = useInfiniteScroll(loadMore, {
    enabled: visibleTracks.length >= tracks.length && nextOffset != null && !loadingMore && !loadMoreError,
    rootMargin: '600px',
    itemCount: nextOffset,
  })

  const queuePager = () =>
    nextOffset != null
      ? { url: LISTEN_URL, params: { url }, total: info?.total || 0, cursor: nextOffset }
      : null

  const playOptions = { context: { kind: info?.kind || 'playlist', title: info?.title, playlistId: `link:${url}` } }

  const handlePlayTrack = (track, index) => {
    playPlaylist(tracks, index, 'external', queuePager(), playOptions)
  }

  const handleImport = async () => {
    if (importing || !info) return
    setImporting(true)
    // Ход и итог — в окне импорта, как у импорта со страницы медиатеки.
    await useImportStore.getState().start({ url, title: info.title })
    setImporting(false)
  }

  const handleToggleLike = async (track, e) => {
    e.stopPropagation()
    try {
      await toggleLikeForTrack(track, (id) => {
        setTracks((prev) => prev.map((t) => (t.id === track.id ? { ...t, db_id: id } : t)))
      })
      setUndoTrackIds(null)
    } catch (err) {
      console.error('Error toggling like:', err)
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
    } catch (err) {
      console.error('Error reverting link playlist favorites:', err)
      toast.error('Не удалось убрать треки из любимых')
    } finally {
      setLikingAll(false)
    }
  }

  const handleAddAllToFavorites = async () => {
    if (likingAll || offline || tracks.length === 0) return
    if (allTracksLiked) {
      const idsToRemove = undoTrackIds?.length
        ? undoTrackIds
        : tracks.map((t) => (isUuid(t.db_id) ? t.db_id : isUuid(t.id) ? t.id : null)).filter(Boolean)
      await revertFavorites(idsToRemove)
      return
    }
    setLikingAll(true)
    try {
      let allTracks = tracks
      let cursor = nextOffset
      if (cursor != null) {
        const known = new Set(allTracks.map((t) => t.id))
        const collected = [...allTracks]
        while (cursor != null) {
          const page = await fetchPage(cursor)
          for (const t of page.tracks) {
            if (!known.has(t.id)) {
              known.add(t.id)
              collected.push(t)
            }
          }
          cursor = page.next_offset
        }
        allTracks = collected
        setTracks(collected)
        setNextOffset(null)
      }
      const data = await likeTracksBatch(allTracks)
      if (!data) return
      if (data.resolved && Object.keys(data.resolved).length > 0) {
        setTracks((prev) =>
          prev.map((t) => {
            const key = t.source ? `${t.source}:${t.external_id ?? String(t.id).split(':').slice(1).join(':')}` : null
            const dbId = key ? data.resolved[key] : null
            return dbId && t.db_id !== dbId ? { ...t, db_id: dbId } : t
          }),
        )
      }
      const added = data.added ?? 0
      const addedIds = data.added_ids || []
      setUndoTrackIds(addedIds.length ? addedIds : null)
      if (added > 0) {
        toast.success(`Добавлено в любимые: ${added}`)
      } else {
        toast.success('Все треки уже в любимых')
      }
    } catch (err) {
      console.error('Error adding link playlist tracks to favorites:', err)
      toast.error('Не удалось добавить треки в любимые')
    } finally {
      setLikingAll(false)
    }
  }

  const ensureDbId = async (track) => {
    if (isUuid(track.db_id)) return track.db_id
    const dbId = await materializeTrack(track)
    setTracks((prev) => prev.map((t) => (t.id === track.id ? { ...t, db_id: dbId } : t)))
    return dbId
  }

  const trackMenu = useTrackContextMenu()
  const rowActions = useRef(null)
  rowActions.current = {
    openMenu: trackMenu.open,
    play: handlePlayTrack,
    toggleLike: handleToggleLike,
    resolveId: ensureDbId,
  }
  const likedSet = useMemo(() => new Set(likedTrackIds), [likedTrackIds])
  const allTracksLiked =
    nextOffset == null &&
    tracks.length > 0 &&
    tracks.every((track) => {
      const dbId = isUuid(track.db_id) ? track.db_id : null
      return (dbId ? likedSet.has(dbId) : false) || pendingLikeKeys.includes(trackLikeKey(track))
    })

  if (loading) {
    return <Spinner page label="Подбираем треки..." />
  }

  if (!offline && (error || !info)) {
    return <PageLoadError title={error || 'Не удалось открыть ссылку'} onRetry={() => setRetry((value) => value + 1)} />
  }

  if (!info) {
    return (
      <div className="page-container">
        <div className="empty-playlist">
          <p>В этой подборке нет скачанных треков</p>
        </div>
      </div>
    )
  }

  const sourceLabel = SOURCE_LABELS[info.source] || info.source
  const title = info.title || sourceLabel

  return (
    <div className={`page-container hero-page playlist-page${backdrop.hero ? ' has-cover-hero' : ''}`}>
      <CoverBackdrop {...backdrop} />
      <header className="artist-hero">
        <div className="artist-hero-content">
          <div className="artist-hero-info">
            <div className="artist-kicker">{KIND_LABELS[info.kind] || 'Подборка'} · {sourceLabel}</div>
            <h1 className="artist-name" style={titleFitStyle(title)}>{title}</h1>
            <ul className="artist-stats">
              <li>{info.total} {plural(info.total, 'трек', 'трека', 'треков')}</li>
              {skipped > 0 && <li>{skipped} не нашлось</li>}
            </ul>
          </div>
        </div>
      </header>

      <div className="artist-toolbar">
        <div className="playlist-actions round-actions">
          <PlaylistPlayButton tracks={tracks} playOptions={playOptions} getQueuePager={queuePager} source="external" />
          {info.kind !== 'track' && <OfflinePlaylistDownloadButton
            playlist={{ ...info, id: `link:${url}`, name: title, tracks,
              download_source: { type: 'link', url }, page_url: `/link?url=${encodeURIComponent(url)}` }}
            totalTracks={info.total}
          />}
          {info.kind !== 'track' && (
            <button
              type="button"
              className={`btn btn--secondary btn--lg play-button-large round-actions__icon${allTracksLiked ? ' liked' : ''}`}
              onClick={handleAddAllToFavorites}
              disabled={likingAll || offline || tracks.length === 0}
              aria-label={allTracksLiked ? 'Убрать из любимых' : 'Добавить в любимые'}
              title={allTracksLiked ? 'Убрать треки из любимых' : 'Добавить все треки в любимые'}
            >
              <HeartPlusIcon size={20} filled={allTracksLiked} />
              <span className="round-actions__label">
                {likingAll ? 'Обновляем…' : allTracksLiked ? 'В любимых' : 'В любимые'}
              </span>
            </button>
          )}
          {info.kind !== 'track' && (
            <button
              className="btn btn--secondary btn--lg play-button-large round-actions__icon"
              onClick={handleImport}
              disabled={importing || offline}
              aria-label="Добавить в медиатеку"
              title="Добавить в медиатеку"
            >
              <Plus size={20} />
              <span className="round-actions__label">{importing ? 'Добавление...' : 'Добавить в медиатеку'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="playlist-tracks hero-page-sheet">
        {tracks.length > 0 ? (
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
            <tbody>
              {visibleTracks.map((track, index) => {
                const isCurrent = currentTrackId === track.id
                const dbId = isUuid(track.db_id) ? track.db_id : null
                const isLiked =
                  (dbId ? likedSet.has(dbId) : false) ||
                  pendingLikeKeys.includes(trackLikeKey(track))
                return (
                  <TrackTableRow
                    key={track.id}
                    track={track}
                    index={index}
                    isCurrent={isCurrent}
                    isPlaying={isCurrent && isPlaying}
                    isLiked={isLiked}
                    actionsRef={rowActions}
                  />
                )
              })}
            </tbody>
          </table>
        ) : (
          !loadingMore && nextOffset == null && (
            <div className="empty-playlist">
              <p>{info.source === 'ytmusic' ? 'В плейлисте нет треков' : 'Ни один трек не нашёлся в YouTube Music'}</p>
            </div>
          )
        )}
        <div ref={tracksSentinelRef} aria-hidden="true" />
        <div ref={loadMoreSentinel} aria-hidden="true" />
        {loadingMore && <Spinner label="Подбираем треки..." />}
        {nextOffset != null && loadMoreError && (
          <div className="load-more-wrapper" role="alert">
            <p>Не удалось догрузить треки</p>
            <button type="button" className="btn btn--secondary" onClick={loadMore}>Повторить</button>
          </div>
        )}
      </div>
      <TrackContextMenu menu={trackMenu.menu} menuRef={trackMenu.menuRef} onClose={trackMenu.close} />
    </div>
  )
}

export default LinkPlaylist
