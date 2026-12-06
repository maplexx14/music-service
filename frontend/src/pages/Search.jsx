import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Download, MoreHorizontal, History, X } from '@/components/icons'
import { usePlayerStore, trackIntentHandlers } from '../store/playerStore'
import { useSearchStore } from '../store/searchStore'
import api from '../services/api'
import { intentPrefetchHandlers, prefetchArtist, prefetchCache } from '../services/pageCache'
import Spinner from '../components/Spinner'
import ArtistLink from '../components/ArtistLink'
import Carousel from '../components/Carousel'
import { useTrackContextMenu, TrackContextMenu } from '../components/TrackContextMenu'
import defaultCover from '../assets/default-cover.webp'
import { resolveCoverUrl, handleCoverError } from '../utils/media'
import { artistPath } from '../utils/artists'
import { formatDuration } from '../utils/format'
import { parseMusicLink, linkPagePath } from '../utils/musicLinks'
import SourceIcon from '../components/SourceIcon'
import SearchTrackTable from '../components/SearchTrackTable'
import './Search.css'
import { useOffline } from '../hooks/useOffline'
import { useOfflineTracks } from '../services/offlineTracks'
import { isOffline } from '../services/connectivity'
import { offlineCollections } from '../services/offlineLibrary'

// Пауза набора перед запросом. 600мс ощущались как «поиск думает»: локальная
// выдача отвечает из кэша бэка за десятки мс, ждать дольше незачем.
const SEARCH_DEBOUNCE_MS = 350

// Фильтр выдачи: «Все» или один источник треков. С фильтром страница
// показывает только его секцию — без исполнителей, плейлистов и пользователей.
const SEARCH_FILTERS = [
  { id: 'all', label: 'Все' },
  { id: 'top', label: 'Лучшие' },
  { id: 'library', label: 'Медиатека' },
  { id: 'ytmusic', label: 'YouTube Music' },
  { id: 'soundcloud', label: 'SoundCloud' },
  { id: 'deezer', label: 'Deezer' },
  { id: 'spotify', label: 'Spotify' },
]

// Deezer и Spotify ищутся только под своим фильтром: звука там нет, каждому
// результату бэк подбирает запись в YouTube Music, и в «Все» это были бы
// дубли выдачи YouTube Music ценой секунд подбора.
const PROVIDER_FILTERS = new Set(['deezer', 'spotify'])
const PROVIDER_LABELS = { deezer: 'Deezer', spotify: 'Spotify' }

// Поиск Spotify работает только с ключами на бэке — без них фильтр прячем.
// Статус один на сессию.
let spotifyStatusPromise = null
const fetchSpotifyEnabled = () => {
  if (isOffline()) return Promise.resolve(false)
  spotifyStatusPromise ??= api
    .get('/spotify/status', { skipErrorToast: true })
    .then(({ data }) => !!data?.configured)
    .catch(() => false)
  return spotifyStatusPromise
}

// «Лучшие совпадения» из своей медиатеки: локальный поиск отвечает за доли
// секунды, внешний — за секунды, и точное совпадение из базы не должно ждать
// YouTube. Скоринг повторяет aggregate._relevance на бэке: 3 — название или
// «артист название» целиком, 2 — все слова запроса есть в артисте/названии.
const LIBRARY_TOP_LIMIT = 3

const normalizeText = (s) =>
  (s || '').toLowerCase().replace(/[^\p{L}\p{N}_\s]/gu, ' ').replace(/\s+/g, ' ').trim()

const relevance = (track, qNorm, tokens) => {
  const title = normalizeText(track.title)
  const artist = normalizeText(track.artist)
  if ([title, `${artist} ${title}`, `${title} ${artist}`].includes(qNorm)) return 3
  const words = new Set(`${artist} ${title}`.split(' '))
  return tokens.every((token) => words.has(token)) ? 2 : 0
}

// Ремикс, ускорение, кавер — как artist_utils.is_derivative_title на бэке.
// При равном счёте оригинал идёт раньше, если запрос сам не просит версию.
const DERIVATIVE_ANYWHERE =
  /remix|ремикс|\brmx\b|mash\s*-?\s*up|мэшап|мешап|bootleg|бутлег|sped\s*up|speed\s*up|ускор|slowed|замедл|nightcore|найткор|karaoke|караоке|\b8d\b|bass\s*boost|\bvip\s*mix|\brework\b/i
const DERIVATIVE_TAGGED =
  /(?:[([]|\s[-–—|]\s)[^()[\]]*?(?:\bcover\b|кавер|instrumental|инструментал|(?<!\p{L})минус(?!\p{L})|reverb|реверб|\bflip\b|\bedit\b(?<!radio edit))/iu
const isDerivativeTitle = (title) =>
  DERIVATIVE_ANYWHERE.test(title || '') || DERIVATIVE_TAGGED.test(title || '')

// Тот же трек в медиатеке и во внешней выдаче — как aggregate.dedup_key.
const sameTrackKey = (track) =>
  `${normalizeText(track.artist)}|${normalizeText((track.title || '').replace(/\bfeat\.?\b.*$/i, ''))}`

// Медиатека + внешний топ одним списком, лучшие первыми; при равном счёте
// медиатека раньше (она играет сразу из нашего хранилища). Внешний топ бэк
// уже вырезал из секций источников, поэтому его не обрезаем — иначе треки
// пропали бы из выдачи совсем; выкидываем только дубли медиатеки.
const mergeTopTracks = (query, libraryTracks, externalTop) => {
  const qNorm = normalizeText(query)
  const tokens = qNorm.split(' ').filter(Boolean)
  if (tokens.length === 0) return externalTop
  const wantDerivative = isDerivativeTitle(query)
  const derivative = (track) => (!wantDerivative && isDerivativeTitle(track.title) ? 1 : 0)
  const library = libraryTracks
    .map((track) => ({ track, score: relevance(track, qNorm, tokens) }))
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score || derivative(a.track) - derivative(b.track))
    .slice(0, LIBRARY_TOP_LIMIT)
  // Внешний топ бэк отобрал со счётом не ниже 2; заново считаем, только чтобы
  // поднять точные совпадения (clean_title бэка тут нет — отсюда max).
  const external = externalTop.map((track) => ({
    track,
    score: Math.max(2, relevance(track, qNorm, tokens)),
  }))
  const seen = new Set()
  return [...library, ...external]
    .sort((a, b) => b.score - a.score || derivative(a.track) - derivative(b.track))
    .filter(({ track }) => {
      const key = sameTrackKey(track)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map(({ track }) => track)
}

// Формат записи совпадает с тем, что кладёт в кэш страница ExternalPlaylist.
const prefetchExternalPlaylist = (id) =>
  prefetchCache(`external-playlist:${id}`, `/soundcloud/playlists/${id}`, {
    select: (response) => ({ playlist: response.data.playlist, tracks: response.data.tracks }),
    maxAgeMs: 10 * 60 * 1000,
  })

function Search({ guest = false } = {}) {
  const offline = useOffline()
  const previousOffline = useRef(offline)
  useEffect(() => {
    if (previousOffline.current && !offline) useSearchStore.setState({ cachedQuery: null })
    previousOffline.current = offline
  }, [offline])
  const offlineState = useOfflineTracks()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // Всё, что должно пережить уход на другую вкладку, — в сторе: роутер
  // размонтирует страницу, и локальный useState обнулял запрос вместе с выдачей.
  const query = useSearchStore((state) => state.query)
  const setQuery = useSearchStore((state) => state.setQuery)
  const recentQueries = useSearchStore((state) => state.recentQueries)
  const rememberQuery = useSearchStore((state) => state.rememberQuery)
  const removeRecentQuery = useSearchStore((state) => state.removeRecentQuery)
  const clearRecentQueries = useSearchStore((state) => state.clearRecentQueries)
  const onlineResults = useSearchStore((state) => state.results)
  const onlineResultsQuery = useSearchStore((state) => state.resultsQuery)
  const offlineData = offlineCollections(offlineState)
  const results = offline ? {
    tracks: offlineData.tracks.filter((track) => normalizeText(`${track.title} ${track.artist}`).includes(normalizeText(query))),
    playlists: offlineData.playlists.filter((playlist) => normalizeText(playlist.name).includes(normalizeText(query))),
  } : onlineResults
  const resultsQuery = offline ? query : onlineResultsQuery
  const cachedQuery = useSearchStore((state) => state.cachedQuery)
  // Внешние источники держим раздельно: выдача показывает их отдельными
  // секциями в фиксированном порядке (см. рендер ниже).
  const onlineExternalTracks = useSearchStore((state) => state.externalTracks)
  const externalTracks = offline ? { top: [], ytmusic: [], soundcloud: [] } : onlineExternalTracks
  const onlineExternalPlaylists = useSearchStore((state) => state.externalPlaylists)
  const externalPlaylists = offline ? [] : onlineExternalPlaylists
  const onlineArtists = useSearchStore((state) => state.artists)
  const artists = offline ? [] : onlineArtists
  const onlineSearchError = useSearchStore((state) => state.searchError)
  const filter = useSearchStore((state) => state.filter)
  const setFilter = useSearchStore((state) => state.setFilter)
  const providerTracks = useSearchStore((state) => state.providerTracks)
  const [providerSearch, setProviderSearch] = useState(null)
  const [externalErrorQuery, setExternalErrorQuery] = useState(null)
  const [searchAttempt, setSearchAttempt] = useState(0)
  const [spotifyEnabled, setSpotifyEnabled] = useState(false)
  // Готовность секций привязана к запросу: пока собирается верх выдачи,
  // показываем один спиннер вместо вставки блоков над уже видимыми треками.
  const [onlineSearchLoading, setSearchLoading] = useState(null)
  const searchLoading = offline ? null : onlineSearchLoading
  // Long-press / правый клик на треке — контекстное меню (лайк и др.).
  const trackMenu = useTrackContextMenu()

  // Вставленная ссылка Spotify/Deezer/Яндекса — не запрос, а то, что надо
  // открыть: каталог по ней искать бессмысленно.
  const musicLink = useMemo(() => parseMusicLink(query), [query])

  useEffect(() => {
    if (guest || !query.trim() || musicLink) return
    const timer = window.setTimeout(() => rememberQuery(query), 1200)
    return () => window.clearTimeout(timer)
  }, [query, musicLink, guest, rememberQuery])

  // /search?q=… — сюда Android-оболочка приносит текст из «Поделиться».
  // Ссылку на трек или коллекцию сразу открываем, остальное — запрос.
  useEffect(() => {
    const shared = searchParams.get('q')
    if (shared == null) return
    if (!guest && parseMusicLink(shared)) {
      navigate(linkPagePath(shared), { replace: true })
      return
    }
    setQuery(shared)
    navigate('/search', { replace: true })
  }, [searchParams, navigate, setQuery, guest])

  useEffect(() => {
    let cancelled = false
    fetchSpotifyEnabled().then((enabled) => {
      if (cancelled) return
      setSpotifyEnabled(enabled)
      // Фильтр Spotify мог остаться в сторе, а ключи с бэка убрали.
      if (!enabled && useSearchStore.getState().filter === 'spotify') setFilter('all')
    })
    return () => {
      cancelled = true
    }
  }, [])
  const filters = offline ? SEARCH_FILTERS.filter((f) => ['all', 'library'].includes(f.id)) : spotifyEnabled ? SEARCH_FILTERS : SEARCH_FILTERS.filter((f) => f.id !== 'spotify')
  useEffect(() => { if (offline && !['all', 'library'].includes(filter)) setFilter('all') }, [offline, filter, setFilter])

  // Выдача Deezer/Spotify — под своим фильтром и только для текущего запроса.
  const providerQuery = query.trim()
  const providerResult = PROVIDER_FILTERS.has(filter) ? providerTracks[filter] : null
  const providerReady = providerResult?.q === providerQuery
  const currentProviderTracks =
    providerReady ? providerResult.tracks : []

  useEffect(() => {
    if (offline || !PROVIDER_FILTERS.has(filter) || !providerQuery || parseMusicLink(providerQuery)) {
      setProviderSearch(null)
      return
    }
    if (useSearchStore.getState().providerTracks[filter]?.q === providerQuery) {
      setProviderSearch(null)
      return
    }
    const controller = new AbortController()
    setProviderSearch({ filter, query: providerQuery, pending: true })
    const timeoutId = window.setTimeout(() => {
      api
        .get(`/import/search/${filter}`, {
          params: { q: providerQuery },
          // Холодный подбор двадцати результатов — несколько секунд.
          timeout: 0,
          skipErrorToast: true,
          signal: controller.signal,
        })
        .then(({ data }) => {
          if (controller.signal.aborted) return
          useSearchStore.getState().setProviderTracks(filter, providerQuery, data || [])
          usePlayerStore.getState().prefetchTracks(data || [], 1)
          setProviderSearch({ filter, query: providerQuery, pending: false })
        })
        .catch((error) => {
          if (controller.signal.aborted) return
          console.error(`${filter} search error:`, error)
          setProviderSearch({ filter, query: providerQuery, pending: false,
            error: `Не удалось выполнить поиск в ${PROVIDER_LABELS[filter]}.` })
        })
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [filter, providerQuery, offline, searchAttempt])

  useEffect(() => {
    const searchQuery = query.trim()
    if (searchQuery.length > 0 && !parseMusicLink(searchQuery)) {
      // Возврат на страницу с той же строкой: выдача уже в сторе целиком,
      // повторять четыре запроса незачем.
      if (useSearchStore.getState().cachedQuery === searchQuery) return

      const controller = new AbortController()
      const timeoutId = window.setTimeout(() => {
        performSearch(searchQuery, controller.signal)
      }, SEARCH_DEBOUNCE_MS)
      return () => {
        window.clearTimeout(timeoutId)
        controller.abort()
      }
    }

    useSearchStore.getState().clearSearch()
    setSearchLoading(null)
  }, [query, offline, searchAttempt])

  const performSearch = async (searchQuery, signal) => {
    const {
      beginSearch,
      setResults,
      setExternalTracks,
      setExternalPlaylists,
      setArtists,
      setSearchError,
      finishSearch,
    } = useSearchStore.getState()

    if (offline) {
      try {
        const { data } = await api.get('/search/', { params: { q: searchQuery }, signal })
        if (!signal.aborted) { setResults(data, searchQuery); finishSearch(searchQuery) }
      } catch (error) { if (!signal.aborted) setSearchError(error.message) }
      return
    }

    setSearchLoading({ query: searchQuery, local: true, upper: true, external: true })
    setExternalErrorQuery(null)
    const finishSection = (section) => {
      if (signal.aborted) return
      setSearchLoading((state) =>
        state?.query === searchQuery ? { ...state, [section]: false } : state,
      )
    }
    // Старые внешние результаты не должны смешиваться с новым запросом.
    beginSearch()

    // Все запросы запускаем параллельно, но выдачу открываем только после
    // готовности секций, которые видны в выбранном фильтре.
    const artistsRequest = api
      .get('/artists/search', {
        params: { q: searchQuery, limit: 12 },
        skipErrorToast: true,
        signal,
      })
      .then((response) => {
        if (!signal.aborted) setArtists(response.data || [])
      })
      .catch((error) => {
        if (!signal.aborted) console.error('Artist search error:', error)
      })

    // Внешний каталог дополняет «Лучшие совпадения» в верхней части выдачи.
    const externalRequest = api
      .get('/search/external/grouped', {
        // Слоты делятся между источниками (каталог артиста / YouTube Music /
        // SoundCloud), поэтому на каждый приходится примерно треть лимита.
        params: { q: searchQuery, limit: 45 },
        skipErrorToast: true,
        signal,
      })
      .then((response) => {
        if (signal.aborted) return false
        const grouped = {
          top: response.data?.top || [],
          ytmusic: response.data?.ytmusic || [],
          soundcloud: response.data?.soundcloud || [],
        }
        setExternalTracks(grouped)
        // Прогреваем резолв топ-нескольких результатов заранее — большинство
        // кликов приходится на верх списка, и к моменту клика резолв уже тёплый.
        // Ограничиваем прогрев видимой верхушкой, чтобы поиск не создавал
        // всплеск фоновых запросов на слабом клиенте или под нагрузкой.
        // ytmusic — только первый: каждый прогрев это резолв в YouTube, а
        // объём резолвов с нашего IP и вызывает bot-check. Остальное греет
        // hover/pointerdown (prefetchOnIntent) перед реальным кликом.
        // Есть блок «Лучшие совпадения» — греем только его: туда уходят самые
        // вероятные клики, а остальные секции греет intent-префетч.
        if (grouped.top.length > 0) {
          usePlayerStore.getState().prefetchTracks(grouped.top, 1)
        } else {
          usePlayerStore.getState().prefetchTracks(grouped.ytmusic, 1)
          usePlayerStore.getState().prefetchTracks(grouped.soundcloud, 2)
        }
        return true
      })
      .catch((error) => {
        if (!signal.aborted) {
          console.error('External search error:', error)
          setExternalErrorQuery(searchQuery)
        }
        return false
      })
      .finally(() => {
        finishSection('external')
      })
    // Плейлисты всех сервисов одной лентой (бэк чередует источники); Spotify —
    // только когда на бэке есть ключи.
    const externalPlaylistsRequest = fetchSpotifyEnabled()
      .then((spotify) =>
        api.get('/search/external/playlists', {
          params: {
            q: searchQuery,
            limit: 6,
            sources: ['soundcloud', 'ytmusic', 'deezer', ...(spotify ? ['spotify'] : [])].join(','),
          },
          skipErrorToast: true,
          signal,
        }),
      )
      .then((response) => {
        if (!signal.aborted) setExternalPlaylists(response.data)
      })
      .catch((error) => {
        if (!signal.aborted) console.error('External playlist search error:', error)
      })
    const upperRequest = Promise.allSettled([artistsRequest, externalPlaylistsRequest])
      .then(() => finishSection('upper'))

    let localSucceeded = false
    try {
      // Слэш в конце: без него FastAPI отвечает 307, и каждый поиск платил
      // лишний раунд-трип до первой выдачи.
      const response = await api.get('/search/', {
        // 50, а не 20: при поиске по имени артиста выдача — это его треки,
        // и на двадцати позициях дискография обрывается на середине.
        params: { q: searchQuery, limit: 50 },
        // Ошибку показывает сама страница (searchError) — тост её дублировал.
        skipErrorToast: true,
        signal,
      })
      if (signal.aborted) return
      setResults(response.data, searchQuery)
      localSucceeded = true
    } catch (error) {
      if (signal.aborted) return
      console.error('Local search error:', error)
      setResults({ tracks: [], playlists: [] }, searchQuery)
      setSearchError('Не удалось выполнить поиск. Попробуйте ещё раз.')
    } finally {
      finishSection('local')
    }

    // Закешированным запрос считается только когда дособраны все секции.
    // Выдачу, оборванную уходом на другую вкладку, возврат должен догрузить,
    // а не принять за готовую — иначе внешние секции пропадут насовсем.
    const [, externalSucceeded] = await Promise.all([upperRequest, externalRequest])
    if (!signal.aborted && localSucceeded && externalSucceeded) finishSearch(searchQuery)
  }

  const topTracks = useMemo(
    () => mergeTopTracks(resultsQuery, results.tracks, externalTracks.top),
    [resultsQuery, results.tracks, externalTracks.top],
  )
  // Поднятые в «Лучшие» треки медиатеки из её секции убираем — кроме фильтра
  // «Медиатека», где она показывается целиком.
  const libraryTracks = useMemo(() => {
    if (filter === 'library') return results.tracks
    const lifted = new Set(topTracks.map((track) => track.id))
    return results.tracks.filter((track) => !lifted.has(track.id))
  }, [filter, results.tracks, topTracks])

  const handlePlayTrack = (track) => {
    const { playTrack } = usePlayerStore.getState()
    playTrack(track, libraryTracks)
  }

  // Очередь — список своей секции: клик по треку из YouTube Music продолжает
  // выдачу YouTube Music, а не прыгает в SoundCloud.
  const handlePlayExternalTrack = (track, queue) => {
    const { playTrack } = usePlayerStore.getState()
    playTrack(track, queue, 'external')
  }

  const handleOpenExternalPlaylist = (playlist) => {
    // Открываем просмотр — импорт в библиотеку только по явной кнопке там.
    // У SoundCloud своя страница со звуком, остальные слушаются по ссылке.
    if (playlist.source === 'soundcloud') {
      navigate(`/external/soundcloud/playlists/${playlist.external_id}`)
    } else {
      navigate(linkPagePath(playlist.permalink_url))
    }
  }

  const showAll = filter === 'all'
  const shows = (id) => (showAll && !PROVIDER_FILTERS.has(id)) || filter === id
  // До запуска запроса (включая debounce и возврат к неполной выдаче)
  // секции тоже считаются загружающимися — старые результаты не мелькают.
  const pending = searchLoading?.query === providerQuery
    ? searchLoading
    : {
        local: cachedQuery !== providerQuery,
        upper: cachedQuery !== providerQuery,
        external: cachedQuery !== providerQuery,
      }
  const providerLoading = !providerReady && (
    providerSearch?.filter !== filter ||
    providerSearch?.query !== providerQuery ||
    providerSearch.pending
  )
  const loadingByFilter = {
    all: pending.local || pending.upper || pending.external,
    top: pending.local || pending.external,
    library: pending.local,
    ytmusic: pending.external,
    soundcloud: pending.external,
    deezer: providerLoading,
    spotify: providerLoading,
  }
  const loading = !!providerQuery && !musicLink && loadingByFilter[filter]
  let searchError = null
  if (!offline) {
    if (PROVIDER_FILTERS.has(filter)) {
      if (providerSearch?.filter === filter && providerSearch.query === providerQuery) searchError = providerSearch.error
    } else {
      if (filter !== 'library' && externalErrorQuery === providerQuery) searchError = 'Не удалось загрузить треки из внешних сервисов.'
      if (!searchError && ['all', 'top', 'library'].includes(filter)) searchError = onlineSearchError
    }
  }

  const hasResults = showAll
    ? results.tracks.length > 0 ||
      topTracks.length > 0 ||
      externalTracks.ytmusic.length > 0 ||
      externalTracks.soundcloud.length > 0 ||
      results.playlists.length > 0 ||
      externalPlaylists.length > 0 ||
      artists.length > 0
    : {
        top: topTracks,
        library: results.tracks,
        ytmusic: externalTracks.ytmusic,
        soundcloud: externalTracks.soundcloud,
        deezer: currentProviderTracks,
        spotify: currentProviderTracks,
      }[filter].length > 0

  // Секция внешних треков: разметка одна на оба источника, отличаются только
  // заголовком и списком.
  const renderExternalSection = (title, tracks) => {
    if (tracks.length === 0) return null
    return (
      <div className="results-section">
        <h2 className="results-title">{title}</h2>
        <SearchTrackTable
          tracks={tracks}
          onPlay={(track) => handlePlayExternalTrack(track, tracks)}
          trackMenu={trackMenu}
        />
        <div className="tracks-list search-mobile-tracks">
          {tracks.map((track) => (
            // intent-префетч: наведение/касание строки прогревает резолв на
            // бэке до клика — важно для результатов ниже топ-4 (их автопрогрев
            // не покрывает, см. performSearch).
            <div
              key={track.id}
              className="track-item"
              data-fast-tap=""
              onClick={() => handlePlayExternalTrack(track, tracks)}
              {...trackIntentHandlers(track)}
              {...trackMenu.getProps(track)}
            >
              <span className="source-cover">
                <img
                  src={resolveCoverUrl(track.cover_url, 'thumb') || defaultCover}
                  alt={track.title}
                  className="track-item-cover"
                  loading="lazy"
                  decoding="async"
                  onError={handleCoverError}
                />
                <SourceIcon source={track.provider || track.source} />
              </span>
              <div className="track-item-info">
                <div className="track-item-title">
                  {track.title}
                  {/* E — оригинал с явным контентом, CLEAN — цензурная
                      редакция: см. aggregate._mark_clean / ytdlp.is_explicit. */}
                  {track.is_explicit && <span className="track-badge track-badge-e">E</span>}
                  {track.is_clean && <span className="track-badge track-badge-clean">CLEAN</span>}
                </div>
                <ArtistLink artist={track.artist} className="track-item-artist" />
              </div>
              <div className="track-item-meta">
                {/* Источник виден по заголовку секции, а вот длительности
                    в выдаче не хватало: по ней отличают трек от часового
                    микса или получасовой «версии» с тем же названием. */}
                {formatDuration(track.duration) && (
                  <span className="track-item-duration">{formatDuration(track.duration)}</span>
                )}
                {track.download_allowed && track.download_url && (
                  <a
                    className="track-download"
                    href={track.download_url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(event) => event.stopPropagation()}
                    aria-label={`Скачать ${track.title}`}
                  >
                    <Download size={18} />
                  </a>
                )}
                {/* Три точки — как в мобильных таблицах треков: открывают то же
                    контекстное меню, что и долгое нажатие на строку. */}
                <button
                  type="button"
                  className="track-item-menu"
                  onClick={(event) => {
                    event.stopPropagation()
                    trackMenu.open(track, event)
                  }}
                  title="Действия с треком"
                  aria-label={`Действия с треком ${track.title}`}
                  aria-haspopup="menu"
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="page-container search-page">
      <div className="search-header">
        {/* type=search + enterKeyHint: клавиатура телефона показывает «Найти»,
            а Enter её прячет — результаты ищутся по мере ввода, и нажатие
            означает «хватит, покажи». Автоисправление и заглавная буква в
            начале для имён артистов и названий только мешают. */}
        <input
          type="search"
          enterKeyHint="search"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Что вы хотите послушать?"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            if (!guest && !musicLink) rememberQuery(query)
            e.currentTarget.blur()
            if (musicLink) navigate(linkPagePath(query))
          }}
          className="search-input"
          autoFocus
        />
        {/* Фильтры — в липкой шапке, под полем: вне её в iOS PWA (клавиатура
            поднимает и прокручивает экран) лента уезжала под строку поиска
            и до неё было не добраться. */}
        {query && !musicLink && (
          <div className="search-filters" role="radiogroup" aria-label="Источник">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={filter === item.id}
                className={`search-filter${filter === item.id ? ' active' : ''}`}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading && (
        <Spinner label={PROVIDER_FILTERS.has(filter) ? `Ищем в ${PROVIDER_LABELS[filter]}...` : 'Поиск...'} />
      )}

      {musicLink && (
        <Link to={linkPagePath(query)} className="search-link-card">
          <span className="search-link-card__kicker">{musicLink.label} · {musicLink.service}</span>
          <span className="search-link-card__title">Слушать по ссылке</span>
          <span className="search-link-card__hint">Треки подберутся из YouTube Music, без импорта в медиатеку</span>
        </Link>
      )}

      {!loading && query && !musicLink && searchError && (
        <div className="search-error" role="alert">
          <p>{searchError}</p>
          <button type="button" className="btn btn--secondary" onClick={() => setSearchAttempt((attempt) => attempt + 1)}>Повторить</button>
        </div>
      )}

      {/* Порядок секций фиксирован: исполнители → плейлисты → лучшие
          совпадения → треки из медиатеки → YouTube Music → SoundCloud.
          Исполнители и плейлисты сверху — это не результат, а переход: одно
          нажатие вместо выискивания артиста или подборки среди треков.
          Показываем выдачу, когда верхние секции собраны, чтобы они больше
          не сдвигали треки. С фильтром ждём только его секцию. */}
      {!loading && query && !musicLink && (
        <div className="search-results">
          {showAll && artists.length > 0 && (
            <div className="results-section artists-section">
              <h2 className="results-title">Исполнители</h2>
              <Carousel
                items={artists}
                label="Исполнители"
                renderItem={(item) => (
                  <Link
                    key={item.name}
                    to={artistPath(item.name)}
                    className="artist-card"
                    title={`Открыть страницу «${item.name}»`}
                    {...(!guest ? intentPrefetchHandlers(() => prefetchArtist(item.name)) : {})}
                  >
                    <img
                      src={resolveCoverUrl(item.cover_url) || defaultCover}
                      alt={item.name}
                      className="artist-card-cover"
                      loading="lazy"
                      decoding="async"
                      onError={handleCoverError}
                    />
                    <div className="artist-card-name">{item.name}</div>
                  </Link>
                )}
              />
            </div>
          )}

          {showAll && results.playlists.length > 0 && (
            <div className="results-section">
              <h2 className="results-title">Плейлисты</h2>
              <Carousel
                items={results.playlists}
                label="Плейлисты"
                renderItem={(playlist) => (
                  <div
                    key={playlist.id}
                    className="playlist-card"
                    onClick={() => navigate(playlist.page_url || `/playlists/${playlist.id}`)}
                  >
                    <img
                      src={resolveCoverUrl(playlist.cover_url) || defaultCover}
                      alt={playlist.name}
                      className="playlist-cover"
                      loading="lazy"
                      decoding="async"
                      onError={handleCoverError}
                    />
                    <div className="playlist-info">
                      <div className="playlist-name" title={playlist.name}>{playlist.name}</div>
                      {playlist.description && (
                        <div className="playlist-description">{playlist.description}</div>
                      )}
                    </div>
                  </div>
                )}
              />
            </div>
          )}

          {showAll && externalPlaylists.length > 0 && (
            <div className="results-section">
              <h2 className="results-title">Плейлисты сервисов</h2>
              <Carousel
                items={externalPlaylists}
                label="Плейлисты сервисов"
                renderItem={(playlist) => (
                  <div
                    key={playlist.id}
                    className="playlist-card"
                    onClick={() => handleOpenExternalPlaylist(playlist)}
                    {...(!guest && playlist.source === 'soundcloud'
                      ? intentPrefetchHandlers(() => prefetchExternalPlaylist(playlist.external_id))
                      : {})}
                    title="Открыть плейлист"
                  >
                    <span className="source-cover">
                      <img
                        src={resolveCoverUrl(playlist.cover_url) || defaultCover}
                        alt={playlist.title}
                        className="playlist-cover"
                        loading="lazy"
                        decoding="async"
                        onError={handleCoverError}
                      />
                      <SourceIcon source={playlist.source} />
                    </span>
                    <div className="playlist-info">
                      <div className="playlist-name" title={playlist.title}>{playlist.title}</div>
                      <div className="playlist-description">
                        {[playlist.owner, playlist.track_count > 0 && `${playlist.track_count} треков`]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                  </div>
                )}
              />
            </div>
          )}

          {shows('top') && renderExternalSection('Лучшие совпадения', topTracks)}
          {PROVIDER_FILTERS.has(filter) &&
            renderExternalSection(PROVIDER_LABELS[filter], currentProviderTracks)}

          {shows('library') && libraryTracks.length > 0 && (
            <div className="results-section">
              <h2 className="results-title">Треки</h2>
              <SearchTrackTable tracks={libraryTracks} onPlay={handlePlayTrack} trackMenu={trackMenu} />
              <div className="tracks-list search-mobile-tracks">
                {libraryTracks.map((track) => (
                  <div
                    key={track.id}
                    className="track-item"
                    data-fast-tap=""
                    onClick={() => handlePlayTrack(track)}
                    {...trackIntentHandlers(track)}
                    {...trackMenu.getProps(track)}
                  >
                    <span className="source-cover">
                      <img
                        src={resolveCoverUrl(track.cover_url, 'thumb') || defaultCover}
                        alt={track.title}
                        className="track-item-cover"
                        onError={handleCoverError}
                        loading="lazy"
                        decoding="async"
                      />
                      <SourceIcon source={track.source} />
                    </span>
                    <div className="track-item-info">
                      <div className="track-item-title">{track.title}</div>
                      <ArtistLink artist={track.artist} className="track-item-artist" />
                    </div>
                    <div className="track-item-meta">
                      {formatDuration(track.duration) && (
                        <span className="track-item-duration">{formatDuration(track.duration)}</span>
                      )}
                      <button
                        type="button"
                        className="track-item-menu"
                        onClick={(event) => {
                          event.stopPropagation()
                          trackMenu.open(track, event)
                        }}
                        title="Действия с треком"
                        aria-label={`Действия с треком ${track.title}`}
                        aria-haspopup="menu"
                      >
                        <MoreHorizontal size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {shows('ytmusic') && renderExternalSection('YouTube Music', externalTracks.ytmusic)}
          {shows('soundcloud') && renderExternalSection('SoundCloud', externalTracks.soundcloud)}

          {!hasResults && !searchError && (
            <div className="no-results">
              <p>Ничего не найдено</p>
            </div>
          )}
        </div>
      )}

      {!query.trim() && !guest && recentQueries.length > 0 && (
        <section className="search-recents" aria-labelledby="search-recents-title">
          <div className="search-recents-header">
            <h2 id="search-recents-title">Недавние запросы</h2>
            <button type="button" onClick={clearRecentQueries}>Очистить</button>
          </div>
          <ul className="search-recents-list">
            {recentQueries.map((recent) => (
              <li key={recent}>
                <button type="button" className="search-recent-query" onClick={() => { rememberQuery(recent); setQuery(recent) }}>
                  <History size={20} aria-hidden="true" />
                  <span>{recent}</span>
                </button>
                <button type="button" className="search-recent-remove" aria-label={`Удалить запрос «${recent}»`} onClick={() => removeRecentQuery(recent)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!query.trim() && (guest || recentQueries.length === 0) && (
        <div className="search-placeholder">
          <h2>Найдите любимую музыку</h2>
          <p>Ищите треки, плейлисты и исполнителей — или вставьте ссылку Spotify, Deezer, Яндекс Музыки</p>
        </div>
      )}
      <TrackContextMenu menu={trackMenu.menu} menuRef={trackMenu.menuRef} onClose={trackMenu.close} />
    </div>
  )
}

export default Search

