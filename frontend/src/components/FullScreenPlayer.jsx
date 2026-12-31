import { getTrackDbId } from '../utils/identifiers'
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ChevronDown, ThumbsDown, Share, Maximize2, Minimize2, Disc3, Flow } from '@/components/icons'
import { Download, SkipBack, SkipForward, Play, Pause, Shuffle, Repeat1, AlignLeft, ListPlus } from './icons/PlayerIcons'
import LikeHeart from './LikeHeart'
import OfflineDownloadButton from './OfflineDownloadButton'
import {
  invalidateFlowPreload,
  postRecommendationEvent,
  trackLikeKey,
  usePlayerStore,
} from '../store/playerStore'
import { useLyrics } from '../hooks/useLyrics'
import { useCompactLayout } from '../hooks/useMediaQuery'
import { useAuthStore } from '../store/authStore'
import { useUiSettingsStore } from '../store/uiSettingsStore'
import { useCoverColors } from '../hooks/useCoverColors'
import { useThemeColor } from '../hooks/useThemeColor'
import { toast } from '../store/toastStore'
import { openAddToPlaylist } from '../store/addToPlaylistStore'
import defaultCover from '../assets/default-cover.webp'
import brandWordmark from '../assets/bolt-wordmark-desktop.webp'
import { resolveCoverUrl, handleCoverError, isCoverReady } from '../utils/media'
import { rememberCoverImage } from '../utils/coverCache'
import { heroImageStyle, useHeroCover } from '../hooks/useHeroCover'
import { haptic, HAPTIC } from '../utils/haptics'
import { CAROUSEL_SWITCH_DELAY_MS, settleStrip, SETTLE_MS } from '../utils/settleStrip'
import { skipForward } from '../services/playerTransport'
import { isOffline } from '../services/connectivity'
import { beginCloseMorph, isCoverMorphActive, subscribeCoverMorph } from '../utils/coverMorph'
import { usePlaybackProgress } from '../hooks/usePlaybackProgress'
import { holdHeavyAnimations, morphTransition } from '../services/navigation'
import LyricsPanel from './LyricsPanel'
const DesktopCdPlayer = lazy(() => import('./DesktopCdPlayer'))
import ArtistLink from './ArtistLink'
import './FullScreenPlayer.css'

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

// Зазор между обложками в карусели, px. Тот же шаг задаёт CSS через
// --art-gap (ставится инлайном), чтобы JS и вёрстка не разъехались.
const ART_GAP = 24
// Второй тап по обложке в пределах этого окна — лайк.
const DOUBLE_TAP_MS = 300
// Скорость отпускания — по последним ~80 мс касания (как в useTrackCarousel):
// медленно тянул, а в конце швырнул — это флик.
const VELOCITY_WINDOW_MS = 80

// Сердце логотипа поверх обложки при лайке — тот же LikeHeart, что в
// кнопке лайка, с той же анимацией (полоса по мазку, заливка, молния), только
// крупно. Обёртка всплывает и гаснет (CSS), сердце внутри анимирует себя само.
//
// Убирается по таймеру длиной в CSS-анимацию, а не по animationend: в
// облегчённом режиме и при «Уменьшении движения» анимации выключены,
// события нет — и сердце оставалось на обложке навсегда.
const BURST_MS = 1300

function LikeBurst({ onDone }) {
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone
  useEffect(() => {
    const timer = setTimeout(() => onDoneRef.current(), BURST_MS)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="fullscreen-like-burst" aria-hidden="true">
      <LikeHeart liked burst size={190} />
    </div>
  )
}

// Ползунок — правый край обёртки во всю ширину полосы, сдвинутой на
// (ratio − 1) своей ширины: тот же композитинг, что у scaleX заливки.
function thumbTransform(ratio) {
  return `translateX(${(ratio - 1) * 100}%)`
}

// Фон плеера — приглушённый цвет обложки. Новый цвет проявляется слоем
// поверх прежнего (opacity ведёт композитор), а не transition background-color:
// тот перекрашивал весь экран на каждом кадре 0,6 с — ровно во время выезда
// плеера и доезда карусели на смене трека. Слой под проявившимся убираем;
// больше трёх не держим (без анимаций, в облегчённом режиме, конца проявления
// не бывает).
const MAX_TINT_LAYERS = 3

// Слои проявления: новое значение — новый слой поверх (is-entering), слой
// под проявившимся убирает settle. Общие для цвета фона и обложки-фона.
function useFadeLayers(value) {
  const [layers, setLayers] = useState(() => [{ key: 0, value, entering: false }])
  const [shownValue, setShownValue] = useState(value)
  if (value !== shownValue) {
    setShownValue(value)
    setLayers((prev) => [
      ...prev.slice(1 - MAX_TINT_LAYERS),
      { key: prev[prev.length - 1].key + 1, value, entering: true },
    ])
  }
  const settle = (key) =>
    setLayers((prev) => {
      const index = prev.findIndex((layer) => layer.key === key)
      return index > 0 ? prev.slice(index) : prev
    })
  return [layers, settle]
}

function TintBackdrop({ palette, children }) {
  const [layers, settle] = useFadeLayers(palette)

  return (
    <div className="fullscreen-backdrop" aria-hidden="true">
      {layers.map((layer) => (
        <div
          key={layer.key}
          className={`fullscreen-tint${layer.entering ? ' is-entering' : ''}`}
          style={layer.value ? {
            '--cover-light': layer.value[0],
            '--cover-mid': layer.value[1],
            '--cover-dark': layer.value[2],
          } : undefined}
          onAnimationEnd={layer.entering ? () => settle(layer.key) : undefined}
        />
      ))}
      {children}
    </div>
  )
}

function HeroBackdrop({ cover, className = 'fullscreen-hero' }) {
  const [layers, settle] = useFadeLayers(cover)

  return (
    <div className={className}>
      {layers.map((layer) => (
        <img
          key={layer.key}
          className={`fullscreen-hero-img${layer.entering ? ' is-entering' : ''}`}
          src={layer.value.url}
          style={heroImageStyle(layer.value)}
          alt=""
          data-no-fade=""
          decoding="async"
          draggable={false}
          onLoad={(event) => rememberCoverImage(event.currentTarget)}
          onAnimationEnd={layer.entering ? () => settle(layer.key) : undefined}
        />
      ))}
    </div>
  )
}

const fillTransform = (ratio) => `scaleX(${ratio})`

// Прогресс-блок вынесен в отдельный компонент: только он подписан на
// currentTime. Остальной полноэкранный плеер (обложка, кнопки, жесты) не
// перерисовывается на каждом тике воспроизведения.
//
// Store тикает раз в секунду (троттлинг timeupdate в Player), и полоса,
// нарисованная по нему, прыгала бы секундными шагами. Заливку и ползунок
// ведёт композитор (hooks/usePlaybackProgress) — без rAF-цикла в главном
// потоке, который раньше писал transform каждый кадр, пока играет.
// Под пальцем полосу двигает жест: transform пишем напрямую, React его не
// рисует — иначе его инлайновый style спорил бы с анимацией.
function FullScreenProgress() {
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const seekTo = usePlayerStore((s) => s.seekTo)
  const fillRef = useRef(null)
  const thumbRef = useRef(null)
  const progress = usePlaybackProgress([
    { ref: fillRef, frame: fillTransform },
    { ref: thumbRef, frame: thumbTransform },
  ])
  // Протяжка ползунка: доля под пальцем, пока он не отпущен. Перематываем
  // один раз, на отпускании, — серия перемоток по потоку в WebKit залипает
  // в seeking (см. kickStalled в Player).
  const dragRef = useRef(null)
  const [dragRatio, setDragRatio] = useState(null)

  const showDrag = (ratio) => {
    if (fillRef.current) fillRef.current.style.transform = fillTransform(ratio)
    if (thumbRef.current) thumbRef.current.style.transform = thumbTransform(ratio)
    setDragRatio(ratio)
  }

  const ratioAt = (e, rect) => Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))

  const handlePointerDown = (e) => {
    if (!duration || e.button > 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const rect = e.currentTarget.getBoundingClientRect()
    dragRef.current = { pointerId: e.pointerId, rect }
    progress.current.hold()
    showDrag(ratioAt(e, rect))
  }

  const handlePointerMove = (e) => {
    const drag = dragRef.current
    if (!drag || e.pointerId !== drag.pointerId) return
    showDrag(ratioAt(e, drag.rect))
  }

  const finishDrag = (e) => {
    const drag = dragRef.current
    if (!drag || e.pointerId !== drag.pointerId) return
    dragRef.current = null
    const next = ratioAt(e, drag.rect)
    setDragRatio(null)
    // Касание отобрала система — позицию не трогаем. Перемотка — до release:
    // полоса встаёт на заказанную позицию, а не откатывается к звуку.
    if (e.type !== 'pointercancel' && duration) seekTo(next * duration, 'fullscreen-bar')
    progress.current.release()
  }

  return (
    <div className="fullscreen-progress">
      <div
        className={`fullscreen-progress-bar${dragRatio != null ? ' is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        role="slider"
        aria-label="Перемотка"
        aria-valuemin={0}
        aria-valuemax={Math.floor(duration || 0)}
        aria-valuenow={Math.floor(currentTime || 0)}
      >
        <div className="fullscreen-progress-track">
          <div ref={fillRef} className="fullscreen-progress-fill" />
        </div>
        <div ref={thumbRef} className="fullscreen-progress-thumb" />
      </div>
      <div className="fullscreen-progress-time">
        <span>{formatTime(dragRatio != null ? dragRatio * duration : currentTime)}</span>
        <span>{formatTime(duration)}</span>
      </div>

    </div>
  )
}

function FullScreenPlayer() {
  const isMobile = useCompactLayout()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause)
  const previousTrack = usePlayerStore((s) => s.previousTrack)
  const nextTrack = usePlayerStore((s) => s.nextTrack)
  const closeFullScreen = usePlayerStore((s) => s.closeFullScreen)
  const isRepeatOne = usePlayerStore((s) => s.isRepeatOne)
  const isShuffle = usePlayerStore((s) => s.isShuffle)
  const toggleRepeatOne = usePlayerStore((s) => s.toggleRepeatOne)
  const flowSeedTrack = usePlayerStore((s) => s.flowSeedTrack)
  const startTrackFlow = usePlayerStore((s) => s.startTrackFlow)
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle)
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds)
  const fetchLikedTracks = usePlayerStore((s) => s.fetchLikedTracks)
  const pendingLikeKeys = usePlayerStore((s) => s.pendingLikeKeys)
  const toggleLikeForTrack = usePlayerStore((s) => s.toggleLikeForTrack)
  const dislikedTrackIds = usePlayerStore((s) => s.dislikedTrackIds)
  const fetchDislikedTracks = usePlayerStore((s) => s.fetchDislikedTracks)
  const toggleTrackDislike = usePlayerStore((s) => s.toggleTrackDislike)
  const materializeTrack = usePlayerStore((s) => s.materializeTrack)
  const materializeCurrentTrack = usePlayerStore((s) => s.materializeCurrentTrack)
  const karaokeMode = usePlayerStore((s) => s.karaokeMode)
  const fullscreenCdPlayer = useUiSettingsStore((s) => s.fullscreenCdPlayer)
  const toggleFullscreenCdPlayer = useUiSettingsStore((s) => s.toggleFullscreenCdPlayer)
  const showFullscreenCdPlayer = fullscreenCdPlayer && !isMobile
  const prevTrack = usePlayerStore((s) => s.getPrevTrack())
  const upNext = usePlayerStore((s) => s.getNextTrack(1))
  const [loadingLike, setLoadingLike] = useState(false)
  const [loadingDislike, setLoadingDislike] = useState(false)
  // Свайп вниз двигает плеер напрямую через style, без стейта: setState на
  // каждый touchmove перерисовывал весь плеер каждый кадр жеста.
  const playerRef = useRef(null)
  const [isClosing, setIsClosing] = useState(false)
  // Обложка скрыта, пока летит её морф-клон (мини-плеер ⇄ фуллскрин) —
  // иначе под клоном была бы вторая картинка.
  const [coverHidden, setCoverHidden] = useState(isCoverMorphActive)
  const [lyricsMode, setLyricsMode] = useState(false)
  // Текст песни во весь экран (телефон): подпись, перемотка и кнопки
  // прячутся, внизу остаётся узкая полоса с названием и плеем.
  const [lyricsExpanded, setLyricsExpanded] = useState(false)
  const expanded = lyricsMode && lyricsExpanded
  const gestureRef = useRef(null)
  const stripRef = useRef(null)
  // Смещение карусели в момент, когда свайп переключил трек: с него новая
  // обложка доезжает на место (см. эффект на смену трека).
  const swipeDxRef = useRef(0)
  // Скорость пальца в тот же момент — доезд продолжает её (см. settleStrip).
  const swipeVRef = useRef(0)
  const lastSlidesRef = useRef(null)
  const lastTapRef = useRef(0)
  const [burst, setBurst] = useState(0)
  // Обложка переезжает влево и уменьшается, текст проявляется справа —
  // одним морфом, а не скачком раскладки (см. morphTransition).
  // artReturn — обложка вернулась после текста: на телефоне она проявляется
  // (класс was-compact), но не при открытии плеера, где летит морф обложки.
  const [artReturn, setArtReturn] = useState(false)
  const toggleLyrics = () =>
    morphTransition('lyrics', () =>
      flushSync(() => {
        setArtReturn(lyricsMode)
        setLyricsMode(!lyricsMode)
      }),
    )

  // Keep the initial layout in sync with the way fullscreen was opened.
  // Karaoke mode always starts with lyrics; a plain cover click always resets them.
  useEffect(() => {
    setLyricsMode(Boolean(karaokeMode))
  }, [karaokeMode])

  const { syncedLines, plainText, loading: lyricsLoading, error: lyricsError } = useLyrics(isAuthenticated ? currentTrack : null)
  const hasLyrics = syncedLines.length > 0 || plainText.length > 0

  const coverUrl = useMemo(
    () => resolveCoverUrl(currentTrack?.cover_url, true) || defaultCover,
    [currentTrack?.cover_url],
  )

  // Фон плеера и статус-бар Android — в приглушённый цвет обложки.
  // Средний цвет — по миниатюре: цвет тот же, а hi-res 1000×1000 drawImage
  // декодировал бы синхронно в главном потоке — замер на iPhone 13 ловил
  // кадры по 200–280 мс на каждой смене трека в открытом плеере.
  const palette = useCoverColors(currentTrack?.cover_url)
  useThemeColor(
    true,
    resolveCoverUrl(currentTrack?.cover_url, 'thumb') || coverUrl,
  )

  // Одна раскладка для всех обложек: полная обложка растянута на весь экран.
  // Подложка — самая чёткая из готовых: full, если мини-плеер успел его
  // прогреть (см. прогрев обложки в Player), иначе миниатюра из кэша.
  const heroFull = resolveCoverUrl(currentTrack?.cover_url, true)
  const heroThumb = isCoverReady(heroFull)
    ? heroFull
    : resolveCoverUrl(currentTrack?.cover_url, 'thumb')
  const heroInfo = useHeroCover(resolveCoverUrl(currentTrack?.cover_url, 'hero'))
  const hero = useMemo(
    () => (coverUrl ? { ...(heroInfo || { url: coverUrl }), thumb: heroThumb } : null),
    [coverUrl, heroInfo, heroThumb],
  )

  const heroUrl = hero?.url
  // С текстом песни обложки на экране нет — и фоном тоже: строки читаются
  // по ровному цвету, а не по картинке. Подпись при этом остаётся на месте
  // (has-cover-info): включение текста не двигает название и артиста.
  const hasHero = Boolean(heroUrl) && !lyricsMode
  // А под текстом песни — та же обложка, размытая во весь экран. Размытие
  // не требует чёткой картинки: берём миниатюру из кэша, подойдёт и превью
  // клипа 16:9.
  const blurUrl = lyricsMode || (!palette && currentTrack?.cover_url)
    ? resolveCoverUrl(currentTrack?.cover_url, 'thumb') || coverUrl
    : null
  const blurCover = useMemo(() => (blurUrl ? { url: blurUrl } : null), [blurUrl])

  // Смена трека — карусель доезжает: обложка, что была соседом справа
  // (вперёд) или слева (назад), уже стоит в центре, а полосу сдвигаем туда,
  // где эта обложка была на экране, и отпускаем в ноль. Переключение
  // кнопками — тот же сдвиг на шаг, свайпом — от точки, где отпустил палец.
  useLayoutEffect(() => {
    const strip = stripRef.current
    const last = lastSlidesRef.current
    const dx = swipeDxRef.current
    const velocity = swipeVRef.current
    swipeDxRef.current = 0
    swipeVRef.current = 0
    if (!strip || !last || last.id === currentTrack?.id) return
    const id = currentTrack?.id
    const dir = id === last.nextId ? 1 : id === last.prevId ? -1 : 0
    settleStrip(strip, dir ? dx + dir * (strip.offsetWidth + ART_GAP) : 0, {
      velocity: dx ? velocity : undefined,
    })
  }, [currentTrack?.id])

  // Полноразмерная обложка новому текущему слайду — после доезда карусели:
  // её загрузка и декод (до 1000×1000) попадали прямо в анимацию, и
  // перелистывание подлагивало — на тех треках, чья обложка ещё не в кэше.
  // До тех пор слайд показывает ту же миниатюру, что была у него соседом.
  // Трек, к которому едет карусель, пока он ещё не стал текущим: его название
  // показываем сразу, не дожидаясь переключения (см. switchByCarousel).
  const [pendingTrack, setPendingTrack] = useState(null)
  const shownTrack = pendingTrack ?? currentTrack
  const [fullCoverId, setFullCoverId] = useState(currentTrack?.id)
  useEffect(() => {
    const id = currentTrack?.id
    if (id === fullCoverId) return undefined
    const timer = setTimeout(() => setFullCoverId(id), SETTLE_MS + 60)
    return () => clearTimeout(timer)
  }, [currentTrack?.id, fullCoverId])

  // Соседи на момент последнего рендера — по ним эффект выше узнаёт
  // направление. Идёт после него: тот читает ещё прошлые значения.
  useLayoutEffect(() => {
    lastSlidesRef.current = { id: currentTrack?.id, prevId: prevTrack?.id, nextId: upNext?.id }
  })

  // Закрытие — чистый CSS-drawer (.is-closing уезжает вниз, страница под
  // ним живая), обложка морфится обратно в мини-плеер клоном поверх слайда
  // (FLIP, без View Transitions — на iOS PWA VT-снапшоты затемняли экран).
  const startClose = () => {
    if (isClosing) return
    setIsClosing(true)
    beginCloseMorph()
    setTimeout(closeFullScreen, 350)
  }

  useEffect(() => subscribeCoverMorph((count) => setCoverHidden(count > 0)), [])

  // Плеер непрозрачен и закрывает экран целиком: WebGL-фон главной под ним
  // не виден, но рисовал 30 кадров/с всё время, пока плеер открыт.
  useEffect(() => holdHeavyAnimations(), [])

  // Пока фуллскрин открыт, страница под ним не прокручивается вовсе —
  // ни тачем, ни колесом, ни клавиатурой. Классический симптом «тяну
  // плеер вниз, а позади ползёт главная» — это скролл документа за
  // fixed-оверлеем.
  useEffect(() => {
    const root = document.documentElement
    const body = document.body
    const prevHtml = root.style.overflow
    const prevBody = body.style.overflow
    root.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    return () => {
      root.style.overflow = prevHtml
      body.style.overflow = prevBody
    }
  }, [])

  // Тач по плееру не должен скроллить ничего, кроме текстов песни
  // (они прокручиваются намеренно, см. touch-action: pan-y у
  // .fullscreen-lyrics-mobile). preventDefault обязан идти через
  // НЕпассивный листener — синтетические onTouchMove React пассивны,
  // и preventDefault в них не работает.
  useEffect(() => {
    const SCROLLABLE = '.fullscreen-lyrics-mobile, .fullscreen-lyrics-desktop, .lyrics-panel'
    let inScrollable = false
    const onStart = (e) => {
      inScrollable = Boolean(e.target.closest?.(SCROLLABLE))
    }
    const onMove = (e) => {
      if (!inScrollable && e.target.closest?.('.fullscreen-player')) e.preventDefault()
    }
    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: false })
    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
    }
  }, [])

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return
    // Новое касание посреди доезда к соседу — переключаем сразу, жест дальше
    // идёт уже от нового трека.
    flushCarouselSwitch()
    // Кнопки и ползунок обрабатывают касания независимо от свайпа плеера.
    if (e.target.closest?.('[role="slider"], button, a')) {
      gestureRef.current = null
      return
    }
    const t = e.touches[0]
    const now = performance.now()
    gestureRef.current = {
      x: t.clientX,
      y: t.clientY,
      axis: null,
      t0: now,
      samples: [{ t: now, x: t.clientX }],
    }
  }

  const handleTouchMove = (e) => {
    const g = gestureRef.current
    if (!g) return
    const t = e.touches[0]
    const dx = t.clientX - g.x
    const dy = t.clientY - g.y
    if (!g.axis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    }
    if (g.axis === 'y' && playerRef.current) {
      const st = playerRef.current.style
      st.transition = 'none'
      st.transform = dy > 0 ? `translateY(${dy}px)` : ''
    }
    // Горизонтальный свайп тащит карусель за пальцем; если соседа в эту
    // сторону нет — с сопротивлением.
    if (g.axis === 'x' && stripRef.current) {
      const now = performance.now()
      g.samples.push({ t: now, x: t.clientX })
      while (g.samples.length > 2 && now - g.samples[0].t > VELOCITY_WINDOW_MS) g.samples.shift()
      const hasNeighbor = dx < 0 ? upNext : prevTrack
      const x = hasNeighbor ? dx : dx * 0.3
      stripRef.current.style.transition = 'none'
      stripRef.current.style.transform = `translateX(${x}px)`
      g.dx = x
    }
  }

  const handleTouchEnd = (e) => {
    const g = gestureRef.current
    if (!g) return
    const t = e.changedTouches[0]
    const dx = t.clientX - g.x
    const dy = t.clientY - g.y
    const elapsed = performance.now() - g.t0
    gestureRef.current = null
    if (g.axis === 'x') {
      const strip = stripRef.current
      const first = g.samples[0]
      const now = performance.now()
      const velocity = now > first.t ? (t.clientX - first.x) / (now - first.t) : 0
      // Флик — быстрое движение в ту же сторону, куда тянули.
      const fast = Math.abs(dx) > 30 && Math.abs(velocity) > 0.5 && Math.sign(velocity) === Math.sign(dx)
      const hasNeighbor = dx < 0 ? upNext : prevTrack
      if (!hasNeighbor || (Math.abs(dx) < 60 && !fast)) {
        if (strip) settleStrip(strip, g.dx || 0, { velocity: hasNeighbor ? velocity : velocity * 0.3 })
        return
      }
      haptic(HAPTIC.selection)
      switchByCarousel(dx < 0 ? 1 : -1, g.dx || 0, velocity, 'fullscreen_swipe')
    } else if (g.axis === 'y' && (dy >= 120 || (dy > 30 && dy / elapsed > 0.11))) {
      haptic(HAPTIC.light)
      // Морф обложки меряет её на текущей, оттянутой позиции — поэтому сначала
      // startClose, потом снимаем инлайновый сдвиг. Класс .is-closing приходит
      // в том же кадре, и переход едет вниз от точки, где отпустил палец.
      startClose()
      releaseDrag()
    } else if (g.axis === 'y') {
      releaseDrag()
    }
  }

  // Инлайн-стили жеста снимаются — CSS-переход плеера возвращает его на место
  // (или увозит вниз под .is-closing).
  const releaseDrag = () => {
    const st = playerRef.current?.style
    if (!st) return
    st.transition = ''
    st.transform = ''
  }

  const handleTouchCancel = () => {
    const g = gestureRef.current
    gestureRef.current = null
    if (g?.axis === 'y') releaseDrag()
    if (g?.axis === 'x' && stripRef.current) settleStrip(stripRef.current, g.dx || 0)
  }

  const isExternalTrack = ['jamendo', 'soulseek', 'ytmusic', 'soundcloud'].includes(currentTrack?.source)
  const dbTrackId =
    getTrackDbId(currentTrack)
  const canInteract = dbTrackId !== null || Boolean(currentTrack?.source)

  // Переключение идёт через Player (services/playerTransport): только он умеет
  // подменить элемент на прогретый буфер следующего трека, а заодно дотягивает
  // хвост постраничной очереди (queuePager). Прямой nextTrack() — лишь фолбэк.
  const skipNow = (via) => skipForward(nextTrack, via)

  // Свайп, кнопки и дизлайк переключают через доезд карусели к соседу (см.
  // CAROUSEL_SWITCH_DELAY_MS в utils/settleStrip): трек меняется, когда сосед
  // уже стоит на месте. Название нового трека — сразу (pendingTrack). Без
  // видимых соседей (десктоп, текст песни) или без соседа в очереди —
  // переключение сразу, как раньше.
  const carouselSwitchRef = useRef(null)
  const flushCarouselSwitch = () => {
    const pending = carouselSwitchRef.current
    if (!pending) return
    clearTimeout(pending.timer)
    pending.run()
  }
  // Плеер закрыли посреди доезда — переключение всё равно состоится.
  useEffect(() => () => flushCarouselSwitch(), [])

  const switchByCarousel = (dir, from = 0, velocity, via = 'fullscreen_button') => {
    const strip = stripRef.current
    const target = dir > 0 ? upNext : prevTrack
    const doSwitch = () => (dir > 0 ? skipNow(via) : previousTrack())
    // Повторное нажатие посреди доезда: прошлое переключение — сразу, это —
    // тоже сразу, без доезда (соседи в этом рендере уже устарели).
    const busy = Boolean(carouselSwitchRef.current)
    flushCarouselSwitch()
    const sideVisible = strip?.querySelector('.fullscreen-art-side')?.offsetWidth > 0
    if (busy || !strip || !target || !sideVisible) {
      // Как раньше: трек меняется сразу, эффект смены трека довозит обложку
      // от точки отпускания.
      const fromId = usePlayerStore.getState().currentTrack?.id
      swipeDxRef.current = from
      swipeVRef.current = velocity ?? 0
      doSwitch()
      if (usePlayerStore.getState().currentTrack?.id === fromId) {
        swipeDxRef.current = 0
        swipeVRef.current = 0
        if (strip && from) settleStrip(strip, from, { velocity })
      }
      return
    }
    const to = -dir * (strip.offsetWidth + ART_GAP)
    setPendingTrack(target)
    const duration = settleStrip(strip, from, { velocity, to })
    const run = () => {
      carouselSwitchRef.current = null
      const fromId = usePlayerStore.getState().currentTrack?.id
      // Полоса уже стоит на соседе: эффект смены трека поставит её в ноль
      // без анимации — на экране ничего не сдвинется.
      swipeDxRef.current = to
      swipeVRef.current = 0
      doSwitch()
      setPendingTrack(null)
      // Переход могли отложить (следующий трек ещё грузится) — тогда
      // обложка возвращается на место.
      if (usePlayerStore.getState().currentTrack?.id === fromId) {
        swipeDxRef.current = 0
        settleStrip(strip, to)
      }
    }
    carouselSwitchRef.current = { run, timer: setTimeout(run, duration + CAROUSEL_SWITCH_DELAY_MS) }
  }

  const handleSkipForward = (via) => switchByCarousel(1, 0, undefined, via)
  const handleSkipBack = () => switchByCarousel(-1)

  useEffect(() => {
    const checkLikedStatus = async () => {
      if (!dbTrackId) return
      try {
        await fetchLikedTracks()
        await fetchDislikedTracks()
      } catch (error) {
        console.error('Error checking liked status:', error)
      }
    }

    checkLikedStatus()
  }, [dbTrackId, fetchLikedTracks, fetchDislikedTracks])

  if (!currentTrack) return null

  const handleLike = async () => {
    if (!usePlayerStore.getState().requireAccount()) return
    if (!canInteract || loadingLike) return

    if (!isLiked) setBurst((n) => n + 1)
    setLoadingLike(true)
    haptic(HAPTIC.success)
    postRecommendationEvent(currentTrack, isLiked ? 'unlike' : 'like')
    invalidateFlowPreload()
    try {
      // Внешний трек материализуется внутри — сердечко зальётся сразу
      // через pendingLikeKeys, не дожидаясь сети.
      await toggleLikeForTrack(currentTrack)
    } catch (error) {
      console.error('Error toggling like:', error)
    } finally {
      setLoadingLike(false)
    }
  }

  // Дизлайк: помечаем и уходим на следующий трек (как в Player.jsx). Повторное
  // нажатие только снимает метку — пользователь мог передумать.
  const handleDislike = async () => {
    if (!usePlayerStore.getState().requireAccount()) return
    if (!canInteract || loadingDislike) return

    setLoadingDislike(true)
    // «Был ли дизлайк» решаем ДО сети: у трека без db_id метки быть не могло.
    // Дизлайкаемый трек фиксируем до переключения — nextTrack() меняет
    // currentTrack, а материализовать нужно именно СТАРЫЙ.
    const wasDislikedBefore = dbTrackId
      ? usePlayerStore.getState().dislikedTrackIds.includes(dbTrackId)
      : false
    const dislikedTrack = currentTrack
    postRecommendationEvent(currentTrack, isDisliked ? 'undislike' : 'dislike')
    invalidateFlowPreload()
    // Уход на следующий трек — сразу, не дожидаясь материализации и сети:
    // кнопка обязана отзываться мгновенно, сеть догонит в фоне.
    if (!wasDislikedBefore) {
      usePlayerStore.getState().markTrackDisliked(dislikedTrack)
      handleSkipForward('dislike')
    }
    try {
      const id = dbTrackId ?? (await materializeTrack(dislikedTrack))
      if (!id) return
      await toggleTrackDislike(id, dislikedTrack)
    } catch (error) {
      console.error('Error toggling dislike:', error)
    } finally {
      setLoadingDislike(false)
    }
  }

  // Сердечко залито, если трек в likedTrackIds, ЛИБО его лайк сейчас летит
  // (внешний трек до материализации: pendingLikeKeys).
  const isLiked =
    (dbTrackId ? likedTrackIds.includes(dbTrackId) : false) ||
    pendingLikeKeys.includes(trackLikeKey(currentTrack))
  const isDisliked = dbTrackId ? dislikedTrackIds.includes(dbTrackId) : false

  // Двойной тап по обложке — лайк, как в Instagram: только ставит, не
  // снимает. По уже лайкнутому треку сердце просто вспыхивает ещё раз.
  const handleArtTap = () => {
    const now = performance.now()
    if (now - lastTapRef.current > DOUBLE_TAP_MS) {
      lastTapRef.current = now
      return
    }
    lastTapRef.current = 0
    if (!canInteract) return
    if (isLiked) {
      haptic(HAPTIC.light)
      setBurst((n) => n + 1)
    } else {
      handleLike()
    }
  }

  // «В плейлист» — общее окно (AddToPlaylistDialog), как в мини-плеере. Трек
  // фиксируем на момент нажатия: если за время выбора заиграет следующий,
  // добавиться должен тот, что был на экране.
  const handleAddToPlaylist = () => {
    if (!usePlayerStore.getState().requireAccount()) return
    if (!canInteract) return
    haptic(HAPTIC.selection)
    const track = currentTrack
    openAddToPlaylist(track, {
      resolveId: async () => {
        if (dbTrackId !== null && usePlayerStore.getState().currentTrack?.id === track.id) {
          return dbTrackId
        }
        return usePlayerStore.getState().currentTrack?.id === track.id
          ? materializeCurrentTrack()
          : materializeTrack(track)
      },
    })
  }

  // Ссылка на страницу трека (/track/:id). Системный «Поделиться», где он
  // есть (телефоны), иначе — ссылка в буфер.
  //
  // У внешнего трека id в БД ещё нет — материализуем. Это сеть, а Safari
  // пускает share()/clipboard только сразу после тапа: после ожидания он
  // откажет (NotAllowedError). Тогда просим нажать ещё раз — db_id уже
  // вшит в currentTrack, и второй тап пройдёт без сети.
  const handleShare = async () => {
    if (!usePlayerStore.getState().requireAccount()) return
    const track = currentTrack
    let id = dbTrackId
    const waited = !id
    if (!id) {
      try {
        id = await materializeCurrentTrack()
      } catch (error) {
        console.error('Error materializing track for share:', error)
      }
    }
    if (!id) {
      toast.error('Не удалось получить ссылку')
      return
    }
    const url = `${window.location.origin}/track/${id}`
    const text = [track.artist, track.title].filter(Boolean).join(' — ')
    const retry = () => toast.info('Ссылка готова — нажмите «Поделиться» ещё раз')
    if (navigator.share) {
      try {
        await navigator.share({ title: track.title, text, url })
      } catch (error) {
        // AbortError — пользователь закрыл шторку, это не ошибка.
        if (error?.name === 'NotAllowedError') retry()
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Ссылка скопирована')
    } catch {
      if (waited) retry()
      else toast.error('Не удалось скопировать')
    }
  }

  // Соседние обложки карусели. Ключ — id трека: при переключении <img>
  // переезжает между слотами, а не перезагружается.
  const slides = [
    prevTrack && { track: prevTrack, slot: -1 },
    { track: currentTrack, slot: 0 },
    upNext && { track: upNext, slot: 1 },
  ]
    .filter(Boolean)
    .map((slide, i, all) => ({
      ...slide,
      // Один трек может стоять в очереди дважды — тогда ключ со слотом.
      key: all.some((other, j) => j !== i && other.track.id === slide.track.id)
        ? `${slide.track.id}:${slide.slot}`
        : String(slide.track.id),
    }))

  // Кнопка «текст во весь экран». При подписи с логотипом (has-cover-info)
  // стоит над логотипом справа от названия; в развёрнутом тексте (подписи
  // нет) и без логотипа — в правом нижнем углу текста песни.
  const expandButton = (
    <button
      type="button"
      className="fullscreen-icon fullscreen-lyrics-expand"
      onClick={() => setLyricsExpanded(!lyricsExpanded)}
      aria-pressed={expanded}
      aria-label={expanded ? 'Свернуть текст' : 'Текст во весь экран'}
    >
      {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
    </button>
  )

  return (
    <div
      className={`fullscreen-player${isClosing ? ' is-closing' : ''}${lyricsMode ? ' has-lyrics' : ''}${hasHero ? ' has-hero' : ''}${heroUrl ? ' has-cover-info' : ''}${expanded ? ' lyrics-expanded' : ''}`}
      data-icon-motion="bolt"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      ref={playerRef}
      style={{ '--art-gap': `${ART_GAP}px` }}
    >
      <TintBackdrop palette={palette}>
        {blurCover && <HeroBackdrop cover={blurCover} className="fullscreen-blur" />}
        {hero && <HeroBackdrop cover={hero} />}
      </TintBackdrop>
      <div className="fullscreen-header">
        <button className="fullscreen-icon" onClick={startClose} aria-label="Закрыть">
          <ChevronDown size={22} />
        </button>
        <img className="fullscreen-logo" src={brandWordmark} alt="bolt" />
        <button type="button" className="fullscreen-icon" onClick={handleShare} aria-label="Поделиться">
          <Share size={20} />
        </button>
      </div>

      <div className="fullscreen-body">
        <div className="fullscreen-content">
          <div
            className={`fullscreen-art${lyricsMode ? ' compact' : ''}${artReturn ? ' was-compact' : ''}${showFullscreenCdPlayer ? ' is-cd-deck' : ''}`}
            onClick={showFullscreenCdPlayer ? undefined : handleArtTap}
          >
            {showFullscreenCdPlayer ? (
              <div className="fullscreen-art-deck">
                <Suspense fallback={null}>
                  <DesktopCdPlayer
                    presentation="default"
                    onPlay={() => togglePlayPause('fullscreen_player')}
                    showAmbient={false}
                  />
                </Suspense>
              </div>
            ) : (<div className="fullscreen-art-strip" ref={stripRef}>
              {slides.map(({ track, slot, key }) => {
                const thumb = resolveCoverUrl(track.cover_url, 'thumb')
                return (
                  <img
                    key={key}
                    className={slot ? 'fullscreen-art-side' : 'is-current'}
                    style={{
                      '--slot': slot,
                      visibility: coverHidden && !slot ? 'hidden' : undefined,
                      // Подложка — маленькая обложка из мини-плеера и списков,
                      // она уже в кэше. Полноразмерная идёт через прокси бэкенда
                      // и бывает в сотни КБ: пока она качается, вместо серого
                      // квадрата видна та же обложка, только мягче.
                      backgroundImage: thumb ? `url("${thumb}")` : undefined,
                    }}
                    // Соседям хватает маленькой: они едва видны по краям, а
                    // полноразмерные качались бы при каждой смене трека вместе
                    // со стартом звука. Полную обложка получает, став текущей,
                    // и только после доезда карусели (fullCoverId) — до её
                    // загрузки браузер показывает прежнюю картинку.
                    src={
                      slot
                        ? thumb || defaultCover
                        : track.id === fullCoverId
                          ? coverUrl
                          : thumb || coverUrl
                    }
                    alt={slot ? '' : currentTrack.title}
                    aria-hidden={slot ? 'true' : undefined}
                    // Без проявления (services/imageFade): под картинкой уже
                    // лежит подложка-миниатюра, и фейд из нуля гасил бы её
                    // вместе с картинкой — обложка моргала при открытии.
                    data-no-fade=""
                    // Декодирование hi-res вне главного потока: синхронное
                    // при отрисовке замораживало кадр на смене трека.
                    decoding="async"
                    draggable={false}
                    onError={handleCoverError}
                    onLoad={(event) => rememberCoverImage(event.currentTarget)}
                  />
                )
              })}
            </div>)}
            {burst > 0 && <LikeBurst key={burst} onDone={() => setBurst(0)} />}
          </div>

          <div className="fullscreen-info">
            <div>
              <div className="fullscreen-track-name" title={shownTrack.title}>{shownTrack.title}</div>
              <ArtistLink
                artist={shownTrack.artist}
                className="fullscreen-artist"
                onNavigate={closeFullScreen}
              />
            </div>
            {heroUrl && (
              <div className="fullscreen-info-side">
                {lyricsMode && hasLyrics && !expanded && expandButton}
                <img className="fullscreen-info-logo" src={brandWordmark} alt="" aria-hidden="true" />
              </div>
            )}
          </div>

          {/* Desktop: lyrics appear to the right of art+info */}
          {lyricsMode && (
            <div className="fullscreen-lyrics-desktop">
              <LyricsPanel />
            </div>
          )}
        </div>

        {/* Mobile: lyrics appear below info, above progress */}
        {lyricsMode && (
          <div className="fullscreen-lyrics-mobile">
            <LyricsPanel isolateTouches />
          </div>
        )}
        {lyricsMode && hasLyrics && (!heroUrl || expanded) && expandButton}
      </div>

      {expanded && (
        <div className="fullscreen-lyrics-bar">
          <img
            className="fullscreen-lyrics-bar-cover"
            src={resolveCoverUrl(shownTrack.cover_url, 'thumb') || defaultCover}
            alt={shownTrack.title}
          />
          <div className="fullscreen-lyrics-bar-info">
            <div className="fullscreen-lyrics-bar-title">{shownTrack.title}</div>
            <div className="fullscreen-lyrics-bar-artist">{shownTrack.artist}</div>
          </div>
          <button
            className="fullscreen-play fullscreen-lyrics-bar-play"
            onClick={() => togglePlayPause('lyrics_player')}
            aria-label={isPlaying ? 'Пауза' : 'Играть'}
          >
            {isPlaying ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
          </button>
        </div>
      )}

      <FullScreenProgress />

      <div className="fullscreen-controls">
        <button
          type="button"
          className={`fullscreen-icon fullscreen-dislike ${isDisliked ? 'active' : ''}`}
          onClick={handleDislike}
          disabled={!canInteract || loadingDislike}
          aria-pressed={isDisliked}
          aria-label={isDisliked ? 'Убрать отметку «не нравится»' : 'Не нравится'}
        >
          <ThumbsDown size={24} fill={isDisliked ? 'currentColor' : 'none'} />
        </button>


        {/* Основные действия воспроизведения. */}
        <div className="fullscreen-transport">
          <button className="fullscreen-icon" onClick={handleSkipBack} aria-label="Назад">
            <SkipBack size={26} fill="currentColor" />
          </button>
          <button className="fullscreen-play" onClick={() => togglePlayPause('fullscreen_player')} aria-label={isPlaying ? 'Пауза' : 'Играть'}>
            {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" />}
          </button>
          <button className="fullscreen-icon" onClick={() => handleSkipForward()} aria-label="Вперёд" title="Вперёд">
            <SkipForward size={26} fill="currentColor" />
          </button>
        </div>


        <button
          type="button"
          className={`fullscreen-icon fullscreen-like ${isLiked ? 'active' : ''}`}
          onClick={handleLike}
          disabled={!canInteract || loadingLike}
          aria-pressed={isLiked}
          aria-label={isLiked ? 'Убрать из понравившихся' : 'Добавить в понравившиеся'}
        >
          <LikeHeart size={24} liked={!!isLiked} />
        </button>
      </div>

      <div className="fullscreen-tools">
        <button
          type="button"
          className={`fullscreen-tool ${isShuffle ? 'active' : ''}`}
          onClick={toggleShuffle}
          aria-pressed={isShuffle}
          aria-label={isShuffle ? 'Выключить случайный порядок' : 'Случайный порядок'}
        >
          <Shuffle size={22} />
        </button>

        <button
          type="button"
          className={`fullscreen-tool${lyricsMode ? ' active' : ''}`}
          onClick={toggleLyrics}
          disabled={!hasLyrics && !lyricsLoading && !lyricsError}
          aria-pressed={lyricsMode}
          aria-label={lyricsMode ? 'Скрыть текст' : 'Показать текст'}
          title={lyricsError ? 'Повторить загрузку текста' : hasLyrics || lyricsLoading ? undefined : 'Текст не найден'}
        >
          <AlignLeft size={22} />
        </button>
        {!isMobile && (
          <button
            type="button"
            className={`fullscreen-tool${fullscreenCdPlayer ? ' active' : ''}`}
            onClick={toggleFullscreenCdPlayer}
            aria-pressed={fullscreenCdPlayer}
            aria-label={fullscreenCdPlayer ? 'Показать обложку' : 'Показать 3D-проигрыватель'}
            title={fullscreenCdPlayer ? 'Показать обложку' : '3D-проигрыватель'}
          >
            <Disc3 size={22} />
          </button>
        )}
        {/* «В плейлист» — по центру панели: самое частое действие из неё. */}
        <button
          type="button"
          className="fullscreen-tool"
          onClick={handleAddToPlaylist}
          disabled={!canInteract}
          aria-label="Добавить в плейлист"
          title="Добавить в плейлист"
        >
          <ListPlus size={22} />
        </button>
        <button
          type="button"
          className={`fullscreen-tool${flowSeedTrack ? ' active' : ''}`}
          onClick={() => startTrackFlow(currentTrack, 'fullscreen_player')}
          disabled={!canInteract}
          aria-label="Поток по треку"
          title="Поток по треку"
        >
          <Flow size={22} />
        </button>
        <OfflineDownloadButton track={currentTrack} className="fullscreen-tool" />
        {isExternalTrack && currentTrack.download_allowed && currentTrack.download_url && (
          <a
            className="fullscreen-tool"
            href={currentTrack.download_url}
            target="_blank"
            rel="noreferrer"
            aria-label="Скачать файл"
            onClick={(event) => {
              if (isOffline()) {
                event.preventDefault()
                toast.info('Для скачивания файла нужен интернет')
              }
            }}
          >
            <Download size={22} />
          </a>
        )}

        <button
          type="button"
          className={`fullscreen-tool ${isRepeatOne ? 'active' : ''}`}
          onClick={toggleRepeatOne}
          aria-pressed={isRepeatOne}
          aria-label={isRepeatOne ? 'Выключить повтор трека' : 'Повторять трек'}
        >
          <Repeat1 size={22} />
        </button>
      </div>

    </div>
  )
}

export default FullScreenPlayer



