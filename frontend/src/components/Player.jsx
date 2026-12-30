import { playedSeconds } from '../utils/listened'
import { getTrackDbId } from '../utils/identifiers'
import { onlineTrackUrl, retryTrackUrl } from '../services/trackSource'
import { offlineAudioUrl, useOfflineTracks, offlineTrackKey, downloadTrack, removeOfflineTrack, cancelDownload } from '../services/offlineTracks'
import { isOffline } from '../services/connectivity'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  invalidateFlowPreload,
  noteTrackAudible,
  recordPlayedSeconds,
  postRecommendationEvent,
  recordRecommendationImpression,
  trackLikeKey,
  usePlayerStore,
} from '../store/playerStore'
import { Flow, Volume2, ThumbsDown, ShieldCheck, MoreHorizontal, Check, X } from '@/components/icons'
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat1, ListPlus, Download, AlignLeft } from './icons/PlayerIcons'
import LikeHeart from './LikeHeart'
import DownloadProgress from './DownloadProgress'
import api from '../services/api'
import defaultCover from '../assets/default-cover.webp'
import { resolveCoverUrl, handleCoverError, isCoverReady, preloadCover } from '../utils/media'
import { analyzeHeroCover, guessHeroCover } from '../utils/heroCover'
import { beginOpenMorph, cancelCoverMorph } from '../utils/coverMorph'
import { useTrackCarousel } from '../hooks/useTrackCarousel'
import { usePlaybackProgress } from '../hooks/usePlaybackProgress'
import { usePowerSave } from '../hooks/usePowerSave'
import { useCompactLayout } from '../hooks/useMediaQuery'
import { noteSpan } from '../utils/frameMeter'
import { openAddToPlaylist } from '../store/addToPlaylistStore'
import { openCensorDialog } from '../store/censorDialogStore'
import { useAuthStore } from '../store/authStore'
import { useUiSettingsStore } from '../store/uiSettingsStore'
import { haptic, HAPTIC } from '../utils/haptics'
import ArtistLink from './ArtistLink'
import { splitArtists } from '../utils/artists'
import BoltLoader from './BoltLoader'
import { toast } from '../store/toastStore'
import './Player.css'
import './TrackDropdown.css'
import { useLyrics } from '../hooks/useLyrics'
import { warmThemeColor } from '../hooks/useThemeColor'
import { useCoverColors } from '../hooks/useCoverColors'
import { diag, diagPing, diagStreamRequests, snapshotAudio, playWithDiag } from '../utils/playerDiag'
import { isLowQuality, noteStarvation, noteStartup, sameStream, subscribeQuality, withQuality } from '../utils/streamQuality'
import * as engine from '../services/audioEngine'
import { createPlaybackRecovery } from '../services/playbackRecovery'
import { notePosition, restorePlayer, takeRestorePosition } from '../services/playerPersist'
import { registerSkipForward } from '../services/playerTransport'
import { isAndroidApp, sendTrackFeedback, subscribeAndroidPlayback } from '../services/androidApp'
import { maybeAutoDownload } from '../services/autoDownload'

// Сколько ждать фонового прогрева hi-res обложки (см. эффект прогрева).
const COVER_WARM_TIMEOUT_MS = 10000
// Зазор между капсулами в карусели мини-плеера, px. Тот же шаг задаёт CSS через
// --strip-gap (ставится инлайном), чтобы JS и вёрстка не разъехались.
const MINI_STRIP_GAP = 24
// На сколько откладывать пере-объявление Now Playing после смены трека, пока
// приложение на экране: дольше доезда карусели (settleStrip, 340 мс).
const REASSERT_DEFER_MS = 450

// Внешний трек (YouTube Music/SoundCloud) резолвится на бэке лениво и иногда
// спотыкается о временный сбой (таймаут/сеть/429 у источника) — бэк в этом
// случае отдаёт 503, а не 404 (см. ytdlp.py: TransientResolveError). Вместо
// немедленного скипа даём треку 2 тихих повторных попытки с нарастающей
// паузой; скипаем сразу только если бэк явно сказал «трек недоступен» (404)
// или ретраи исчерпаны.
const MAX_TRACK_RETRIES = 2
const RETRY_DELAY_MS = 900
// Проверочный range-запрос при ошибке не должен зависать дольше этого —
// иначе зависший probe держит трек в состоянии "буферизуется" бесконечно.
const PROBE_TIMEOUT_MS = 6000
// Стартовый вотчдог для внешних треков без метаданных. Холодный старт там —
// это резолв у источника плюс, у HLS-only треков SoundCloud, ещё и сборка
// файла ffmpeg'ом на бэке (единицы-десятки секунд): байты в <audio> не идут,
// событий progress нет, и прежние 8 с рвали ЕЩЁ ЛЕТЯЩИЙ запрос через load().
// Трек стартовал заново, снова не успевал — и так до «не удалось
// воспроизвести». Ждём дольше; мёртвый URL всё равно ловится событием error.
const EXTERNAL_START_STALL_MS = 25000

function cancelAudioRetry(ref) {
  const retry = ref.current
  if (!retry) return
  ref.current = null
  clearTimeout(retry.timer)
  retry.controller?.abort()
}

// За сколько секунд до конца трека начинать прогрев следующего во второй
// <audio>, если текущий ещё не докачан целиком. Запас должен покрывать
// холодный резолв на бэке (yt-dlp — единицы секунд) плюс загрузку первых
// килобайт через узкий канал.
const PRELOAD_LEAD_SEC = 45
// Запас буфера у играющего трека, при котором можно начинать качать следующий,
// не отбирая у него полосу. На длинном треке и узком канале полная докачка
// наступает поздно, а фоновый переход требует
// готового буфера (см. playAdjacentNow): опоздавший прогрев означает не «чуть
// медленнее», а «переход не состоялся». Полминуты запаса — компромисс: текущий
// трек уже вне опасности, а у следующего есть время догрузиться. Высокое
// качество по умолчанию не доказывает, что канал быстрый: с порогом 8 с два
// потока занимали общее HTTP/2-соединение ещё во время загрузки обложек и API.
const PRELOAD_MIN_BUFFER_SEC = 30
// Через сколько после подмены проверить, что элемент реально поехал. Должно
// пережить паузу между play() и первыми кадрами (на устройстве — до ~0.8 с даже
// на полностью загруженном буфере), но не тянуться так долго, чтобы виджет
// успел наврать.
const SWAP_VERIFY_MS = 2500
// Пауза, после которой ▶ на системном виджете перезагружает элемент, а не
// просто зовёт play(). За долгую паузу iOS освобождает декодер и соединение, но
// readyState элемента может остаться прежним — needsFreshLoad этого не видит, и
// play() «проходит» без звука (см. reloadAtPosition).
const LONG_PAUSE_RELOAD_MS = 60 * 1000
// Отложенный переход (трек кончился в фоне, следующий не готов): сколько
// треков подряд можно пропустить как незагружаемые и сколько держать мост
// тишины. Дальше — честная пауза на виджете вместо бесконечной тишины.
const DEFERRED_MAX_OFFSET = 3
const DEFERRED_BRIDGE_MAX_MS = 60 * 1000
// Сколько держать мягкую паузу (см. handlers.pause) с мостом тишины. Дальше —
// настоящая пауза: ▶ после неё в фоне уже не сработает, зато тишина не играет
// часами.
const SOFT_PAUSE_MAX_MS = 15 * 60 * 1000
// Паузы между повторами догрузки хвоста очереди после сетевой ошибки.
const QUEUE_EXTEND_RETRY_MS = [3000, 10000, 30000]
// Потолок handoff берём из движка (engine.SWAP_RELEASE_MAX_MS): принудительное
// завершение просроченной подмены (engine.reconcile) сверяется с тем же
// дедлайном, и разъезд двух констант означал бы, что таймер отпускает элемент
// раньше, чем reconcile считает подмену зависшей.
// Прослушивание засчитывается в play_count (сигнал вкуса) ТОЛЬКО после
// реального прослушивания, а не на старте. Иначе в автоплей-«волне» каждый
// поданный трек получал +play независимо от вовлечённости — и скипнутые/
// фоновые треки накапливали play_count, попадали в профиль вкуса и волна
// подавала их ещё чаще (петля обратной связи). Порог симметричен скипу
// (<25% → skip): засчитываем на ≥50% ИЛИ ≥60с (для длинных треков), 25–50%
// остаётся нейтральной зоной — ни плюс, ни минус.
const PLAY_RECORD_RATIO = 0.5
const PLAY_RECORD_MIN_SEC = 60

// Пауза после первого звука перед загрузкой hi-res обложки: звуку сперва
// нужен буфер вперёд, иначе картинка отберёт полосу и вызовет перебуферизацию.
// В скрытой вкладке не ждём: таймеры там замораживаются, а виджет на экране
// блокировки — единственное место, где обложку сейчас видно.
const HEAVY_COVER_DELAY_MS = 3000

// Зеркало EXTERNAL_STREAM_PREFIX из backend/app/routers/tracks.py: сюда
// stream_track сам редиректит (307) материализованные внешние треки.
// Строя этот URL сразу на фронте, экономим полный round-trip редиректа
// (через tuna-туннель — десятки-сотни мс) плюс SQL-запрос на бэке
// при КАЖДОМ старте внешнего трека.
// ytmusic тоже срезаем напрямую: /ytdlp/stream сам (а) отдаёт архивную копию
// из MinIO, если она есть (см. stream_cached_audio → archived_music_path),
// (б) ставит ленивую архивацию при первом прослушивании. Крюк через
// /tracks/{id}/stream давал ровно те же байты, но ценой лишнего 307 на
// каждом старте — полный round-trip через туннель.
// soulseek в MinIO не архивируется (P2P), но его прокси-эндпоинт прямой.

// Собирает "сырой" src для <audio> из объекта трека — используется и для
// текущего трека, и для ленивой подгрузки следующего.
// Ссылки на СВОЙ стрим проходят через withQuality: на медленном канале он
// дописывает ?quality=low (см. utils/streamQuality). Точка сборки на весь плеер
// одна, поэтому текущий трек и прогрев следующего всегда получают одно и то же
// качество — иначе прогрев качал бы не то, что заиграет.
function resolveRawUrl(track) {
  if (!track) return undefined
  const saved = offlineAudioUrl(track)
  if (isOffline()) return saved
  return saved || withQuality(onlineTrackUrl(track))
}

// Источники, чей поток резолвится на бэке лениво (в отличие от локальных
// файлов). Один список на весь модуль — раньше он был размножен по вызовам.
const EXTERNAL_SOURCES = ['jamendo', 'soulseek', 'ytmusic', 'soundcloud']

// URL соседнего трека очереди. Общая точка для прогрева (engine.preload),
// подмены элементов (playAdjacentNow) и гейта скипа: все трое должны говорить
// про ОДИН и тот же URL, иначе «заряжено» и «сейчас включим» разъезжаются.
function nextTrackUrl(offset = 1) {
  const next = usePlayerStore.getState().getNextTrack(offset)
  if (!next) return null
  return resolveRawUrl(next, EXTERNAL_SOURCES.includes(next.source)) || null
}

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

// Длительность из БД (mutagen для локальных файлов, метаданные провайдера
// для внешних) точнее оценки браузера audio.duration: для стриминговых
// Opus/WebM (yt-dlp) и VBR-MP3 без заголовка Xing Chromium регулярно
// определяет длительность неверно (часто ~2x от реальной) — именно отсюда
// «трек в два раза длиннее». audio.currentTime при этом идёт в реальных
// секундах, поэтому берём длительность из БД как источник истины, а
// audio.duration — лишь как фолбэк, когда в БД длительности нет.
function resolveTrackDuration(audio, track) {
  const dbDuration = Number(track?.duration)
  if (Number.isFinite(dbDuration) && dbDuration > 0) return dbDuration
  const mediaDuration = audio?.duration
  return Number.isFinite(mediaDuration) && mediaDuration > 0 ? mediaDuration : 0
}

// Повторный load() — не бесплатная операция: он ОТМЕНЯЕТ уже летящий запрос
// за аудио, сбрасывает элемент в HAVE_NOTHING, а в WebKit заодно снимает
// разрешение играть, выданное элементу по жесту. Из-за этого на iOS трек
// «переключался» молча: playAdjacentNow() стартовал новый src синхронно в
// контексте media-key (единственный момент, когда фоновый play() разрешён), а
// следом React-эффект видел readyState === 0 — нормальное состояние ТОЛЬКО ЧТО
// начатой загрузки — принимал его за «данных нет» и рвал загрузку вторым
// load() + play(), уже вне жеста. Система при этом считала, что играет.
//
// Свежая загрузка нужна ровно тогда, когда элемент реально простаивает: src
// есть, данных нет (HAVE_NOTHING) и сеть не работает (NETWORK_IDLE — браузер
// отложил загрузку в фоне либо вытеснил буфер после долгой паузы). Сразу
// после смены src / load() networkState равен NO_SOURCE или LOADING, и в этот
// момент мы не вмешиваемся.
function needsFreshLoad(audio) {
  if (!audio?.src) return false
  return audio.readyState === audio.HAVE_NOTHING && audio.networkState === audio.NETWORK_IDLE
}

// load() с возвратом на прежнюю позицию: сам load() сбрасывает currentTime в 0,
// и продолжение после паузы начинало бы трек сначала. Позицию ставим на
// loadedmetadata — раньше перемотка пустого элемента игнорируется. Звать только
// в жестовом контексте (см. needsFreshLoad про load() вне жеста на iOS).
function reloadAtPosition(audio) {
  const position = audio.currentTime
  audio.load()
  if (!(position > 0)) return
  audio.addEventListener(
    'loadedmetadata',
    () => {
      try {
        audio.currentTime = position
      } catch {
        /* элемент в несовместимом состоянии — играем с начала */
      }
    },
    { once: true }
  )
}

// Выход из «мягкой паузы» (см. handlers.pause): вернуть элементу скорость,
// отпустить звуковой вывод (Web Audio либо мост тишины) и, если нужно, поставить на настоящую паузу. Сначала
// pause(), потом скорость — иначе между ними проскочил бы звук. true — мягкая
// пауза была.
function endSoftPause(ref, { pause }) {
  const el = ref.current
  if (!el) return false
  ref.current = null
  if (pause) el.pause()
  el.playbackRate = 1
  engine.releaseOutput()
  engine.releaseSession()
  return true
}

// Заливка капсулы и полоса сверху: сдвиг на (ratio − 1) собственной ширины
// внутри обрезки — правый край приходится ровно на позицию. Сдвиг, а не
// scaleX: у капсулы скругление, и сжатая заливка сплющила бы его.
const progressShift = (ratio) => `translateX(${(ratio - 1) * 100}%)`
// Без GPU (utils/gpu.js) композитинг каждого кадра — тоже процессор.
const NO_GPU = typeof document !== 'undefined' && document.documentElement.classList.contains('no-gpu')

// Прогресс-бар вынесен в отдельный компонент: ТОЛЬКО он подписан на
// currentTime (стор тикает раз в секунду). Остальной Player без этой подписки
// не перерисовывается на каждом тике — обложка, кнопки, лайки и панель
// плейлистов остаются статичными во время воспроизведения.
//
// Саму позицию React не рисует: заливку капсулы, полосу и ползунок двигает
// композитор (hooks/usePlaybackProgress). Прежде их вёл rAF-цикл всё время,
// пока играет музыка, а запись переменной перекрашивала капсулу под
// backdrop-filter ~10 раз в секунду.
function PlayerProgress({ audioRef, seekable }) {
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime)
  // Облегчённый режим: полоса шагает раз в секунду, по тикам стора, без
  // анимации. На слабом железе (и на интеловском маке с Firefox, где кадр
  // окна дорогой) каждый кадр полосы заметно грел процессор. Так же — в
  // энергосбережении устройства (utils/powerSave): анимация полосы держит
  // композитор на кадрах всё время, пока играет.
  const liteMode = useUiSettingsStore((s) => s.liteMode)
  const powerSave = usePowerSave()
  const surfaceRef = useRef(null)
  const fillRef = useRef(null)
  const headRef = useRef(null)
  const isFirefox = typeof navigator !== 'undefined' && /Firefox\//.test(navigator.userAgent)
  const useNative = !seekable || !isFirefox
  usePlaybackProgress(
    seekable
      ? [
          { ref: surfaceRef, frame: progressShift },
          { ref: fillRef, frame: progressShift },
          { ref: headRef, frame: progressShift },
        ]
      : [{ ref: surfaceRef, frame: progressShift }],
    { stepped: liteMode || powerSave, frameRate: useNative ? 0 : 60, native: useNative },
  )

  const handleSeek = (e) => {
    const audio = audioRef.current
    if (!audio) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = x / rect.width
    if (!(duration > 0)) return
    const newTime = percentage * duration
    diag('seek', { from: 'mini-bar', to: Math.round(newTime * 10) / 10 })
    audio.currentTime = newTime
    setCurrentTime(newTime)
  }

  return (
    <>
      <div className="player-progress-surface" aria-hidden="true">
        <div ref={surfaceRef} className="player-progress-surface-fill" />
      </div>
      <div
        className={`player-progress-top${seekable ? '' : ' is-readonly'}`}
        onClick={seekable ? handleSeek : undefined}
      >
        <div className="player-progress-top-track">
          <div className="player-progress-top-clip">
            <div ref={fillRef} className="player-progress-top-fill" />
          </div>
          <div ref={headRef} className="player-progress-top-head">
            <span className="player-progress-time-bubble">{formatTime(currentTime)}</span>
            <span className="player-progress-thumb" />
          </div>
        </div>
        <span className="player-progress-duration">{formatTime(duration)}</span>
      </div>
    </>
  )
}

function lightenPlayerColor(color, white) {
  if (!color) return undefined
  // Немного белого смягчает тёмный оттенок, сохраняя полностью непрозрачный фон.
  const channels = color.slice(1).match(/../g)
  return `#${channels.map((channel) =>
    Math.round(parseInt(channel, 16) * (1 - white) + 255 * white).toString(16).padStart(2, '0'),
  ).join('')}`
}

// Соседний трек в карусели мини-плеера: капсула-двойник, видна только во
// время свайпа. Миниатюра та же, что у текущей обложки, — она уже в кэше.
function MiniGhost({ track, slot }) {
  const coverColors = useCoverColors(track.cover_url)
  return (
    <div
      className="player-ghost"
      style={{ '--slot': slot, '--player-background': lightenPlayerColor(coverColors?.[2], 0.08) || '#0a0a0e' }}
      aria-hidden="true"
    >
      <img
        src={resolveCoverUrl(track.cover_url, 'thumb') || defaultCover}
        alt=""
        className="player-cover"
        decoding="async"
        draggable={false}
        onError={handleCoverError}
      />
      <div className="player-info">
        <div className="player-track-title" title={track.title}>{track.title}</div>
        <div className="player-track-artist">{splitArtists(track.artist).join(', ')}</div>
      </div>
    </div>
  )
}

function PlayerTrackMenu({
  track,
  isDisliked,
  loadingDislike,
  isAdmin,
  isExternalTrack,
  onDislike,
  onAddToPlaylist,
  onStartTrackFlow,
  onOpenCensor,
  onClose,
}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { tracks: offlineTracks, jobs: downloadJobs } = useOfflineTracks()
  const downloadKey = offlineTrackKey(track)
  const isDownloaded = Boolean(downloadKey) && offlineTracks.some((entry) => entry.key === downloadKey)
  const downloading = downloadKey ? downloadJobs[downloadKey] : null
  const canOfflineDownload = isAuthenticated && Boolean(downloadKey)

  const handleOfflineToggle = (event) => {
    event.stopPropagation()
    onClose()
    if (downloading) {
      cancelDownload(downloadKey)
      return
    }
    const action = isDownloaded
      ? removeOfflineTrack(downloadKey)
      : downloadTrack(track, useAuthStore.getState().token)
    action
      .then(() => toast.success(isDownloaded ? 'Скачанный трек удалён' : 'Трек доступен офлайн'))
      .catch((error) => {
        if (error.name !== 'AbortError') toast.error(error.message || 'Не удалось скачать трек')
      })
  }

  const handleKeyDown = (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const items = [...event.currentTarget.querySelectorAll('[role="menuitem"]:not([disabled])')]
    if (!items.length) return
    event.preventDefault()
    const currentIndex = items.indexOf(document.activeElement)
    let nextIndex = 0
    if (event.key === 'ArrowDown') nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0
    else if (event.key === 'ArrowUp') nextIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1
    else if (event.key === 'End') nextIndex = items.length - 1
    items[nextIndex]?.focus()
  }

  const offlineLabel = isDownloaded
    ? 'Удалить скачанный трек'
    : downloading
      ? `Отменить скачивание${downloading.progress == null ? '' : ` (${Math.round(downloading.progress)}%)`}`
      : 'Скачать для офлайн'

  return (
    <div
      className="player-track-menu track-dropdown"
      role="menu"
      aria-label="Действия с треком"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        role="menuitem"
        className="player-track-menu-item opens-playlists"
        onClick={(event) => {
          event.stopPropagation()
          onClose()
          onAddToPlaylist()
        }}
      >
        <ListPlus size={17} />
        <span className="player-track-menu-label">Добавить в плейлист</span>
      </button>
      {onStartTrackFlow && (
        <button
          type="button"
          role="menuitem"
          className="player-track-menu-item"
          onClick={(event) => {
            event.stopPropagation()
            onClose()
            onStartTrackFlow()
          }}
        >
          <Flow size={17} />
          <span className="player-track-menu-label">Поток по треку</span>
        </button>
      )}
      {canOfflineDownload && (
        <button
          type="button"
          role="menuitem"
          className={`player-track-menu-item${isDownloaded ? ' is-downloaded' : ''}${downloading ? ' is-downloading' : ''}`}
          onClick={handleOfflineToggle}
          aria-label={offlineLabel}
        >
          {downloading ? (
            <>
              <X size={17} />
              <span className="player-track-menu-label">Отменить скачивание</span>
              {downloading.progress != null && (
                <span className="player-track-menu-badge">{Math.round(downloading.progress)}%</span>
              )}
              <DownloadProgress
                value={downloading.progress}
                className="player-track-menu-progress"
                label="Скачивание трека"
              />
            </>
          ) : isDownloaded ? (
            <>
              <Check size={17} />
              <span className="player-track-menu-label">Скачано</span>
              <span className="player-track-menu-hint">Удалить</span>
            </>
          ) : (
            <>
              <Download size={17} />
              <span className="player-track-menu-label">Скачать для офлайн</span>
            </>
          )}
        </button>
      )}
      {isExternalTrack && track.download_allowed && track.download_url && (
        <a
          role="menuitem"
          className="player-track-menu-item"
          href={track.download_url}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => {
            event.stopPropagation()
            onClose()
            if (isOffline()) {
              event.preventDefault()
              toast.info('Для скачивания файла нужен интернет')
            }
          }}
        >
          <Download size={17} />
          <span className="player-track-menu-label">Скачать файл</span>
        </a>
      )}
      {isAdmin && track.source === 'ytmusic' && track.external_id && (
        <button
          type="button"
          role="menuitem"
          className="player-track-menu-item"
          onClick={(event) => {
            event.stopPropagation()
            onClose()
            onOpenCensor()
          }}
        >
          <ShieldCheck size={17} />
          <span className="player-track-menu-label">Оригинал без цензуры</span>
        </button>
      )}
      <div className="player-track-menu-divider" role="separator" />
      <button
        type="button"
        role="menuitem"
        className={`player-track-menu-item player-track-menu-item--danger${isDisliked ? ' is-active' : ''}`}
        onClick={(event) => {
          event.stopPropagation()
          onClose()
          onDislike()
        }}
        disabled={loadingDislike}
      >
        <ThumbsDown size={17} fill={isDisliked ? 'currentColor' : 'none'} />
        <span className="player-track-menu-label">{isDisliked ? 'Убрать «не нравится»' : 'Не нравится'}</span>
      </button>
    </div>
  )
}

function PlayerInner() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  // Определяем платформу для iOS-специфичной логики
  const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream

  useEffect(subscribeAndroidPlayback, [])

  // Атомарные селекторы вместо деструктуризации всего store: подписка на
  // весь store означала перерисовку всего Player на КАЖДОМ изменении любого
  // поля — включая currentTime, тикающий 4 раза/сек всё время
  // воспроизведения. currentTime здесь сознательно НЕ выбирается — он нужен
  // только PlayerProgress (см. выше); экшены в zustand стабильны по ссылке.
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const coverColors = useCoverColors(currentTrack?.cover_url)
  // Замер плавности: сколько синхронно идут эффекты плеера на смене трека.
  // Эффекты компонента выполняются в порядке объявления, поэтому метка в
  // первом и итог в последнем (перед ранним return ниже) охватывают все.
  const trackFxRef = useRef({ layout: 0, passive: 0 })
  useLayoutEffect(() => {
    trackFxRef.current.layout = performance.now()
  }, [currentTrack?.id])
  useEffect(() => {
    trackFxRef.current.passive = performance.now()
  }, [currentTrack?.id])
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const volume = usePlayerStore((s) => s.volume)
  const duration = usePlayerStore((s) => s.duration)
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause)
  const nextTrack = usePlayerStore((s) => s.nextTrack)
  const previousTrack = usePlayerStore((s) => s.previousTrack)
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime)
  const setDuration = usePlayerStore((s) => s.setDuration)
  const setVolume = usePlayerStore((s) => s.setVolume)
  const openFullScreen = usePlayerStore((s) => s.openFullScreen)
  // Фуллскрин открыт/закрыт: мини-плеер скрывается, пока открыт фуллскрин.
  const isFullScreen = usePlayerStore((s) => s.isFullScreen)
  // Системная кнопка «Назад» закрывает плеер напрямую через store. Убираем
  // летящую обложку в том же коммите, до кадра с открывшейся страницей.
  useLayoutEffect(() => {
    if (!isFullScreen) cancelCoverMorph()
  }, [isFullScreen])
  const isRepeatOne = usePlayerStore((s) => s.isRepeatOne)
  const isShuffle = usePlayerStore((s) => s.isShuffle)
  const toggleRepeatOne = usePlayerStore((s) => s.toggleRepeatOne)
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle)
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds)
  const fetchLikedTracks = usePlayerStore((s) => s.fetchLikedTracks)
  const pendingLikeKeys = usePlayerStore((s) => s.pendingLikeKeys)
  const toggleLikeForTrack = usePlayerStore((s) => s.toggleLikeForTrack)
  const dislikedTrackIds = usePlayerStore((s) => s.dislikedTrackIds)
  const fetchDislikedTracks = usePlayerStore((s) => s.fetchDislikedTracks)
  const toggleTrackDislike = usePlayerStore((s) => s.toggleTrackDislike)
  const materializeCurrentTrack = usePlayerStore((s) => s.materializeCurrentTrack)
  const prefetchNext = usePlayerStore((s) => s.prefetchNext)

  const isMobile = useCompactLayout()
  const flowTreeOpen = usePlayerStore((s) => s.flowTreeOpen)
  const { syncedLines, plainText, loading: lyricsLoading, error: lyricsError } = useLyrics(
    isAuthenticated && !isMobile && !flowTreeOpen ? currentTrack : null,
  )
  const hasLyrics = syncedLines.length > 0 || plainText.length > 0
  const seekRequest = usePlayerStore((s) => s.seekRequest)
  const clearSeekRequest = usePlayerStore((s) => s.clearSeekRequest)
  const audioRef = useRef(null)
  // Обложка мини-плеера — источник морфа при открытии фуллскрина.
  const miniCoverRef = useRef(null)
  // Активный <audio> живёт не в JSX, а в модульном движке (services/audioEngine):
  // два элемента, второй заранее догружает следующий трек, чтобы переход в фоне
  // не требовал новой сетевой загрузки. audioRef остаётся указателем на
  // АКТИВНЫЙ элемент — весь код ниже работает с ним как раньше.
  //
  // Инициализация в теле рендера, а не в эффекте: эффекты ниже читают
  // audioRef.current сразу, а бегут они позже первого рендера — ленивая
  // инициализация здесь гарантирует, что к моменту их запуска указатель уже
  // ведёт на живой элемент.
  if (audioRef.current === null) audioRef.current = engine.getActive()
  // Растёт при подмене активного элемента: заставляет эффекты, навешивающие
  // слушатели, перевеситься на новый элемент.
  const [swapVersion, setSwapVersion] = useState(0)

  useEffect(() => {
    engine.mount()
    audioRef.current = engine.getActive()
    const offSwap = engine.onSwap(() => {
      // Указатель обновляем синхронно, прямо в момент подмены: swapTo зовётся
      // из жестового контекста (ended / кнопка виджета), и код после него
      // должен видеть уже новый активный элемент, не дожидаясь ре-рендера.
      audioRef.current = engine.getActive()
      setSwapVersion((v) => v + 1)
    })
    const offIdleReady = engine.onIdleReady(() => {
      // Буфер следующего трека доехал — если переход был отложен (кончился трек
      // в фоне, играть было нечего), доигрываем его прямо сейчас.
      resumeDeferredRef.current?.()
    })
    const offIdleFailed = engine.onIdleFailed(() => {
      // Следующий трек не грузится и после повторов — отложенный переход
      // целится дальше по очереди (primeDeferred пропускает незагружаемые).
      if (pendingAdvanceRef.current) primeDeferredRef.current?.()
    })
    return () => {
      offSwap()
      offIdleReady()
      offIdleFailed()
    }
  }, [])

  const lastRecordedTrackIdRef = useRef(null)
  const recommendationImpressionRef = useRef(null)
  // Один проверочный запрос или таймер повтора на текущий источник.
  const retryCountRef = useRef(0)
  const audioRetryRef = useRef(null)
  const startupNudgedRef = useRef(false)
  // Момент последней паузы активного элемента (0 — играет). По нему ▶ на
  // системном виджете решает, нужна ли перезагрузка (LONG_PAUSE_RELOAD_MS).
  const pausedAtRef = useRef(0)
  // Момент старта загрузки текущего src. Время до первого звука — вход для
  // автовыбора качества потока (utils/streamQuality): именно оно говорит, тянет
  // ли канал текущий битрейт. Ставится в двух местах, где реально назначается
  // src (эффект audioSource и playAdjacentNow), снимается на первом 'playing'.
  const loadStartedAtRef = useRef(0)
  // Трек, включённый подменой на прогретый элемент (мгновенный путь), — для
  // замера старта в телеметрии (noteTrackAudible).
  const swappedTrackIdRef = useRef(null)
  // Когда разрешить hi-res обложку (виджет системы, фуллскрин, HeroDisc) —
  // см. heavyCoverTrackId в playerStore и HEAVY_COVER_DELAY_MS.
  const heavyCoverTrackId = usePlayerStore((s) => s.heavyCoverTrackId)
  const heavyCoverTimerRef = useRef(null)
  const audibleTrackId = usePlayerStore((s) => s.audibleTrackId)
  // Таймер проверки «подменённый элемент реально поехал» (см. verifySwapStarted).
  const swapVerifyTimerRef = useRef(null)
  // Страховочный таймер отпускания предыдущего элемента, если 'playing' на
  // новом так и не придёт (см. playAdjacentNow).
  const swapReleaseTimerRef = useRef(null)
  // Досрочное отпускание предыдущего элемента, минуя ожидание 'playing'. Нужно
  // проверке мёртвого конвейера: она наступает раньше страховочного таймера, и
  // без отмены тот выстрелил бы позже и переобъявил «играю» поверх честной паузы.
  const swapReleaseNowRef = useRef(null)
  // Отложенное пере-объявление «играю» после подмены (см. releasePrevious).
  const reassertTimerRef = useRef(null)
  // Всегда актуальная ссылка на handleAudioError. Слушатель 'error' вешается
  // в эффекте (элемент больше не в JSX), а сам обработчик пересоздаётся на
  // каждом рендере — через ref эффект зовёт свежую версию, не переподписываясь.
  const audioErrorRef = useRef(null)
  // Переход, отложенный из-за незагруженного следующего трека (см.
  // playAdjacentNow / handleEnded). Флаг + функция доигрывания, которую зовёт
  // движок по факту догрузки буфера.
  const pendingAdvanceRef = useRef(false)
  const resumeDeferredRef = useRef(null)
  // Элемент на «мягкой паузе»: ⏸ виджета в фоне ставит скорость 0 вместо
  // pause() (см. handlers.pause). null — мягкой паузы нет.
  const softPausedElRef = useRef(null)
  const softPausedAtRef = useRef(0)
  // На сколько треков вперёд целится отложенный переход: растёт, когда
  // следующий признан незагружаемым (engine.onIdleFailed).
  const deferredOffsetRef = useRef(1)
  const deferredSinceRef = useRef(0)
  const deferredGaveUpRef = useRef(false)
  const primeDeferredRef = useRef(null)
  const giveUpDeferredRef = useRef(null)
  // URL вместе с владельцем-треком. При swapTo активный <audio> меняется
  // синхронно, а React ещё может держать в состоянии URL предыдущего трека.
  // Без trackId эффект ниже успевал записать старый URL в новый слот и отменял
  // ручной skip.
  const [audioSource, setAudioSource] = useState(null)
  // Спиннер на время резолва/загрузки потока внешнего трека — иначе долгий
  // (но живой) резолв YouTube Music выглядит как зависший плеер.
  const [isBuffering, setIsBuffering] = useState(false)
  const [loadingLike, setLoadingLike] = useState(false)
  const [loadingDislike, setLoadingDislike] = useState(false)
  const [volumeOpen, setVolumeOpen] = useState(false)
  const volumeControlRef = useRef(null)
  // Secondary track actions live behind one "⋯" button: the mini player had a
  // row of five icons competing with playback controls.
  const [trackMenuOpen, setTrackMenuOpen] = useState(false)
  const trackActionsRef = useRef(null)

  useEffect(() => {
    if (!trackMenuOpen) return undefined
    const closeOutside = (event) => {
      if (!trackActionsRef.current?.contains(event.target)) setTrackMenuOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return
      setTrackMenuOpen(false)
      trackActionsRef.current?.querySelector('.player-track-more')?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [trackMenuOpen])

  useEffect(() => {
    setTrackMenuOpen(false)
  }, [currentTrack?.id])


  useEffect(() => {
    if (!volumeOpen) return undefined
    const closeOutside = (event) => {
      if (!volumeControlRef.current?.contains(event.target)) setVolumeOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return
      setVolumeOpen(false)
      volumeControlRef.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [volumeOpen])
  const isAdmin = useAuthStore((s) => Boolean(s.user?.is_admin))
  const userId = useAuthStore((s) => s.user?.id ?? null)
  // Очередь и позиция с прошлого запуска (iOS выгружает PWA из памяти).
  useEffect(() => {
    restorePlayer(userId)
  }, [userId])
  const isExternalTrack = EXTERNAL_SOURCES.includes(currentTrack?.source)
  // Числовой id БД: db_id (после материализации) или сам id у локальных/списочных.
  const dbTrackId =
    getTrackDbId(currentTrack)
  // С треком можно взаимодействовать, если он в БД или его можно туда добавить.
  const canInteract = dbTrackId !== null || isExternalTrack

  // Лайк и дизлайк на системном плеере Android-оболочки. Обработчики — через
  // ref: handleLike/handleDislike объявлены ниже раннего return.
  const systemFeedbackRef = useRef(null)
  const systemLiked =
    (dbTrackId ? likedTrackIds.includes(dbTrackId) : false) ||
    (currentTrack ? pendingLikeKeys.includes(trackLikeKey(currentTrack)) : false)
  const systemDisliked = dbTrackId ? dislikedTrackIds.includes(dbTrackId) : false
  useEffect(() => {
    if (currentTrack && isAndroidApp()) sendTrackFeedback(systemLiked, systemDisliked)
  }, [currentTrack, systemLiked, systemDisliked])
  useEffect(() => {
    if (!isAndroidApp() || !('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    ms.setActionHandler('bolt-like', () => systemFeedbackRef.current?.like())
    ms.setActionHandler('bolt-dislike', () => systemFeedbackRef.current?.dislike())
    return () => {
      ms.setActionHandler('bolt-like', null)
      ms.setActionHandler('bolt-dislike', null)
    }
  }, [])

  // Пользовательский скип вперёд (кнопка/свайп). Состояние читаем из store в
  // момент вызова — защита от устаревшего замыкания в обработчиках свайпа.
  // via — чем переключили, уходит в телеметрию скипа (см. _recordSkipIfNeeded).
  const handleSkipForward = async (via = 'button') => {
    // Следующего трека нет, но плейлист загружен не весь (см. queuePager):
    // дотягиваем хвост и уходим вперёд по нему. Проактивная догрузка обычно
    // успевает раньше, так что сюда попадаем, только если запрос ещё летит
    // или упал. Экран здесь видимый — асинхронность безопасна, жестовый
    // контекст нужен лишь для фонового старта.
    if (!usePlayerStore.getState().getNextTrack(1)) {
      if (!usePlayerStore.getState().queuePager) return
      // Тот же хвост может ждать отложенный переход после ended: оба вызова
      // получают ОДИН промис догрузки и просыпаются вместе. Если за это время
      // трек сменился — переход уже состоялся без нас, и второй сдвиг очереди
      // промотал бы лишний трек.
      const fromId = usePlayerStore.getState().currentTrack?.id
      if (!(await usePlayerStore.getState().extendQueueIfNeeded(true))) return
      if (usePlayerStore.getState().currentTrack?.id !== fromId) return
    }
    if (!playAdjacentNow(1)) return
    nextTrack(via)
  }
  // Фуллскрин и дизлайк переключают через этот же путь (services/playerTransport):
  // только он умеет подменить элемент на прогретый буфер. Ref — потому что
  // handleSkipForward пересоздаётся на каждом рендере.
  const skipForwardRef = useRef(null)
  skipForwardRef.current = handleSkipForward
  useEffect(() => registerSkipForward((via) => skipForwardRef.current?.(via)), [])

  // Горизонтальный свайп по области трека листает треки так же, как обложка
  // в полноэкранном плеере (только тач, см. useTrackCarousel). Вперёд можно
  // и без соседа в очереди, если плейлист загружен не весь — handleSkipForward
  // дотянет хвост (queuePager).
  // ВАЖНО: хук вызывается здесь, до раннего `if (!currentTrack) return null`,
  // иначе на рендере без трека он пропускается и число хуков «прыгает»
  // (React error #310: Rendered more hooks than during the previous render).
  const prevTrack = usePlayerStore((s) => s.getPrevTrack())
  const upNext = usePlayerStore((s) => s.getNextTrack(1))
  const hasQueuePager = usePlayerStore((s) => Boolean(s.queuePager))
  const stripRef = useRef(null)
  const { handlers: swipeHandlers, swipedRef } = useTrackCarousel({
    enabled: isMobile,
    ignore: '[role="slider"], .player-progress-top',
    stripRef,
    gap: MINI_STRIP_GAP,
    currentId: currentTrack?.id,
    prevId: prevTrack?.id,
    nextId: upNext?.id,
    canPrev: Boolean(prevTrack),
    canNext: Boolean(upNext) || hasQueuePager,
    onPrev: previousTrack,
    onNext: () => handleSkipForward('swipe'),
  })

  // Открытие фуллскрина — чистый CSS-drawer (@starting-style-слайд вверх,
  // см. FullScreenPlayer.css), обложка морфится из мини-плеера клоном
  // поверх слайда (FLIP, без View Transitions — на iOS PWA VT-снапшоты
  // затемняли экран). Морф запускается ДО openFullScreen, чтобы плеер
  // смонтировался сразу со скрытой обложкой. Сначала дожидаемся чанка
  // фуллскрин-плеера (тот же модуль, что лениво грузит Layout, — Vite
  // отдаст из кэша): без чанка Suspense-фолбэк мелькнул бы на секунду до
  // плеера. Hi-res обложку не ждём (см. ниже): клон летит с полной, только
  // если она уже прогрета и декодирована, иначе — с мини-обложкой, а в
  // плеере под картинкой лежит та же маленькая.
  const openFullScreenWithTransition = async (karaoke) => {
    if (karaoke && !usePlayerStore.getState().requireAccount()) return
    if (usePlayerStore.getState().isFullScreen) return
    try {
      await import('./FullScreenPlayer')
    } catch {
      openFullScreen(karaoke)
      return
    }
    // Обложку не ждём: открытие — ответ на тап, а ожидание (сеть плюс декод
    // 800×800 даже из кэша) замер видел как 135 мс от тапа до плеера, p90 216.
    // Прогретая в простое (эффект ниже) летит сразу в полном размере; нет —
    // клон летит с мини-обложкой, мягче, но не пустой, а полная проявится в
    // плеере, когда догрузится.
    const state = usePlayerStore.getState()
    if (state.isFullScreen || !state.currentTrack) return
    const hiRes = resolveCoverUrl(state.currentTrack.cover_url, true)
    beginOpenMorph(miniCoverRef.current, isCoverReady(hiRes) ? hiRes : undefined)
    openFullScreen(karaoke)
  }

  // Тап по мини-плееру — а не только по обложке — открывает фуллскрин.
  // Кнопки, ссылки и перемотка работают сами по себе, конец свайпа — не тап.
  // На десктопе бар полон своих контролов, поэтому там открывает только
  // область трека (обложка, название), а не любой клик мимо кнопок.
  const handlePlayerTap = (event) => {
    if (swipedRef.current) {
      swipedRef.current = false
      return
    }
    const target = event.target
    if (target.closest('button, a, input, [role="slider"], .player-progress-top')) return
    if (!isMobile && !target.closest('.player-cover-wrap, .player-info')) return
    openFullScreenWithTransition(false)
  }

  // Звук текущего трека уже пошёл и отыграл свою фору — тяжёлые загрузки
  // больше не мешают старту (см. heavyCoverTrackId).
  const heavyCoverAllowed = currentTrack?.id != null && heavyCoverTrackId === currentTrack.id

  // Hi-res обложка нужна фуллскрину при открытии (выезд поверх страницы) —
  // качаем и декодируем её заранее: открытие её не ждёт и берёт, только если
  // она готова (isCoverReady). Но не на смене трека, а после старта звука, и
  // не на узком канале: там сотни КБ картинки стоят перебуферизации, а
  // фуллскрин откроется и с мини-обложкой. Таймаут длинный — готовность
  // запомнится и на медленной сети, — но не даёт прогреву копить промисы.
  //
  // На телефоне фуллскрин показывает обложку во весь верх (hero), и греем её
  // раньше — сразу после первого звука, без HEAVY_COVER_DELAY_MS: с паузой и
  // простоем (на iOS requestIdleCallback нет — 1,2 с таймера) прогрев шёл
  // через ~4 с после звука, и открытый раньше плеер качал hero при открытии.
  // Сперва full (~50 КБ, его же через 3 с возьмёт виджет системы — из кэша):
  // он подложка hero вместо мыльной миниатюры, пока hero (80–130 КБ, у
  // Яндекса и Deezer 1000×1000) докачивается. Потом hero — заодно проверка
  // размера и полей готова к открытию, и плеер сразу в своей раскладке.
  const coverWarmAllowed =
    currentTrack?.id != null && (heavyCoverAllowed || audibleTrackId === currentTrack.id)
  useEffect(() => {
    if (!currentTrack?.cover_url || isFullScreen || !coverWarmAllowed) return undefined
    if (isLowQuality()) return undefined
    const fullUrl = resolveCoverUrl(currentTrack.cover_url, true)
    const heroUrl = resolveCoverUrl(currentTrack.cover_url, 'hero')
    const wantsHero = isMobile && guessHeroCover(heroUrl)
    if (!wantsHero && !heavyCoverAllowed) return undefined
    let cancelled = false
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, wantsHero ? 300 : 1200))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const handle = idle(async () => {
      await preloadCover(fullUrl, COVER_WARM_TIMEOUT_MS).catch(() => {})
      if (wantsHero && !cancelled) analyzeHeroCover(heroUrl)
    }, { timeout: 300 })
    return () => {
      cancelled = true
      cancel(handle)
    }
  }, [currentTrack?.cover_url, currentTrack?.id, isFullScreen, heavyCoverAllowed, coverWarmAllowed, isMobile])

  // Цвет заранее нужен только полноэкранному плееру; мини-плеер нейтральный.
  useEffect(() => {
    if (flowTreeOpen) return undefined
    const thumb = resolveCoverUrl(currentTrack?.cover_url, 'thumb')
    if (!thumb || isFullScreen) return undefined
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1200))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const handle = idle(() => warmThemeColor(thumb))
    return () => cancel(handle)
  }, [currentTrack?.cover_url, isFullScreen, flowTreeOpen])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    // Слушатели этого эффекта живут на КОНКРЕТНОМ элементе. При подмене
    // (engine.swapTo) активным становится другой, а отписка от прежнего
    // случится только на следующем рендере — и в это окно прежний элемент ещё
    // успевает выстрелить pause/emptied/ended: его прямо в swapTo и
    // останавливают, и освобождают. Без этой проверки такие события правили бы
    // ОБЩЕЕ состояние: виджет на экране блокировки уходил бы в 'paused' поверх
    // только что начавшегося трека, а 'ended' от старого элемента промотал бы
    // очередь на лишний трек.
    const isLive = () => engine.getActive() === audio

    const recovery = isAndroidApp() ? createPlaybackRecovery({
      audio,
      isCurrent: () => isLive() && usePlayerStore.getState().currentTrack?.id === currentTrack?.id,
      wantsPlayback: () => usePlayerStore.getState().isPlaying,
      play: () => playWithDiag(audio, 'recovery:load'),
      onRecover: (detail) => diag('recovery:stall', detail),
    }) : null
    const unsubscribeRecovery = recovery && usePlayerStore.subscribe((state) => {
      if (!state.isPlaying || state.currentTrack?.id !== currentTrack?.id) recovery.cancel()
    })

    const syncPositionState = () => {
      if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return
      const mediaDuration = resolveTrackDuration(audio, currentTrack)
      if (!Number.isFinite(mediaDuration) || mediaDuration <= 0) return
      try {
        navigator.mediaSession.setPositionState({
          duration: mediaDuration,
          position: Math.min(Math.max(audio.currentTime, 0), mediaDuration),
          playbackRate: audio.playbackRate || 1,
        })
      } catch {
        /* Источник мог смениться между событиями media element. */
      }
    }
    // Троттлинг timeupdate до ~1 раза/сек: браузер шлёт событие ~4 раза/сек,
    // но прогресс-бару хватает секундной точности — минус 3/4 store-апдейтов
    // и React-рендеров во время воспроизведения. В скрытой вкладке
    // setCurrentTime пропускаем совсем (прогресс не виден, рендеры в фоне
    // жгут CPU/батарею зря). При возврате на вкладку позиция синхронизируется
    // через visibilitychange ниже.
    //
    // Виджету экрана блокировки секундные тики не нужны: позицию система
    // экстраполирует сама по playbackRate от последнего setPositionState, а
    // события (playing, pause, seeked, ratechange, смена длительности) ставят
    // её заново. Раньше вызов шёл на каждом тике — межпроцессное обновление
    // Now Playing (экран блокировки, часы, CarPlay) раз в секунду весь трек.
    // Редкая сверка остаётся от расхождения: оценочная позиция ADTS плывёт
    // на 1–2% от реального времени.
    const POSITION_RESYNC_SEC = 15
    let lastTickSecond = -1
    const updateTime = () => {
      if (!isLive()) return
      if ((retryCountRef.current || audioRetryRef.current) &&
          audio.currentTime >= 1 && !audio.seeking && !audio.paused && !audio.error) {
        retryCountRef.current = 0
        cancelAudioRetry(audioRetryRef)
      }
      if (usePlayerStore.getState().currentTrack?.id !== currentTrack?.id) return
      const played = playedSeconds(audio)
      recordPlayedSeconds(played)
      maybeRecordPlay(audio, played)
      const sec = Math.floor(audio.currentTime)
      if (sec === lastTickSecond) return
      lastTickSecond = sec
      if (sec % 5 === 0) notePosition(audio.currentTime)
      if (!document.hidden) setCurrentTime(audio.currentTime)
      if (sec % POSITION_RESYNC_SEC === 0) syncPositionState()
      maybePreloadNext(audio)
      const playerState = usePlayerStore.getState()
      maybeAutoDownload({
        track: playerState.currentTrack,
        isPlaying: playerState.isPlaying,
        guestMode: playerState.guestMode,
        currentTime: audio.currentTime,
        duration: audio.duration,
        paused: audio.paused,
        seeking: audio.seeking,
        hasError: Boolean(audio.error),
        bufferedAhead: engine.bufferedAhead(audio),
        fullyBuffered: engine.isFullyBuffered(audio),
      })
    }
    // Прогрев следующего трека во ВТОРОЙ <audio> — то, ради чего затевался
    // движок: к моменту перехода данные уже в буфере, и в фоне переключение
    // не зависит ни от load(), ни от новой сетевой загрузки.
    //
    // Момент старта прогрева выбран по полосе, а не по времени: канал бывает
    // узкий (~140 КБ/с через туннель), и качать два потока разом значит отобрать
    // байты у играющего трека — он начнёт запинаться. Поэтому греем, только
    // когда играющему треку сеть уже почти не нужна (докачан целиком либо есть
    // запас вперёд: PRELOAD_MIN_BUFFER_SEC) либо когда до конца осталось меньше
    // PRELOAD_LEAD_SEC — там прогрев важнее возможной запинки в последние
    // секунды: без него фоновый переход просто не состоится.
    const maybePreloadNext = (el) => {
      const state = usePlayerStore.getState()
      if (!state.isPlaying) return
      // На повторе одного трека переход никуда не ведёт — качать следующий
      // значит зря отнимать полосу у того, что играет по кругу.
      if (state.isRepeatOne) return
      const url = nextTrackUrl(1)
      if (!url || engine.hasPrimedSrc(url)) return
      const trackDuration = resolveTrackDuration(el, state.currentTrack)
      const nearEnd =
        trackDuration > 0 && trackDuration - el.currentTime <= PRELOAD_LEAD_SEC
      const comfortable = engine.isFullyBuffered(el) || engine.bufferedAhead(el) >= PRELOAD_MIN_BUFFER_SEC
      if (!nearEnd && !comfortable) return
      engine.preload(url)
    }
    // Зависший старт: play() уже принят (paused === false), а currentTime
    // замер на нуле. Две разновидности, у каждой своё лекарство:
    //   1) данные не загрузились (readyState < HAVE_CURRENT_DATA) — браузер
    //      в фоне отложил/бросил загрузку нового src; лечит только
    //      перезапуск загрузки load() + play();
    //   2) данные ЕСТЬ, но конвейер декодирования замер (readyState >= 2,
    //      paused false, время стоит) — так выглядит старт src в скрытой
    //      вкладке; лечит микро-seek — ровно то, что делал ручной тык в
    //      прогресс-бар. load() тут вреден: он сбрасывает уже загруженный
    //      буфер и может застрять снова.
    // «paused-ретраи» обе формы не видят: элемент формально «играет».
    //
    // ВАЖНО: «данных ещё нет» — это НЕ зависание. Через узкий туннель
    // (~140 КБ/с) трек честно грузится несколько секунд, и раньше watchdog
    // принимал это за stall: kickStalled() звал load(), тот РВАЛ уже летящий
    // запрос (в логах nginx — серия 499 каждые ~3 с) и начинал качать с нуля.
    // Старт 3.5-МБ трека растягивался на ~25 с вместо ~2 с. Поэтому «замерло»
    // определяем по нативному событию progress (браузер шлёт его, пока байты
    // идут): загрузка считается зависшей, только если байты не приходили
    // NO_PROGRESS_STALL_MS.
    const NO_PROGRESS_STALL_MS = 8000
    let lastProgressAt = Date.now()
    const noteProgress = () => {
      lastProgressAt = Date.now()
    }
    // Запас в 30 с часто набирается между двумя секундными тиками.
    // Реагируем сразу, сохраняя прежний порог и приоритет играющего трека.
    const handleBufferProgress = () => {
      noteProgress()
      if (!isLive() || document.hidden || audio.paused || audio.seeking || audio.error ||
          audio.readyState < audio.HAVE_FUTURE_DATA || engine.getIdle()?.src) return
      if (usePlayerStore.getState().currentTrack?.id !== currentTrack?.id) return
      if (engine.bufferedAhead(audio) >= PRELOAD_MIN_BUFFER_SEC) maybePreloadNext(audio)
    }
    // Внешнему треку на самом старте нужен более длинный запас: на бэке может
    // идти резолв/сборка HLS, и до первого байта событий progress просто нет.
    // Как только метаданные пришли (readyState ≥ HAVE_METADATA), это уже
    // обычная загрузка — возвращаемся к короткому порогу.
    const stallGraceMs = () => {
      const external = EXTERNAL_SOURCES.includes(
        usePlayerStore.getState().currentTrack?.source
      )
      return external && audio.readyState < audio.HAVE_METADATA
        ? EXTERNAL_START_STALL_MS
        : NO_PROGRESS_STALL_MS
    }
    const isStalledStart = () =>
      !recovery?.isRestoring() &&
      (!audio.paused || audio.networkState === audio.NETWORK_LOADING) &&
      (audio.currentTime === 0 || (startupNudgedRef.current && audio.currentTime < 0.05)) &&
      Date.now() - lastProgressAt > stallGraceMs()
    const kickStalled = () => {
      if (audioRetryRef.current) return
      // Микро-seek лечит замерший конвейер в Chromium, но в WebKit он его
      // ЛОМАЕТ — ровно как описано в handlePlaying ниже: перемотка по свежему
      // потоку (Opus/WebM от yt-dlp, без индекса перемотки) заставляет
      // перезапросить диапазон, и элемент залипает в seeking. На устройстве это
      // видно прямо в логе: `kickStalled:seek ... seeking=true` на молчащем
      // треке, после чего он молчит и дальше. В фоне на iOS не делаем ничего:
      // честно показываем паузу, и рабочая ▶ на виджете чинит всё жестом.
      if (isIOS && document.hidden) {
        diag('kickStalled:skip:ios', snapshotAudio(audio))
        syncSystemPlaybackState('paused')
        return
      }
      if (audio.readyState >= audio.HAVE_CURRENT_DATA && !audio.paused && !startupNudgedRef.current) {
        startupNudgedRef.current = true
        noteProgress()
        try {
          audio.currentTime = 0.01
        } catch {
          /* элемент мог быть в несовместимом состоянии — играем дальше */
        }
        playWithDiag(audio, 'kickStalled:seek')
        return
      }
      // Данных нет — помочь мог бы только load(), но в фоне он смертелен:
      // не-жестовый load() воспроизведение не вернёт (iOS его не разрешит),
      // зато оборвёт аудиосессию, а с ней и виджет на экране блокировки —
      // «нет аудио» и поход в PWA. Вместо самолечения честно показываем паузу:
      // на виджете появляется рабочая ▶, её нажатие уже жест, и handlers.play
      // делает ровно то же самое, но легально.
      if (document.hidden && !isAndroidApp()) {
        syncSystemPlaybackState('paused')
        return
      }
      audioErrorRef.current?.({ stalled: true })
    }
    // Вкладка снова видима — догоняем прогресс-бар и возобновляем воспроизведение,
    // если должно было играть. На мобильных браузерах audio может быть приостановлен
    // при уходе в фон (переключение приложения, блокировка экрана).
    const handleVisibility = () => {
      // Сверка зависшей подмены — ДО guard'а isLive: если страница была
      // заморожена, React мог не успеть перевесить эффекты на новый элемент,
      // и этот слушатель ещё принадлежит прежнему. reconcile работает с
      // состоянием движка, а не замыкания, — ему всё равно, кто спросил.
      engine.reconcile()
      if (!isLive()) return
      if (!document.hidden) {
        // Если в фоне потерялись все сигналы завершения подмены ('playing',
        // продвижение позиции, страховочный таймер), брошенный элемент всё ещё
        // звучит — и первый же play() ниже дал бы два трека одновременно.
        // Принудительное закрытие произошло выше, в reconcile.
        //
        // reconcile закрывает только подмену старше SWAP_RELEASE_MAX_MS и
        // только ту, что записана в pendingRelease. На устройстве второй трек
        // всё равно стартовал поверх текущего при возврате из фона, поэтому
        // до любого play() ниже глушим всё, кроме активного слота.
        engine.pauseInactive()
        // На экране мягкая пауза не нужна — переводим в настоящую.
        endSoftPause(softPausedElRef, { pause: true })
        // Вернулись на видимый экран с отложенным переходом (трек кончился в
        // фоне, буфера не было). Здесь старт с нуля уже безопасен — доигрываем.
        if (pendingAdvanceRef.current) {
          diag('deferred:foreground', { offset: deferredOffsetRef.current })
          if (resumeDeferredRef.current?.()) return
        }
        setCurrentTime(audio.currentTime)
        const { isPlaying: playing } = usePlayerStore.getState()
        if (playing && audio.paused && !audio.ended) {
          // После длительного отсутствия на вкладке буфер мог быть вытеснен.
          // play() на пустом буфере молча ничего не делает — нужен load().
          if (needsFreshLoad(audio)) {
            audio.load()
          }
          playWithDiag(audio, 'visibility:resume')
        } else if (playing && isStalledStart()) {
          kickStalled()
        }
      }
    }
    const updateDuration = () => {
      if (!isLive()) return
      const mediaDuration = resolveTrackDuration(audio, currentTrack)
      if (mediaDuration > 0) {
        setDuration(mediaDuration)
        syncPositionState()
      }
    }
    const syncSystemPlaybackState = (state) => {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = state
      }
    }
    // 'playing' (реально пошли кадры), а не 'play' (лишь вызвали play()):
    // при зависшей загрузке play-событие стреляет сразу, и виджет врал бы
    // «играет» про молчащий элемент — с тикающим временем от экстраполяции.
    // Загрузка нового src перестала прогрессировать. Таймеры в фоне браузер
    // троттлит до ~1 раза/мин, а события media-элемента приходят без
    // задержек — это единственный быстрый сигнал «после ended ничего не
    // грузится», из-за которого раньше следующий трек висел до ручного skip.
    const handleLoadStall = () => {
      if (!isLive()) return
      if (!usePlayerStore.getState().isPlaying) return
      if (!isStalledStart()) return
      kickStalled()
    }
    const handlePlaying = () => {
      if (!isLive()) return
      syncSystemPlaybackState('playing')
    }
    const handlePause = () => {
      if (!isLive()) return
      pausedAtRef.current = Date.now()
      // WebView owns audio focus. A real mid-track pause (e.g. a call) must
      // cancel playback intent too, or canplay/visibility could restart it.
      if (isAndroidApp() && audio.paused && !audio.ended &&
          (audio.currentTime > 0 || recovery?.wasInterrupted())) {
        usePlayerStore.setState({ isPlaying: false })
      }
      // Позиция виджета обновляется событиями, не тиками (см. updateTime):
      // на паузе ставим точную, чтобы экран блокировки не застыл на прошлой
      // сверке.
      syncPositionState()
      syncSystemPlaybackState(currentTrack ? 'paused' : 'none')
    }
    // Источник сменился (audio.src = ... / load()) — элемент сброшен и ещё
    // ничего не играет. Пока не придёт настоящее 'playing', система не должна
    // считать, что мы играем: iOS в состоянии playbackState === 'playing'
    // экстраполирует позицию из последнего setPositionState и крутит часы на
    // экране блокировки поверх молчащего элемента. Раньше 'playing' оставался
    // от ПРЕДЫДУЩЕГО трека и не сбрасывался никогда (store.isPlaying всё ещё
    // true), отсюда и «время идёт, обложка есть, звука нет». Честный 'paused'
    // вдобавок возвращает на виджете рабочую кнопку ▶ — её нажатие жест, и
    // play() в нём разрешён даже в фоне.
    const handleEmptied = () => {
      if (!isLive()) return
      syncSystemPlaybackState(currentTrack ? 'paused' : 'none')
      // Новый источник — детектору зависания нужно начать отсчёт заново, иначе
      // он судит свежую загрузку по активности ПРЕДЫДУЩЕГО трека.
      //
      // Именно здесь ломался скип после ~10 секунд игры. lastProgressAt
      // обновляется по событию progress, а progress перестаёт приходить, как
      // только трек догрузился целиком (дальше WebKit шлёт suspend и молчит).
      // Через NO_PROGRESS_STALL_MS = 8 с после этого isStalledStart() начинает
      // давать true для ЛЮБОГО состояния с currentTime === 0 — а смена src
      // обнуляет currentTime. В результате первый же suspend новой загрузки
      // (WebKit шлёт его сразу, когда откладывает загрузку в фоне) попадал в
      // handleLoadStall, тот звал kickStalled() → audio.load() + play() уже вне
      // жеста — то есть ровно тот сценарий, что мы убрали из React-эффекта,
      // только заходящий с другой стороны. Отсюда и порог «до 10 секунд
      // работает»: пока трек ещё качается, progress идёт и детектор молчит.
      //
      // Естественные переходы (ended) не страдали: у доигравшего трека
      // progress приходил незадолго до конца, lastProgressAt был свежий.
      noteProgress()
      startupNudgedRef.current = false
    }
    const handleEnded = () => {
      // Доигравший СТАРЫЙ элемент (его оставили заряженным на «предыдущий
      // трек») тоже шлёт ended — но очередь по нему двигать нельзя, иначе один
      // переход промотал бы сразу два трека.
      if (!isLive()) return
      if (usePlayerStore.getState().currentTrack?.id !== currentTrack?.id) return
      recordPlayedSeconds(playedSeconds(audio))
      if (usePlayerStore.getState().isRepeatOne) {
        audio.currentTime = 0
        playWithDiag(audio, 'repeatOne')
      } else {
        // Следующий трек стартует СИНХРОННО, в контексте обработчика ended:
        // ended — продолжение жеста, запустившего воспроизведение, и только
        // такой play() мобильный браузер разрешает в фоне. Путь через
        // nextTrack() → рендер → эффект → play() теряет жестовый контекст
        // (NotAllowedError). Store обновляем следом — эффект src увидит тот
        // же URL и не перезапустит воспроизведение.
        //
        // Очередь двигаем ТОЛЬКО если старт реально состоялся. В фоне без
        // загруженного буфера playAdjacentNow отказывает (см. его комментарий):
        // тогда остаёмся на текущем треке, элемент по ended сам встаёт на паузу
        // (виджет показывает рабочую ▶), а переход доигрывается автоматически,
        // как только прогрев догрузится.
        //
        // Конец очереди — не всегда конец плейлиста: страница грузит треки
        // постранично, и хвост может быть ещё не загружен (см. queuePager в
        // playerStore). Тогда дотягиваем его и доигрываем переход по приезде —
        // тем же отложенным путём, что и при неготовом буфере.
        //
        // После последней страницы подборки подготавливаем поток. Если его
        // запрос ещё летит, удерживаем сессию так же, как при догрузке страницы.
        if (!usePlayerStore.getState().getNextTrack(1)) {
          const state = usePlayerStore.getState()
          if (state.queuePager || state.flowActive || state.canContinueWithFlow()) {
            // Сессию держим тишиной, пока летит запрос: отдать её сейчас значит
            // остаться без права на play() к моменту, когда хвост приедет.
            startDeferred()
            diag('ended:queueExtend', {})
            resumeAfterQueueExtend()
          } else {
            nextTrack('ended')
          }
        } else if (playAdjacentNow(1)) {
          nextTrack('ended')
        } else {
          // Пока ждём буфер, держим аудиосессию тишиной: если отдать её сейчас,
          // то к моменту готовности следующего трека включать его будет уже
          // некому — play() без жеста iOS не разрешит (см. holdSession).
          startDeferred()
          // Следующий мог быть уже признан незагружаемым (прогрев упал ещё
          // во время игры) — тогда целимся дальше, а не ждём его вечно.
          primeDeferred()
          diag('ended:deferred', { offset: deferredOffsetRef.current })
        }
      }
    }

    // Вотчдог «переключился, но не заиграл». Две формы отказа:
    // 1) play() отвергнут (paused === true) — просто повторяем play();
    // 2) play() принят, но загрузка зависла (paused === false, данных нет) —
    //    нужен load()+play(), см. isStalledStart. Форму 2 кикаем только после
    //    2 подряд «застрявших» тиков (~6 с активной вкладки), чтобы не рвать
    //    честную медленную буферизацию (холодный резолв — единицы секунд).
    // Ретраим ТОЛЬКО старт с нуля (currentTime === 0): паузу от ОС посреди
    // трека (звонок, аудиофокус у другого приложения) не трогаем.
    // ponytail: в фоне интервал троттлится до ~1 раза/мин — авто-recovery там
    // не мгновенный; мгновенный путь — кнопка ▶ виджета (жест).
    let stalledTicks = 0
    const watchdog = setInterval(() => {
      // Здесь тоже сверяем зависшую подмену: в фоне интервал троттлится, но
      // ~раз в минуту всё же выстреливает — и каждый выстрел закрывает
      // просроченный handoff, не дожидаясь возврата на видимый экран.
      engine.reconcile()
      if (softPausedElRef.current && Date.now() - softPausedAtRef.current > SOFT_PAUSE_MAX_MS) {
        diag('softPause:timeout', {})
        endSoftPause(softPausedElRef, { pause: true })
      }
      // Мост тишины не держим вечно: если отложенный переход так и не
      // доигрался, честная пауза на виджете лучше бесконечной тишины.
      if (
        pendingAdvanceRef.current &&
        !deferredGaveUpRef.current &&
        Date.now() - deferredSinceRef.current > DEFERRED_BRIDGE_MAX_MS
      ) {
        giveUpDeferredRef.current?.('timeout')
      }
      if (!isLive()) return
      if (recovery?.tick()) return
      const { isPlaying: playing } = usePlayerStore.getState()
      if (!playing || !audio.src || audio.ended || audioRetryRef.current) {
        stalledTicks = 0
        return
      }
      if (audio.error) {
        audioErrorRef.current?.()
        return
      }
      if (isStalledStart()) {
        stalledTicks += 1
        if (stalledTicks >= 2) {
          stalledTicks = 0
          kickStalled()
        }
      } else {
        stalledTicks = 0
        if (audio.paused && audio.currentTime === 0) playWithDiag(audio, 'watchdog:retry')
      }
    }, 3000)

    // Бывшие JSX-атрибуты <audio>: элемент уехал в движок, поэтому те же
    // обработчики навешиваем здесь руками.
    //
    // Ошибку прокидываем через ref: handleAudioError замыкает актуальный
    // currentTrack и пересоздаётся каждый рендер, а этот эффект
    // переподписывается заметно реже — прямая ссылка застревала бы на треке,
    // который был текущим в момент подписки.
    const handleElementError = () => {
      if (!isLive()) return
      audioErrorRef.current?.()
    }
    const handleSourceCanPlay = () => {
      if (!isLive()) return
      if (!audioRetryRef.current) setIsBuffering(false)
      if (usePlayerStore.getState().isPlaying && audio.paused) {
        playWithDiag(audio, 'listener:canplay')
      }
    }
    const handleWaiting = () => {
      if (!isLive()) return
      setIsBuffering(true)
      // Перебуферизация — прямой сигнал «канал не тянет текущий битрейт».
      // Не считаем старт (currentTime === 0 — у него отдельный замер), перемотку
      // (пустой буфер там ожидаем) и фон: WebKit тормозит фоновую загрузку сам,
      // и к полосе канала это отношения не имеет.
      if (audio.currentTime > 0 && !audio.seeking && !document.hidden) {
        noteStarvation()
      }
    }
    // Один именованный обработчик 'playing' вместо анонимной стрелки: снять
    // с элемента можно только ту же ссылку, что вешал. Раньше вешалась стрелка,
    // а снимался handlePlaying — то есть не снималось ничего. Пока элемент
    // умирал вместе с компонентом, это сходило с рук; теперь элементы живут всю
    // сессию страницы, и каждая переподписка эффекта добавляла бы ещё один
    // висящий слушатель поверх старых.
    const handlePlayingSync = () => {
      if (!isLive()) return
      pausedAtRef.current = 0
      // Активный элемент реально заиграл — второго звучащего быть не должно
      // (см. engine.pauseInactive). Если кого-то пришлось заглушить, его pause
      // стала последним переходом для системы — переобъявляем «играю».
      if (engine.pauseInactive()) reassertNowPlaying(audio, 'playing:pauseInactive')
      // Первый звук после назначения src — это и есть замер канала для
      // автовыбора качества (utils/streamQuality). В скрытой вкладке не
      // измеряем: WebKit откладывает там саму загрузку, и на быстром канале
      // вышло бы «медленно». Ref гасим в любом случае — иначе поздний
      // 'playing' (после возврата на экран) измерил бы чужой старт.
      if (loadStartedAtRef.current && !document.hidden) {
        noteStartup(performance.now() - loadStartedAtRef.current)
      }
      // Resource Timing отдаёт запрос только после его закрытия, а основной
      // Range-ответ докачивается и после старта — пишем дважды: стартовые
      // запросы сразу, полную картину позже.
      const netSince = loadStartedAtRef.current
      const netSrc = audio.currentSrc || audio.src
      if (netSince) {
        setTimeout(() => {
          diagStreamRequests(netSrc, netSince)
          diagPing()
        }, 1500)
        setTimeout(() => diagStreamRequests(netSrc, netSince), 12000)
      }
      loadStartedAtRef.current = 0
      handlePlaying()
      setIsBuffering(false)
      // Звук пошёл — теперь можно тянуть hi-res обложку (см. heavyCoverTrackId).
      const startedId = usePlayerStore.getState().currentTrack?.id ?? null
      // Был ли звук у трека — признак скипа (до звука или после), см.
      // playbackMetadata в playerStore.
      if (usePlayerStore.getState().audibleTrackId !== startedId) {
        usePlayerStore.setState({ audibleTrackId: startedId })
        noteTrackAudible(startedId, { swap: swappedTrackIdRef.current === startedId })
      }
      const allowHeavyCover = () => usePlayerStore.setState({ heavyCoverTrackId: startedId })
      clearTimeout(heavyCoverTimerRef.current)
      if (document.hidden) allowHeavyCover()
      else heavyCoverTimerRef.current = setTimeout(allowHeavyCover, HEAVY_COVER_DELAY_MS)
      // syncPositionState на playing: iOS требует setPositionState ДО того,
      // как система «признает» воспроизведение — иначе виджет на экране
      // блокировки не появляется. timeupdate стреляет слишком поздно.
      syncPositionState()
    }

    audio.addEventListener('timeupdate', updateTime)
    // progress/loadstart питают детектор зависания (см. isStalledStart):
    // пока браузер докладывает о новых байтах, загрузка живая — рвать её
    // load()'ом нельзя, даже если трек ещё не начал играть.
    audio.addEventListener('progress', handleBufferProgress)
    audio.addEventListener('loadstart', noteProgress)
    audio.addEventListener('canplay', noteProgress)
    document.addEventListener('visibilitychange', handleVisibility)
    audio.addEventListener('loadedmetadata', updateDuration)
    audio.addEventListener('durationchange', updateDuration)
    audio.addEventListener('canplay', updateDuration)
    audio.addEventListener('canplay', handleSourceCanPlay)
    audio.addEventListener('waiting', handleWaiting)
    audio.addEventListener('error', handleElementError)
    audio.addEventListener('seeked', syncPositionState)
    audio.addEventListener('ratechange', syncPositionState)
    audio.addEventListener('playing', handlePlayingSync)
    audio.addEventListener('pause', handlePause)
    audio.addEventListener('emptied', handleEmptied)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('stalled', handleLoadStall)
    audio.addEventListener('suspend', handleLoadStall)

    // Диагностика: полная лента событий элемента. Обработчиков воспроизведения
    // здесь нет — только запись, — так что на поведение плеера это не влияет,
    // зато после бага на заблокированном экране видно, где именно порвалась
    // цепочка loadstart → progress → canplay → playing.
    const DIAG_EVENTS = [
      'loadstart', 'loadedmetadata', 'canplay', 'canplaythrough', 'playing',
      'pause', 'waiting', 'stalled', 'suspend', 'emptied', 'abort', 'ended',
      'error', 'seeking', 'seeked', 'ratechange',
    ]
    const logMediaEvent = (event) => diag(event.type, snapshotAudio(audio))
    DIAG_EVENTS.forEach((type) => audio.addEventListener(type, logMediaEvent))
    const logVisibility = () => diag('visibility', snapshotAudio(audio))
    document.addEventListener('visibilitychange', logVisibility)

    // playAdjacentNow стартует трек синхронно, а этот эффект переподписывается
    // только на следующем рендере — часть событий элемента к этому моменту уже
    // прошла. Приводим производное состояние к факту, иначе на играющем треке
    // виджет остаётся с 'paused', а длительность и позиция — от предыдущего.
    if (!audio.paused && audio.readyState >= audio.HAVE_CURRENT_DATA) {
      syncSystemPlaybackState('playing')
      setIsBuffering(false)
    }
    // Детектор зависания начинает отсчёт заново. Обычно это делает handleEmptied
    // по смене источника, но при подмене элемента (swapTo) ни emptied, ни
    // loadstart не стреляют: src на этом элементе выставили раньше, во время
    // прогрева. Без сброса свежий элемент судили бы по активности ПРЕДЫДУЩЕГО:
    // у докачанного трека progress перестаёт приходить задолго до конца, и через
    // NO_PROGRESS_STALL_MS isStalledStart() начинал бы давать true сразу после
    // подмены (currentTime у нового элемента как раз ноль) — вотчдог принял бы
    // нормальный старт за стойл и дёрнул kickStalled на живом треке.
    noteProgress()
    startupNudgedRef.current = false
    updateDuration()
    syncPositionState()

    return () => {
      unsubscribeRecovery?.()
      recovery?.dispose()
      DIAG_EVENTS.forEach((type) => audio.removeEventListener(type, logMediaEvent))
      document.removeEventListener('visibilitychange', logVisibility)
      clearInterval(watchdog)
      audio.removeEventListener('timeupdate', updateTime)
      audio.removeEventListener('progress', handleBufferProgress)
      audio.removeEventListener('loadstart', noteProgress)
      audio.removeEventListener('canplay', noteProgress)
      document.removeEventListener('visibilitychange', handleVisibility)
      audio.removeEventListener('loadedmetadata', updateDuration)
      audio.removeEventListener('durationchange', updateDuration)
      audio.removeEventListener('canplay', updateDuration)
      audio.removeEventListener('canplay', handleSourceCanPlay)
      audio.removeEventListener('waiting', handleWaiting)
      audio.removeEventListener('error', handleElementError)
      audio.removeEventListener('seeked', syncPositionState)
      audio.removeEventListener('ratechange', syncPositionState)
      audio.removeEventListener('playing', handlePlayingSync)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('emptied', handleEmptied)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('stalled', handleLoadStall)
      audio.removeEventListener('suspend', handleLoadStall)
    }
  }, [currentTrack?.id, setCurrentTime, setDuration, nextTrack, swapVersion])

  useEffect(() => {
    if (dbTrackId) {
      fetchLikedTracks().catch((error) => {
        console.error('Error checking liked status:', error)
      })
      fetchDislikedTracks().catch((error) => {
        console.error('Error checking disliked status:', error)
      })
    }
  }, [dbTrackId, fetchLikedTracks, fetchDislikedTracks])

  const offlineReady = useOfflineTracks((state) => state.ready)
  // Всегда отдаём URL непосредственно постоянному <audio>. Blob-источник не
  // имеет HTTP Range/Content-Range, поэтому iOS считает его неперематываемым и
  // отключает системную шкалу времени и часть remote-команд.
  useEffect(() => {
    const trackId = currentTrack?.id ?? null
    const url = resolveRawUrl(currentTrack)
    setAudioSource((previous) => {
      if (previous?.trackId === trackId) {
        if (sameStream(previous.retryOf, url)) return previous
        if (previous.url && !isOffline()) return previous
      }
      return { trackId, url }
    })
  }, [currentTrack, offlineReady])

  // src на <audio> ставим императивно и ТОЛЬКО при реальном изменении, а не
  // JSX-атрибутом. Причина: handleEnded и хендлеры системного виджета
  // выставляют src и зовут play() синхронно, в контексте жеста (ended /
  // media-key) — только такой play() мобильный браузер разрешает в фоне.
  // Если после этого React закоммитит src атрибутом (даже той же строкой),
  // спека перезапускает media load algorithm — уже стартовавший play()
  // абортируется, а повторный play() из эффекта идёт вне жеста →
  // NotAllowedError → трек «переключился», но молчит. Проверка на равенство
  // делает коммит того же src no-op'ом и не трогает живое воспроизведение.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    // После swapVersion audioRef уже указывает на новый слот, но audioSource
    // может ещё принадлежать предыдущему треку до следующего React-рендера.
    // В этот промежуточный момент ничего не трогаем: swapTo уже выставил
    // правильный URL и начал play() в исходном событии skip/ended.
    if (!audioSource || audioSource.trackId !== (currentTrack?.id ?? null)) return
    if (!audioSource.url) {
      if (audio.src) {
        audio.removeAttribute('src')
        audio.load()
      }
      return
    }
    const abs = new URL(audioSource.url, window.location.href).href
    // Отличие только в ?quality — тот же трек, собранный после смены вердикта
    // качества (см. sameStream). Играющий элемент не трогаем: новое качество
    // подхватит следующий трек.
    const srcChanged = audio.src !== abs && !sameStream(audio.src, abs)
    if (srcChanged) {
      cancelAudioRetry(audioRetryRef)
      // Активный элемент начинает загрузку с нуля — handoff прошлой подмены
      // (если он ещё идёт) больше не про этот элемент, см. dropHandoff.
      dropHandoff()
      const startedAt = performance.now()
      audio.src = abs
      loadStartedAtRef.current = performance.now()
      swappedTrackIdRef.current = null
      // iOS Safari: explicit load() is required to start downloading.
      // Without it, iOS may not begin fetching the audio data.
      if (isIOS) audio.load()
      noteSpan('аудио: загрузка без прогрева (src + load)', performance.now() - startedAt)
    }
    // Восстановленная после выгрузки PWA позиция (services/playerPersist).
    // Только для локальных файлов: перемотка свежего потока внешнего трека
    // (Opus/WebM от yt-dlp без индекса) в WebKit залипает в seeking — см.
    // kickStalled. Внешний трек начнётся сначала.
    const restoreAt = srcChanged ? takeRestorePosition(currentTrack?.id) : 0
    if (restoreAt > 0 && !EXTERNAL_SOURCES.includes(currentTrack?.source)) {
      const apply = () => {
        try {
          audio.currentTime = restoreAt
          setCurrentTime(restoreAt)
        } catch {
          /* элемент сменил источник — позиция уже не актуальна */
        }
      }
      if (audio.readyState >= audio.HAVE_METADATA) apply()
      else audio.addEventListener('loadedmetadata', apply, { once: true })
    }
    if (usePlayerStore.getState().isPlaying && audio.paused) {
      playWithDiag(audio, 'effect:srcChanged')
    }
    // После swapTo новый слот уже получил правильный URL из preload(). Не
    // запускаем этот эффект повторно только из-за swapVersion: состояние React
    // в этот момент ещё может содержать URL предыдущего трека.
  }, [audioSource, currentTrack?.id])

  // Пере-объявление системе «сейчас играет вот этот элемент».
  //
  // Зачем. Кнопка на виджете iOS питается НЕ нашим mediaSession.playbackState —
  // WebKit публикует Now Playing по собственным переходам media-элементов
  // (начал играть / встал на паузу), а playbackState для него в лучшем случае
  // подсказка. Отсюда и остаточная поломка после разведения подмены во времени:
  // новый элемент запел в t, а в t+~170 мс мы глушим прежний (finishSwap) и мост
  // (releaseSession) — и ПОСЛЕДНИМ переходом, который увидела система, оказался
  // pause чужого элемента. Звук идёт, шкала едет (её двигает наш setPositionState
  // на каждом timeupdate, он работает и в фоне), а кнопка застревает на ▶.
  // Прежний код на это отвечал только `playbackState = 'playing'` — и, как видно
  // на устройстве, безрезультатно.
  //
  // Лечится повторным play() на уже играющем элементе. По спеке это почти no-op:
  // при paused === false play() лишь резолвит промис, ни событий, ни перезапуска
  // загрузки, ни сброса позиции. Но WebKit проходит через ту же точку, где
  // обновляет Now Playing, и публикует уже НАШ элемент со ставкой «играет».
  // Звать строго ПОСЛЕ глушения соседей: иначе последним переходом снова
  // окажется их pause.
  const reassertNowPlaying = (el, where) => {
    // Молчащий элемент пере-объявлять нечего: если он на паузе, честное 'paused'
    // на виджете — правда, а play() тут запустил бы звук, которого не просили.
    if (!el || el.paused) return
    if (!usePlayerStore.getState().isPlaying) return
    playWithDiag(el, where)
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.playbackState = 'playing'
    const mediaDuration = resolveTrackDuration(el, usePlayerStore.getState().currentTrack)
    if (!navigator.mediaSession.setPositionState || !(mediaDuration > 0)) return
    try {
      navigator.mediaSession.setPositionState({
        duration: mediaDuration,
        position: Math.min(Math.max(el.currentTime, 0), mediaDuration),
        playbackRate: el.playbackRate || 1,
      })
    } catch {
      /* значения вне диапазона — пропускаем */
    }
  }

  // Синхронный (в контексте текущего жеста/события) старт соседнего трека
  // очереди прямо на <audio>-элементе — общий путь для естественного конца
  // трека (ended) и кнопок next/prev системного виджета. Store после этого
  // обновляется отдельно вызывающей стороной; эффект src выше увидит тот же
  // URL и ничего не перезапустит.
  //
  // Быстрый путь — подмена элемента (engine.swapTo): если движок заранее
  // догрузил этот трек во второй <audio>, играть можно немедленно, без
  // обращения к сети. Именно это чинит фон: в скрытой вкладке / на
  // заблокированном экране нам больше не нужно ни load(), ни успешная загрузка
  // нового потока — только play() на уже тёплом элементе.
  //
  // Медленный путь (буфера нет) в браузере разрешён только на видимом экране. В фоне он
  // даёт ровно тот отказ, ради которого всё это писалось: iOS принимает play()
  // и рапортует системе «играем», но поток не начинает грузиться — на экране
  // блокировки идёт время (ОС экстраполирует его из setPositionState), а звука
  // нет. Молчаливое «играет» хуже, чем не переключиться вовсе: очередь уезжает
  // вперёд, трек считается прослушанным, и вернуть звук можно только руками.
  // Поэтому в фоне браузера вместо старта с нуля запускаем прогрев и отвечаем
  // «не смог». В Android APK WebView разрешает play() без жеста, а сервис
  // защищает загрузку от сна: отсутствие прогрева не должно останавливать очередь.
  //
  // Возвращает true, если воспроизведение действительно начато.
  const playAdjacentNow = (offset) => {
    // В скрытой вкладке updateTime не пишет позицию в store, а телеметрия
    // ухода с трека (_recordSkipIfNeeded, _recordListenProgress, played_ms)
    // читает именно её. Без сверки доигранный с погашенным экраном трек
    // уходил скипом с позицией на момент гашения. Сверяем до swapTo: пока
    // активен элемент уходящего трека.
    if (document.hidden) {
      const time = engine.getActive()?.currentTime
      if (Number.isFinite(time)) setCurrentTime(time)
    }
    const next = usePlayerStore.getState().getNextTrack(offset)
    if (!next) return false
    const url = resolveRawUrl(next, EXTERNAL_SOURCES.includes(next.source))
    if (!url) return false

    const primed = engine.swapTo(url)
    if (primed) {
      pendingAdvanceRef.current = false
      swappedTrackIdRef.current = next.id
      primed.volume = usePlayerStore.getState().volume
      diag('swap:primed', { offset, ...snapshotAudio(primed) })
      // Старый элемент отпускаем не здесь, а по факту того, что новый реально
      // запел. Это вторая итерация исправления, и первая была неверной: я
      // считал, что достаточно вызвать play() нового ДО pause() старого в одном
      // тике — «намерение играть регистрируется синхронно». Лог с устройства
      // это опроверг: play:call 55.484 → swap:finish 55.492 → playing 55.651,
      // то есть между вызовом и реальным стартом ~170 мс, и всё это окно не
      // играл никто. WebKit за него терял Now Playing — звук шёл из нового
      // элемента, а виджет показывал состояние брошенного: ▶ поверх играющего
      // трека и мёртвая шкала перемотки.
      //
      // Перекрытие на iOS слышно (volume у media-элемента там только для
      // чтения, см. swapTo) — доли секунды двух треков сразу. Размен
      // сознательный: muted вместо volume вернул бы поломку, потому что
      // приглушённый элемент iOS владельцем сессии не считает.
      //
      // `playing` в фоне WebKit иногда теряется, а setTimeout скрытой страницы
      // троттлится вплоть до десятков секунд. Поэтому отпускаем предыдущий по
      // любому доказательству старта: playing либо продвижению currentTime.
      // Таймер остаётся последней страховкой.
      //
      // Отпускание разделено надвое. releaseNow — только освобождение (глушим
      // прежний элемент и мост). releasePrevious — то же плюс пере-объявление
      // «играю» на новом: оно уместно ровно там, где новый элемент реально
      // запел. Проверка мёртвого конвейера зовёт releaseNow напрямую — ей
      // переобъявлять нечего, там как раз пауза правдива.
      const startedAt = primed.currentTime
      let released = false
      let releaseTimer = null
      const releaseOnProgress = () => {
        if (primed.currentTime > startedAt) releasePrevious()
      }
      const releaseNow = () => {
        if (released) return false
        released = true
        primed.removeEventListener('playing', releasePrevious)
        primed.removeEventListener('timeupdate', releaseOnProgress)
        clearTimeout(releaseTimer)
        if (swapReleaseTimerRef.current === releaseTimer) {
          swapReleaseTimerRef.current = null
        }
        if (swapReleaseNowRef.current === releaseNow) {
          swapReleaseNowRef.current = null
        }
        engine.finishSwap(primed)
        engine.releaseSession()
        return true
      }
      const releasePrevious = () => {
        if (!releaseNow()) return
        // finishSwap и releaseSession — это pause() на ЧУЖИХ элементах, и для
        // системы они выглядят как «воспроизведение остановилось»: виджет уходит
        // в ▶ поверх честно звучащего трека (шкала при этом живая — её кормит
        // наш setPositionState). Возвращаем правду последним переходом.
        //
        // Когда приложение на экране — с отсрочкой: синхронная часть этого
        // play() (WebKit публикует Now Playing) на iPhone занимала 76 мс и
        // попадала ровно в анимацию смены трека (замер utils/frameMeter).
        // Экран блокировки в это время никто не видит, а неверная ▶ на нём
        // живёт лишь эту отсрочку. В фоне — сразу: там виджет как раз на виду.
        if (document.hidden) {
          reassertNowPlaying(primed, 'swap:reassertPlay')
          return
        }
        clearTimeout(reassertTimerRef.current)
        reassertTimerRef.current = setTimeout(() => {
          reassertTimerRef.current = null
          if (engine.getActive() === primed) reassertNowPlaying(primed, 'swap:reassertPlay')
        }, REASSERT_DEFER_MS)
      }
      primed.addEventListener('playing', releasePrevious)
      primed.addEventListener('timeupdate', releaseOnProgress)
      clearTimeout(swapReleaseTimerRef.current)
      releaseTimer = setTimeout(releasePrevious, engine.SWAP_RELEASE_MAX_MS)
      swapReleaseTimerRef.current = releaseTimer
      swapReleaseNowRef.current = releaseNow
      playWithDiag(primed, `swap:${offset > 0 ? 'next' : 'prev'}:primed`)
      verifySwapStarted(primed)
      return true
    }

    if (document.hidden && !isAndroidApp()) {
      diag('swap:refused:bg', { offset })
      // Отказ не должен быть тупиком: заряжаем элемент прямо сейчас, чтобы
      // следующая попытка (авто по onIdleReady либо повторное нажатие) прошла
      // уже быстрым путём. Отметку отложенного перехода при отказе НЕ снимаем —
      // иначе доигрывать по готовности буфера было бы некому.
      engine.preload(url)
      return false
    }

    if (!audioRef.current) return false
    pendingAdvanceRef.current = false
    dropHandoff()
    const loading = engine.takeLoading(url)
    const audio = loading || audioRef.current
    // Переход на ещё грузящийся элемент тоже ждёт данных. В телеметрии
    // готовым swap остаётся только старт с HAVE_FUTURE_DATA.
    diag('swap:start', { offset, reused: Boolean(loading), ...snapshotAudio(audio) })
    loadStartedAtRef.current = performance.now()
    swappedTrackIdRef.current = null
    if (!loading) {
      audio.src = url
      audio.load()
    }
    playWithDiag(audio, `swap:${offset > 0 ? 'next' : 'prev'}`)
    // Мост держал сессию, пока элемент перезагружался с нуля, и отпускаем мы его
    // только теперь — по той же причине, что и выше: любой промежуток без
    // играющего элемента iOS считает концом воспроизведения.
    engine.releaseSession()
    return true
  }

  // Досрочное завершение handoff: глушим предыдущий элемент прямо сейчас.
  //
  // Handoff держит прежний трек звучащим, пока новый не запоёт (см.
  // playAdjacentNow). На iOS volume только для чтения, так что это окно СЛЫШНО.
  // Пока новый стартует за доли секунды — незаметно. Но если активный элемент
  // тут же перезагружают с нуля (второй скип подряд, фуллскрин, ретрай) или
  // ставят на паузу, 'playing' не приходит, и прежний трек играл дальше до
  // проверки/страховочного таймера (2.5–3 с), а в фоне — до reconcile. Для
  // пользователя это «трек резко скакнул на прошлый».
  const dropHandoff = () => {
    clearTimeout(swapVerifyTimerRef.current)
    swapReleaseNowRef.current?.()
    engine.finishSwap()
  }

  // Проверка, что подменённый элемент реально поехал. Событие 'playing' тут не
  // доказательство: на устройстве оно приходило вместе с play:ok на элементе,
  // у которого currentTime потом десять секунд стоял на нуле. Media Session при
  // этом показывала «играю», ОС крутила часы, экстраполируя позицию, — и именно
  // так выглядит жалоба «время идёт, звука нет».
  //
  // Молчащий плеер сам по себе мы отсюда починить не можем (в фоне на iOS
  // легальных ходов не осталось), но врать системе перестаём: честный 'paused'
  // возвращает на экране блокировки рабочую ▶, а её нажатие — уже жест, в
  // котором разрешено всё.
  const verifySwapStarted = (el) => {
    const startedAt = el.currentTime
    clearTimeout(swapVerifyTimerRef.current)
    swapVerifyTimerRef.current = setTimeout(() => {
      if (engine.getActive() !== el) return
      if (!usePlayerStore.getState().isPlaying) return
      if (el.currentTime > startedAt) {
        // Трек поехал. Заодно перепроверяем, что виджет это отражает: событие
        // 'playing' могло прийти на элемент раньше, чем эффект успел навесить на
        // него слушатели (после подмены между play() и ре-рендером бывает
        // несколько десятков миллисекунд), и тогда 'playing' некому было
        // поймать — на экране блокировки осталась бы ▶ поверх звучащего трека,
        // а с ней и мёртвая шкала перемотки: iOS рисует её только под активное
        // воспроизведение и только по свежему setPositionState.
        //
        // Пере-объявляем через reassertNowPlaying, а не одним playbackState:
        // на iOS кнопку виджета двигают переходы самого элемента, и голый
        // playbackState её не переубеждает (см. комментарий у хелпера). Это
        // вторая линия обороны на случай, если 'playing' не пришло вовсе и
        // reassert из releasePrevious не отработал.
        diag('swap:reassert', snapshotAudio(el))
        reassertNowPlaying(el, 'swap:verify:reassertPlay')
        return
      }
      diag('swap:deadPipeline', snapshotAudio(el))
      // Подмена не поехала — отпускаем предыдущий элемент прямо сейчас и снимаем
      // страховочный таймер: он выстрелил бы позже этой проверки и переобъявил
      // «играю» поверх паузы, которую мы ставим ниже.
      swapReleaseNowRef.current?.()
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'paused'
      }
    }, SWAP_VERIFY_MS)
  }

  // Отложенный переход: трек доиграл в фоне, а следующий ещё не загрузился.
  // Очередь при этом НЕ двигаем — иначе виджет показал бы следующий трек, под
  // который нечего играть (ровно симптом «время идёт, звука нет»). Элемент по
  // событию ended сам встаёт на паузу, виджет показывает рабочую ▶, а переход
  // доигрывается автоматически, как только движок догрузит буфер.
  //
  // Возвращает true, если переход состоялся.
  resumeDeferredRef.current = () => {
    if (!pendingAdvanceRef.current) return false
    const offset = deferredOffsetRef.current
    diag('deferred:resume', { offset })
    if (!playAdjacentNow(offset)) return false
    usePlayerStore.getState().advanceBy(offset, 'ended')
    return true
  }

  // Начало отложенного перехода: держим сессию тишиной и засекаем время —
  // мост не должен играть вечно (см. DEFERRED_BRIDGE_MAX_MS).
  const startDeferred = () => {
    pendingAdvanceRef.current = true
    deferredOffsetRef.current = 1
    deferredSinceRef.current = Date.now()
    deferredGaveUpRef.current = false
    engine.holdSession()
  }

  // Заряжает трек, на который целится отложенный переход, пропуская
  // незагружаемые (engine.hasFailed). Не дальше DEFERRED_MAX_OFFSET: подряд
  // несколько битых треков — скорее нет сети, чем битые треки.
  const primeDeferred = () => {
    while (deferredOffsetRef.current <= DEFERRED_MAX_OFFSET) {
      const url = nextTrackUrl(deferredOffsetRef.current)
      if (!url) break
      if (!engine.hasFailed(url)) {
        if (engine.isReady(url) && resumeDeferredRef.current?.()) return
        diag('deferred:prime', { offset: deferredOffsetRef.current })
        engine.preload(url)
        return
      }
      deferredOffsetRef.current += 1
    }
    giveUpDeferred('noPlayable')
  }
  primeDeferredRef.current = primeDeferred

  // Сдаёмся: отпускаем мост и честно показываем паузу — на виджете появится
  // рабочая ▶. Отметку перехода не снимаем: возврат на экран (handleVisibility)
  // или догрузившийся буфер ещё могут его доиграть.
  const giveUpDeferred = (reason) => {
    if (deferredGaveUpRef.current) return
    deferredGaveUpRef.current = true
    diag('deferred:giveUp', { reason, offset: deferredOffsetRef.current })
    engine.releaseSession()
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'paused'
    }
  }
  giveUpDeferredRef.current = giveUpDeferred

  // Дотягиваем страницы плейлиста или рекомендации после его окончания
  // и доигрываем переход, сохраняя аудиосессию во время запроса.
  //
  // Быстрый путь (буфер следующего уже заряжен) здесь невозможен по построению:
  // трека в очереди не было, а значит и греть было нечего. Поэтому после
  // приезда хвоста играем обычным путём — на видимом экране он и стартует
  // загрузку. В фоне playAdjacentNow откажет и запустит прогрев, а доигрывание
  // случится по onIdleReady, как и при любом другом отложенном переходе.
  const resumeAfterQueueExtend = async () => {
    // Трек, с которого уходим. Запрос асинхронный, и за время его полёта
    // очередь могла уехать сама: тот же хвост ждёт кнопка «вперёд» (оба вызова
    // получают ОДИН промис догрузки и проснутся вместе). Без этой отметки оба
    // двинули бы очередь, и переход промотал бы два трека вместо одного.
    const fromId = usePlayerStore.getState().currentTrack?.id
    const fromContext = usePlayerStore.getState().playContext
    let grew = await usePlayerStore.getState().extendPlaybackQueueIfNeeded(true)
    // null — запрос упал (сеть пропала на ходу), а не плейлист кончился.
    // Раньше это читалось как конец, и музыка вставала посреди плейлиста.
    // Повторяем с паузами, пока мост держит сессию.
    for (const delay of QUEUE_EXTEND_RETRY_MS) {
      if (grew !== null || !pendingAdvanceRef.current) break
      diag('queueExtend:retry', { delay })
      await new Promise((resolve) => setTimeout(resolve, delay))
      if (!pendingAdvanceRef.current || usePlayerStore.getState().currentTrack?.id !== fromId ||
          usePlayerStore.getState().playContext !== fromContext) break
      grew = await usePlayerStore.getState().extendPlaybackQueueIfNeeded(true)
    }
    // Пока летел запрос, пользователь мог нажать паузу или включить другой
    // трек — тогда доигрывать этот переход уже нельзя.
    if (!pendingAdvanceRef.current) return
    if (!usePlayerStore.getState().isPlaying) {
      pendingAdvanceRef.current = false
      engine.releaseSession()
      return
    }
    if (usePlayerStore.getState().currentTrack?.id !== fromId ||
        usePlayerStore.getState().playContext !== fromContext) {
      // Очередь уже уехала без нас: переход состоялся другим путём. Снимаем
      // отметку и мост — держать сессию тишиной больше незачем.
      diag('queueExtend:superseded', {})
      pendingAdvanceRef.current = false
      engine.releaseSession()
      return
    }
    if (!grew || !usePlayerStore.getState().getNextTrack()) {
      // Доступных треков нет или сеть так и не вернулась.
      // Отпускаем сессию и честно встаём на паузу, иначе тишина моста играла
      // бы вечно.
      diag(grew === null ? 'queueExtend:failed' : 'queueExtend:empty', {})
      pendingAdvanceRef.current = false
      engine.releaseSession()
      nextTrack('ended')
      return
    }
    diag('queueExtend:resume', {})
    if (playAdjacentNow(1)) {
      nextTrack('ended')
      return
    }
    // Старт отказал (фон без буфера) — переход остаётся отложенным и доиграется
    // по onIdleReady. Чтобы этому событию было откуда взяться, заряжаем движок:
    // playAdjacentNow делает это сам только на фоновой ветке, а здесь отказ мог
    // прийти и по другой причине.
    prefetchNext()
    const url = nextTrackUrl(1)
    if (url) engine.preload(url)
  }

  // Reload audio when track changes
  useEffect(() => {
    cancelAudioRetry(audioRetryRef)
    retryCountRef.current = 0
    startupNudgedRef.current = false
    setIsBuffering(false)
    const audio = audioRef.current
    if (!audio || !currentTrack) return

    // Трек сменился — отложенный переход (если он был) больше не актуален:
    // он относился к предыдущей позиции в очереди. Вместе с ним отпускаем и
    // мост аудиосессии, иначе тишина осталась бы играть вечно.
    pendingAdvanceRef.current = false
    endSoftPause(softPausedElRef, { pause: false })
    engine.releaseSession()

    // Очередь могла перестроиться (пользователь выбрал другой список/трек), и
    // заряженный в движке трек больше не следующий. Такой прогрев не только
    // бесполезен — он продолжает качать байты и отбирает полосу у того, что
    // сейчас играет.
    engine.clearStalePreload(nextTrackUrl(1))

    // Сам load() тут не нужен: смена src (через audioSource, см. эффект выше)
    // уже запускает алгоритм загрузки ресурса сама по себе — явный load()
    // здесь означал повторную полную загрузку того же потока (раньше element
    // ещё и пересоздавался целиком из-за key={currentTrack?.id}, отсюда и
    // третий "дубль" запроса). Громкость на persistent-элементе не сбрасывается
    // сама, но выставляем явно для надёжности.
    audio.volume = usePlayerStore.getState().volume
    setCurrentTime(0)
    // Длительность берём сразу из трека (в БД она точнее оценки браузера).
    // Прежнее обнуление оставляло окно, в котором duration === 0 — а на нулевой
    // длительности перемотка умножает позицию на ноль и прыгает в самое начало.
    setDuration(resolveTrackDuration(audio, currentTrack))

  }, [currentTrack?.id, setCurrentTime, setDuration])

  // Отменяем висящий ретрай при размонтировании.
  useEffect(() => {
    return () => {
      cancelAudioRetry(audioRetryRef)
      clearTimeout(swapVerifyTimerRef.current)
      clearTimeout(swapReleaseTimerRef.current)
      clearTimeout(heavyCoverTimerRef.current)
    }
  }, [])

  // Смена выбранного качества потока (utils/streamQuality — реакция на канал).
  // Само качество вшивается в URL при сборке (см. resolveRawUrl), поэтому здесь
  // нужно одно: выкинуть уже заряженный прогрев — он набран в прежнем качестве
  // и на узком канале продолжает тянуть байты, которые никто не услышит (ровно
  // та причина, по которой существует clearStalePreload).
  //
  // Активный трек не трогаем сознательно: на iOS load() вне жеста рвёт
  // аудиосессию и виджет на экране блокировки (см. audioEngine), а низкий
  // вариант к тому же собирается на бэкенде при первом запросе — перезагрузка
  // посреди трека дала бы тишину вместо экономии. Новое качество подхватит
  // следующий трек.
  useEffect(
    () =>
      subscribeQuality(() => {
        engine.clearStalePreload(nextTrackUrl(1))
      }),
    []
  )

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentTrack) return

    // См. isLive в эффекте выше: подменённый элемент не должен продолжать
    // управлять воспроизведением. Здесь это особенно важно — handleCanPlay
    // зовёт play(), и на освобождаемом элементе он запустил бы второй звук
    // поверх только что начавшегося трека.
    const isLive = () => engine.getActive() === audio

    const handleLoad = () => {
      if (!isLive()) return
      setDuration(resolveTrackDuration(audio, currentTrack))
    }

    const handleCanPlay = () => {
      if (!isLive()) return
      if (usePlayerStore.getState().isPlaying && audio.paused) {
        playWithDiag(audio, 'canplay')
      }
    }

    const handleError = (e) => {
      console.error('Audio error:', e)
      console.error('Audio error code:', audio.error?.code)
      console.error('Audio error message:', audio.error?.message)
      console.error('Audio src:', audio.src)
      console.error('Current track:', currentTrack)
    }

    audio.addEventListener('loadedmetadata', handleLoad)
    audio.addEventListener('canplay', handleCanPlay)
    audio.addEventListener('error', handleError)

    if (isPlaying) {
      // play() вызываем СРАЗУ, не дожидаясь canplay и без проверки readyState.
      // Раньше при смене трека readyState сбрасывался в 0, ветка с
      // readyState >= 2 не срабатывала, и старт целиком зависел от события
      // canplay. Но в ФОНОВОЙ вкладке браузер откладывает загрузку медиа
      // до явного play() — canplay без него не наступал, и перелистывание
      // трека из системного виджета зависало (взаимная блокировка:
      // play ждал canplay, canplay ждал play). Немедленный play() форсирует
      // загрузку и сам стартует, как только данные готовы (промис висит
      // до готовности). AbortError гасим: он означает штатное прерывание
      // висящего play() новой сменой src (быстрое перелистывание треков),
      // а handleCanPlay выше остаётся страховкой и повторит попытку.
      //
      // После длительной паузы браузер может вытеснить буфер аудио
      // (readyStateHAVE_ENOUGH_DATA). В этом случае play() молча не
      // воспроизводит — нужен явный load() для повторной загрузки данных.
      //
      // Но ТОЛЬКО если элемент действительно простаивает (см. needsFreshLoad).
      // Прежняя проверка `readyState < HAVE_CURRENT_DATA` срабатывала и на
      // абсолютно здоровой, только что начатой загрузке: playAdjacentNow()
      // (ended / кнопки виджета) стартует новый src синхронно в жестовом
      // контексте, а этот эффект прилетает следом, через микротаск, и видит
      // readyState === 0. Вызванный тут load() рвал летящий запрос, а
      // следующий за ним play() шёл уже вне жеста — в фоне iOS его
      // блокировал. Итог: трек «переключился» (обложка, длительность,
      // тикающие часы на экране блокировки), но не звучит. Именно этот путь
      // отрабатывает при каждом переходе на треке с заблокированным экраном.
      if (needsFreshLoad(audio)) {
        audio.load()
      }
      // Элемент уже стартовал (paused === false) — повторный play() ничего не
      // добавляет: он вернёт тот же висящий промис. Зависший старт лечит
      // вотчдог/kickStalled, а не ещё один play().
      if (audio.paused) {
        // AbortError — штатное прерывание play() новой сменой src (быстрое
        // перелистывание). NotAllowedError — браузер заблокировал play() из-за
        // autoplay-политики (мобильный фон / отсутствие жеста); handleCanPlay
        // или handleVisibility повторят попытку позже. Оба исхода теперь видны
        // в диагностическом логе (см. playerDiag).
        playWithDiag(audio, 'effect:isPlaying')
      }
    } else {
      cancelAudioRetry(audioRetryRef)
      setIsBuffering(false)
      // Мягкую паузу (см. handlers.pause) настоящей не заменяем.
      if (softPausedElRef.current !== audio) audio.pause()
      // Пауза из интерфейса — такой же явный отказ, как ⏸ на виджете (см.
      // handlers.pause): глушим недоигравший handoff, снимаем отложенный переход
      // и мост тишины. Иначе догрузившийся буфер (onIdleReady) или возврат на
      // экран (handleVisibility) сами запускали следующий трек поверх паузы.
      dropHandoff()
      engine.pauseInactive()
      pendingAdvanceRef.current = false
      if (softPausedElRef.current !== audio) engine.releaseSession()
    }

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoad)
      audio.removeEventListener('canplay', handleCanPlay)
      audio.removeEventListener('error', handleError)
    }
  }, [isPlaying, currentTrack, setDuration, swapVersion])

  // Прогреваем следующие треки, дотягиваем страницы подборки и заранее
  // готовим поток у её конца.
  useEffect(() => {
    if (!currentTrack) return
    // Сам текущий трек обычно уже прогрет (клик, порция потока, прогрев
    // «следующего») — повтор отсекает дедуп. Нужен восстановленному после
    // перезапуска PWA: он стоит на паузе, и первый ▶ иначе шёл холодным путём.
    usePlayerStore.getState().prefetchTracks([currentTrack], 1)
    prefetchNext()
    // То же для плейлиста, загруженного постранично: хвост очереди дотягиваем
    // заранее, за несколько треков до конца загруженного (см. queuePager).
    // Именно этот вызов и убирает паузу на границе страницы — к моменту
    // перехода следующий трек уже в очереди и прогрет, а аварийный путь в
    // handleEnded остаётся только на случай упавшего запроса.
    usePlayerStore.getState().extendPlaybackQueueIfNeeded()
  }, [currentTrack?.id, prefetchNext])

  // Запись play — не на старте, а по достижении порога реального прослушивания
  // (см. PLAY_RECORD_RATIO). Вызывается из timeupdate-листенера (а НЕ из
  // эффекта с зависимостью от currentTime) — благодаря этому Player больше
  // не подписан на currentTime и не перерисовывается 4 раза/сек.
  // Состояние читаем императивно из store и самого <audio>; guard по ref
  // гарантирует одну запись на трек.
  const maybeRecordPlay = (audio, played) => {
    const state = usePlayerStore.getState()
    if (state.guestMode) return
    const track = state.currentTrack
    if (!state.isPlaying || !track) return
    const dbId = getTrackDbId(track)
    const external = EXTERNAL_SOURCES.includes(track.source)
    if (dbId === null && !external) return
    const dur = audio.duration
    const listenedEnough =
      played >= PLAY_RECORD_MIN_SEC ||
      (Number.isFinite(dur) && dur > 0 && played / dur >= PLAY_RECORD_RATIO)
    if (!listenedEnough) return
    // Стабильный ключ: у внешних трек id меняется после материализации.
    const playKey = track.external_id ?? track.id
    if (lastRecordedTrackIdRef.current === playKey) return
    lastRecordedTrackIdRef.current = playKey
    postRecommendationEvent(track, 'play', Math.max(0, Math.min(1, played / (dur || track.duration || 1))), {
      played_ms: Math.round(played * 1000), measurement: 'played_ranges_v1',
    })
    invalidateFlowPreload()
    ;(async () => {
      try {
        const id = dbId ?? (await state.materializeCurrentTrack())
        if (id) await api.post(`/tracks/${id}/play`)
      } catch (error) {
        console.error('Error recording play:', error)
      }
    })()
  }

  // In Flow the currently selected item is the visible recommendation. A
  // server delivery alone is not an impression: confirm it only when the
  // player actually switches to that track.
  useEffect(() => {
    if (!currentTrack?.recommendation_id || (currentTrack.recommendation_surface !== 'flow' && currentTrack.recommendation_surface !== 'track_flow')) return
    const key = `${currentTrack.recommendation_id}:${currentTrack.recommendation_position}:${currentTrack.id}`
    if (recommendationImpressionRef.current === key) return
    recommendationImpressionRef.current = key
    recordRecommendationImpression(currentTrack, { trigger: 'current_track' })
  }, [
    currentTrack?.id,
    currentTrack?.recommendation_id,
    currentTrack?.recommendation_position,
    currentTrack?.recommendation_surface,
  ])

  // Громкость — на оба элемента движка: после подмены новый активный должен
  // играть так же громко, как предыдущий (иначе трек «начинается тише»).
  useEffect(() => {
    engine.setVolume(volume)
  }, [volume])

  // Перемотка, инициированная из полноэкранного плеера (у него нет доступа к
  // <audio>). Запрос привязан к треку: если пользователь успел нажать skip,
  // старую перемотку нельзя применять прямо перед загрузкой нового src — у
  // потоковых источников это оставляет media element в состоянии seeking.
  useEffect(() => {
    if (!seekRequest) return
    const audio = audioRef.current
    if (
      seekRequest.trackId === currentTrack?.id &&
      audio &&
      !isNaN(seekRequest.time)
    ) {
      diag('seek', {
        from: seekRequest.from,
        to: Math.round(seekRequest.time * 10) / 10,
      })
      audio.currentTime = seekRequest.time
    }
    clearSeekRequest(seekRequest.id)
  }, [seekRequest, currentTrack?.id, clearSeekRequest])

  // Media Session API — инфо о треке в системном виджете проигрывания (экран
  // блокировки, шторка, медиаклавиши). Метаданные обновляем при смене трека.
  // setPositionState вызываем здесь же — iOS требует его ДО начала воспроизведения,
  // иначе виджет на экране блокировки не появляется.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    if (!currentTrack) {
      navigator.mediaSession.metadata = null
      navigator.mediaSession.playbackState = 'none'
      try {
        navigator.mediaSession.setPositionState()
      } catch {
        /* Не все реализации поддерживают очистку позиции без аргументов. */
      }
      return
    }
    // До первого звука — мелкая обложка: она уже в кэше (та же, что у
    // мини-плеера и строк списков) и не отбирает канал у старта трека. После —
    // полная; на узком канале — средняя (card), полная там не окупается.
    const artworkSize = !heavyCoverAllowed ? 'thumb' : isLowQuality() ? 'card' : 'full'
    const artwork = resolveCoverUrl(currentTrack.cover_url, artworkSize)
    const artworkUrl = artwork
      ? new URL(artwork, window.location.origin).href
      : new URL(defaultCover, window.location.origin).href

    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: currentTrack.title || 'Неизвестный трек',
      artist: currentTrack.artist || '',
      album: currentTrack.album || '',
      // WebKit стабильнее принимает одно изображение, чем несколько записей
      // с одним и тем же URL, но разными заявленными размерами.
      artwork: [{ src: artworkUrl }],
    })

    // setPositionState при смене трека: длительность берём из БД (точная),
    // позиция = 0 (трек только что начался). iOS/Android используют это для
    // шкалы времени на экране блокировки — без него виджет может не появиться.
    //
    // Фолбэк на длительность самого элемента обязателен: у внешних треков
    // (ytmusic/soundcloud) в БД её может не быть вовсе, и прежний код тогда
    // не звал setPositionState совсем — а без позиции iOS шкалу не рисует и
    // перематывать не даёт. resolveTrackDuration знает оба источника и
    // предпочитает точный.
    const mediaDuration = resolveTrackDuration(audioRef.current, currentTrack)
    if (Number.isFinite(mediaDuration) && mediaDuration > 0) {
      try {
        navigator.mediaSession.setPositionState({
          duration: mediaDuration,
          position: Math.min(Math.max(audioRef.current?.currentTime || 0, 0), mediaDuration),
          playbackRate: 1,
        })
      } catch {
        /* noop — не все браузеры поддерживают */
      }
    }
  }, [
    currentTrack?.id,
    currentTrack?.title,
    currentTrack?.artist,
    currentTrack?.album,
    currentTrack?.cover_url,
    currentTrack?.duration,
    isExternalTrack,
    heavyCoverAllowed,
  ])

  // Обработчики кнопок системного виджета. Регистрируем один раз.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    const syncPositionState = (audio) => {
      const mediaDuration = resolveTrackDuration(audio, usePlayerStore.getState().currentTrack)
        || Number(usePlayerStore.getState().duration)
      if (!ms.setPositionState || !Number.isFinite(mediaDuration) || mediaDuration <= 0) return
      try {
        ms.setPositionState({
          duration: mediaDuration,
          position: Math.min(Math.max(audio.currentTime, 0), mediaDuration),
          playbackRate: audio.playbackRate || 1,
        })
      } catch {
        /* iOS может отклонить позицию во время смены источника */
      }
    }
    // ⏭/⏮ из мягкой паузы: переход идёт фоновым путём (элемент для системы
    // всё ещё играет), и после него играем дальше, а не стоим на паузе.
    const leaveSoftPauseForSkip = () => {
      if (!endSoftPause(softPausedElRef, { pause: false })) return
      if (!usePlayerStore.getState().isPlaying) togglePlayPause()
    }
    const handlers = {
      play: async () => {
        const state = usePlayerStore.getState()
        state.recordPlayClick('resume', { track: state.currentTrack, source: state.source, via: 'media_session', queueLength: state.queue.length })
        const audio = audioRef.current
        if (!audio) return
        if (softPausedElRef.current) {
          const same = softPausedElRef.current === audio
          endSoftPause(softPausedElRef, { pause: !same })
          if (same) {
            diag('widget:play:soft', snapshotAudio(audio))
            if (!usePlayerStore.getState().isPlaying) togglePlayPause()
            // Now Playing вернулся треку (endSoftPause → releaseSession), а
            // здесь объявляем «играю» с точной позицией — без этого виджет
            // остался бы на паузе моста поверх звука.
            reassertNowPlaying(audio, 'soft:reassertPlay')
            const startedAt = audio.currentTime
            setTimeout(() => {
              diag(audio.currentTime > startedAt ? 'widget:play:moving' : 'widget:play:frozen', snapshotAudio(audio))
            }, 2000)
            return
          }
        }
        // Отложенный переход (трек кончился в фоне, следующий не был загружен):
        // нажатие ▶ — самый явный запрос «продолжай». Играем следующий, если
        // его буфер уже доехал. Если ещё нет — не стартуем с нуля (в фоне это
        // и даёт «время идёт, звука нет»), а доводим прогрев: доигрывание
        // случится автоматически по onIdleReady.
        if (pendingAdvanceRef.current) {
          diag('widget:play:deferred', { offset: deferredOffsetRef.current })
          if (resumeDeferredRef.current?.()) {
            if (!usePlayerStore.getState().isPlaying) togglePlayPause()
            return
          }
          primeDeferredRef.current?.()
          return
        }
        try {
          // Зависший старт (play() принят, время замерло на нуле): повторный
          // play() вернёт тот же висящий промис. С данными в буфере лечит
          // микро-seek (как ручной тык в прогресс-бар), без данных — load()
          // в жестовом контексте (см. kickStalled в эффекте плеера).
          //
          // Перезагрузку в фоне после КОРОТКОЙ паузы пробовали — хуже: после
          // load() перемотка на позицию висела в seeking до возврата на экран.
          // Короткую паузу в фоне лечит мягкая пауза (см. handlers.pause).
          const longPause =
            audio.paused &&
            pausedAtRef.current > 0 &&
            Date.now() - pausedAtRef.current > LONG_PAUSE_RELOAD_MS
          if (needsFreshLoad(audio) || longPause) {
            // Долгая пауза (особенно в фоне): iOS освобождает буфер и сам
            // медиа-ресурс, элемент остаётся с src, но пустой. play() на пустом
            // элементе резолвится молча — звука нет, а виджет уже показывает
            // «играет» и крутит часы. Нужен load(), и здесь он законен: мы
            // внутри жеста (нажатие ▶ на виджете) — единственное место, где
            // load() в фоне и разрешён, и безопасен для аудиосессии.
            //
            // Одного needsFreshLoad мало: после паузы в несколько минут элемент
            // на устройстве остаётся с прежним readyState, хотя декодер уже
            // освобождён, и play() снова проходит без звука. Поэтому после
            // LONG_PAUSE_RELOAD_MS перезагружаем безусловно — это ~секунда
            // ожидания вместо тишины.
            diag('widget:play:reload', {
              pausedMs: pausedAtRef.current ? Date.now() - pausedAtRef.current : 0,
              ...snapshotAudio(audio),
            })
            reloadAtPosition(audio)
          } else if (!audio.paused && audio.currentTime === 0) {
            if (audio.readyState >= audio.HAVE_CURRENT_DATA) {
              try {
                audio.currentTime = 0.01
              } catch {
                /* noop */
              }
            } else {
              audio.load()
            }
          }
          await playWithDiag(audio, 'widget:play')
          if (!usePlayerStore.getState().isPlaying) togglePlayPause()
          // play:ok не значит «звук пошёл»: проверяем, что позиция сдвинулась.
          const startedAt = audio.currentTime
          setTimeout(() => {
            diag(audio.currentTime > startedAt ? 'widget:play:moving' : 'widget:play:frozen', snapshotAudio(audio))
          }, 2000)
        } catch (error) {
          console.error('System play action failed:', error)
        }
      },
      pause: () => {
        const audio = audioRef.current
        diag('widget:pause', snapshotAudio(audio))
        // Если iOS и на мягкой паузе показывает ⏸ (элемент для него играет),
        // повторное нажатие — это «продолжить», иначе из паузы не выйти.
        if (audio && softPausedElRef.current === audio) {
          handlers.play()
          return
        }
        // «Мягкая пауза». На iOS PWA с заблокированным экраном замолчавшая
        // страница теряет право на звук: после pause() следующий play() с
        // виджета резолвится, приходит 'playing', но позиция стоит до возврата
        // на экран (как и перемотка после load()). Поэтому в фоне элемент не
        // останавливаем, а ставим скорость 0: для системы он играет, звука нет,
        // ▶ просто возвращает скорость. На экране — обычная пауза.
        //
        // Одной скорости 0 хватает лишь на 5–10 с: дальше iOS, видимо, замечает,
        // что звук не выводится, и замораживает так же. Поэтому на время паузы
        // держим настоящий звуковой вывод — Web Audio (engine.holdOutput). Мост
        // тишины только запасной вариант: он играющий media-элемент, и виджет
        // показывает ⏸ с бегущим временем поверх паузы.
        //
        // Элемент на скорости 0 для WebKit тоже играет, а кнопку и ход часов
        // виджет берёт у владельца Now Playing. Поэтому владение уходит мосту,
        // стоящему на паузе (engine.lendNowPlaying): ▶ и стоящее время.
        //
        // Пауза по кнопке — явный отказ от воспроизведения: отложенный переход
        // отменяем, иначе догрузившийся буфер сам запустил бы трек поверх паузы.
        pendingAdvanceRef.current = false
        engine.releaseSession()
        if (isIOS && document.hidden && audio && !audio.paused) {
          softPausedElRef.current = audio
          softPausedAtRef.current = Date.now()
          audio.playbackRate = 0
          engine.lendNowPlaying()
          engine.holdOutput().then((held) => {
            if (held || softPausedElRef.current !== audio) return
            engine.holdSession()
            // Играющий мост забирает виджет, а на каждом круге петли WebKit
            // ставит ему позицию моста — 0:00. Держим на виджете позицию
            // трека, пока мягкая пауза не кончится.
            const keepPosition = setInterval(() => {
              if (softPausedElRef.current !== audio) {
                clearInterval(keepPosition)
                return
              }
              syncPositionState(audio)
            }, 1000)
          })
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'
          diag('widget:pause:soft', snapshotAudio(audio))
          syncPositionState(audio)
        } else {
          audio?.pause()
        }
        if (usePlayerStore.getState().isPlaying) togglePlayPause()
      },
      // Как и в handleEnded: src+play() синхронно в контексте media-key
      // события, ДО обновления store. Иначе play() уходил в React-эффект вне
      // жестового контекста, фоновая вкладка его блокировала — трек в виджете
      // «переключался», но не играл.
      previoustrack: () => {
        diag('widget:previoustrack', snapshotAudio(audioRef.current))
        leaveSoftPauseForSkip()
        // Очередь двигаем только вслед за реально начавшимся звуком: в фоне без
        // загруженного буфера playAdjacentNow откажет и запустит прогрев, а
        // текущий трек продолжит играть. Повторное нажатие пройдёт быстро.
        if (!playAdjacentNow(-1)) return
        usePlayerStore.getState().previousTrack()
      },
      nexttrack: () => {
        diag('widget:nexttrack', snapshotAudio(audioRef.current))
        leaveSoftPauseForSkip()
        // Очередь кончилась, но плейлист загружен не весь (см. queuePager):
        // дотягиваем хвост. Синхронно тут ничего не сделать — запрос
        // асинхронный, а жестовый контекст до его конца не доживёт.
        //
        // Мост тишины и pendingAdvance тут НЕ ставим, в отличие от ended:
        // текущий трек сейчас играет, сессия жива и в подпорке не нуждается, а
        // тишина поверх звучащего трека конкурирует с ним за сессию (см.
        // holdSession). Ведём себя как гейт ниже: молча готовим переход, и
        // повторное нажатие пройдёт уже быстрым путём.
        if (!usePlayerStore.getState().getNextTrack(1)) {
          if (!usePlayerStore.getState().queuePager) return
          diag('widget:queueExtend', {})
          usePlayerStore.getState().extendQueueIfNeeded(true).then((grew) => {
            if (!grew) return
            const nextUrl = nextTrackUrl(1)
            usePlayerStore.getState().prefetchNext()
            if (nextUrl) engine.preload(nextUrl)
          })
          return
        }
        // Фоновое правило («стартуем только на загруженном буфере») живёт внутри
        // playAdjacentNow — там же, где выбирается подмена или загрузка с нуля.
        if (!playAdjacentNow(1)) return
        usePlayerStore.getState().nextTrack('system')
      },
      seekto: (details) => {
        const audio = audioRef.current
        if (!audio || !Number.isFinite(details.seekTime)) return

        const seekTime = Math.min(
          Math.max(details.seekTime, 0),
          Number.isFinite(audio.duration) ? audio.duration : details.seekTime,
        )
        diag('seek', { from: 'system', to: Math.round(seekTime * 10) / 10 })
        if (details.fastSeek && typeof audio.fastSeek === 'function') {
          audio.fastSeek(seekTime)
        } else {
          audio.currentTime = seekTime
        }
        setCurrentTime(seekTime)
        syncPositionState(audio)
      },
      stop: () => {
        diag('widget:stop', snapshotAudio(audioRef.current))
        endSoftPause(softPausedElRef, { pause: true })
        audioRef.current?.pause()
        pendingAdvanceRef.current = false
        engine.releaseSession()
        if (usePlayerStore.getState().isPlaying) togglePlayPause()
      },
    }

    // Прошивки Android, как и iOS, могут заменять переходы между треками
    // перемоткой, если объявлены seekbackward/seekforward. Оставляем стрелки
    // для previous/next; перемотка доступна ползунком через seekto.
    const registerHandlers = () => {
      for (const [action, handler] of Object.entries(handlers)) {
        try {
          ms.setActionHandler(action, handler)
        } catch {
          // Некоторые действия могут не поддерживаться браузером — игнорируем.
        }
      }
    }

    // iOS определяет набор кнопок Control Center в момент начала нативного
    // воспроизведения. Ранняя регистрация часто оставляет next/previous серыми.
    registerHandlers()
    const audio = audioRef.current
    audio?.addEventListener('playing', registerHandlers)

    return () => {
      audio?.removeEventListener('playing', registerHandlers)
      for (const action of Object.keys(handlers)) {
        try {
          ms.setActionHandler(action, null)
        } catch {
          /* noop */
        }
      }
    }
    // currentTrack?.id в зависимостях обязателен: при старте приложения
    // Player возвращает null (нет трека) и <audio> ещё не смонтирован, поэтому
    // на первом (и единственном, если deps стабильны) запуске audioRef.current
    // был null и слушатель 'playing' не навешивался — из-за чего обработчики
    // prev/next/seek не перерегистрировались после начала воспроизведения и
    // оставались неактивными в системном виджете. Перезапуск на смене трека
    // навешивает слушатель на реальный <audio> и заново регистрирует хендлеры.
    // swapVersion — по той же причине: после подмены слушатель 'playing' нужен
    // на новом активном элементе, на старом он уже бесполезен.
  }, [currentTrack?.id, togglePlayPause, setCurrentTime, swapVersion])

  // Статус воспроизведения в виджете (play/pause индикатор).
  // 'playing' здесь НЕ выставляем: это делает только реальное событие play
  // элемента (handlePlay выше). Если после ended следующий трек не смог
  // стартовать в фоне (NotAllowedError/стойл загрузки), store.isPlaying всё
  // ещё true — форс 'playing' из него заставлял виджет показывать «играет»
  // и тикать время (ОС экстраполирует positionState) при полной тишине.
  // Честный 'paused' вдобавок даёт на экране блокировки рабочую кнопку ▶:
  // её нажатие — жест, audio.play() в нём разрешён и звук возвращается.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    if (!currentTrack) {
      navigator.mediaSession.playbackState = 'none'
    } else if (!isPlaying) {
      navigator.mediaSession.playbackState = 'paused'
    }
  }, [isPlaying, currentTrack?.id])

  // Позиция/длительность — прогресс-бар в системном виджете. Потиковую
  // синхронизацию делает timeupdate-листенер (syncPositionState в updateTime);
  // этот эффект покрывает только смену трека/длительности — без зависимости
  // от currentTime, чтобы не перерисовывать Player на каждом тике.
  useEffect(() => {
    if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return
    const audio = audioRef.current
    const mediaDuration = resolveTrackDuration(audio, currentTrack) || Number(duration)
    if (!Number.isFinite(mediaDuration) || mediaDuration <= 0) return
    try {
      navigator.mediaSession.setPositionState({
        duration: mediaDuration,
        position: Math.min(
          Math.max(audio?.currentTime ?? usePlayerStore.getState().currentTime, 0),
          mediaDuration,
        ),
        playbackRate: audio?.playbackRate || 1,
      })
    } catch {
      /* значения вне диапазона — пропускаем */
    }
  }, [duration, currentTrack?.id, currentTrack?.duration])

  useLayoutEffect(() => {
    noteSpan('плеер: layout-эффекты трека', performance.now() - trackFxRef.current.layout)
  }, [currentTrack?.id])
  useEffect(() => {
    noteSpan('плеер: эффекты трека', performance.now() - trackFxRef.current.passive)
  }, [currentTrack?.id])

  if (!currentTrack) {
    return null
  }

  const handleLike = async () => {
    if (!usePlayerStore.getState().requireAccount()) return
    if (!canInteract || loadingLike) return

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

  // Сердечко залито, если трек в likedTrackIds, ЛИБО его лайк сейчас летит
  // (внешний трек до материализации: pendingLikeKeys).
  const isLiked =
    (dbTrackId ? likedTrackIds.includes(dbTrackId) : false) ||
    pendingLikeKeys.includes(trackLikeKey(currentTrack))
  const isDisliked = dbTrackId ? dislikedTrackIds.includes(dbTrackId) : false

  // Дизлайк = «не хочу это слышать»: помечаем трек и сразу уходим на
  // следующий. Повторное нажатие (трек уже дизлайкнут) только снимает метку,
  // не переключая: пользователь мог вернуться и передумать.
  const handleDislike = async () => {
    if (!usePlayerStore.getState().requireAccount()) return
    if (!canInteract || loadingDislike) return

    setLoadingDislike(true)
    haptic(HAPTIC.light)
    // «Был ли дизлайк» решаем ДО сети. У трека без db_id дизлайка быть не
    // могло — метка ставится только материализованным записям.
    const wasDislikedBefore = dbTrackId
      ? usePlayerStore.getState().dislikedTrackIds.includes(dbTrackId)
      : false
    // Дизлайкаемый трек фиксируем до переключения: nextTrack() ниже меняет
    // currentTrack, и материализовать нужно именно СТАРЫЙ.
    const dislikedTrack = currentTrack
    postRecommendationEvent(
      currentTrack,
      wasDislikedBefore ? 'undislike' : 'dislike',
    )
    invalidateFlowPreload()
    // Уход на следующий трек — сразу, не дожидаясь материализации и сетевого
    // запроса: кнопка обязана отзываться мгновенно, сеть догонит в фоне.
    if (!wasDislikedBefore) {
      usePlayerStore.getState().markTrackDisliked(dislikedTrack)
      handleSkipForward('dislike')
    }
    try {
      const id = dbTrackId ?? (await usePlayerStore.getState().materializeTrack(dislikedTrack))
      if (!id) return
      await toggleTrackDislike(id, dislikedTrack)
    } catch (error) {
      console.error('Error toggling dislike:', error)
      toast.error('Не удалось отметить трек')
    } finally {
      setLoadingDislike(false)
    }
  }
  systemFeedbackRef.current = { like: handleLike, dislike: handleDislike }

  // «В плейлист» — общее окно (AddToPlaylistDialog). Трек фиксируем на момент
  // нажатия: если за время выбора заиграет следующий, добавиться должен тот,
  // что был на экране, а не новый текущий.
  const handleOpenAddToPlaylist = () => {
    if (!usePlayerStore.getState().requireAccount()) return
    if (!canInteract || !currentTrack) return
    haptic(HAPTIC.selection)
    const track = currentTrack
    openAddToPlaylist(track, {
      resolveId: async () => {
        if (dbTrackId !== null && usePlayerStore.getState().currentTrack?.id === track.id) {
          return dbTrackId
        }
        // Пока трек текущий, материализуем через стор — он заодно проставит
        // db_id текущему треку (лайк, история). Иначе — просто по треку.
        return usePlayerStore.getState().currentTrack?.id === track.id
          ? materializeCurrentTrack()
          : usePlayerStore.getState().materializeTrack(track)
      },
    })
  }

  const handleAudioError = async ({ stalled = false } = {}) => {
    const audio = audioRef.current
    const trackAtError = currentTrack
    const atError = usePlayerStore.getState()
    const source = audio?.src
    if (!source || !trackAtError || !atError.isPlaying ||
        atError.currentTrack?.id !== trackAtError.id || audioRetryRef.current) return

    const retry = { controller: null, timer: null }
    audioRetryRef.current = retry
    const stillCurrent = () => {
      const state = usePlayerStore.getState()
      return audioRetryRef.current === retry && engine.getActive() === audio && audio.src === source &&
        state.isPlaying && state.currentTrack?.id === trackAtError.id &&
        state.currentIndex === atError.currentIndex && state.playContext === atError.playContext
    }

    const giveUp = (unavailable = false) => {
      cancelAudioRetry(audioRetryRef)
      setIsBuffering(false)
      toast.error(
        unavailable
          ? `Трек недоступен: ${trackAtError.title}`
          : `Не удалось воспроизвести трек: ${trackAtError.title}`
      )
      nextTrack('error')
    }

    if (retryCountRef.current >= MAX_TRACK_RETRIES) return giveUp()
    setIsBuffering(true)

    let status
    if (!stalled) {
      // Range нужен только для отличия 404 от временного сбоя. При зависании
      // без ошибки не открываем ещё один запрос к тому же потоку.
      retry.controller = new AbortController()
      retry.timer = setTimeout(() => retry.controller.abort(), PROBE_TIMEOUT_MS)
      try {
        const response = await fetch(source, {
          headers: { Range: 'bytes=0-1' },
          signal: retry.controller.signal,
        })
        status = response.status
        response.body?.cancel().catch(() => {})
      } catch {
        // Сетевой отказ или таймаут допускает повтор.
      } finally {
        clearTimeout(retry.timer)
      }
    }

    if (!stillCurrent()) {
      if (audioRetryRef.current === retry) cancelAudioRetry(audioRetryRef)
      return
    }
    if (status === 404) return giveUp(true)

    // Ответ 2xx на Range подтверждает наличие байтов, но декодировать их
    // браузер уже не смог. На нашем API повторяем с исходным форматом.
    const attempt = ++retryCountRef.current
    const useOriginalFormat = (status >= 200 && status < 300) || (stalled && attempt === MAX_TRACK_RETRIES)
    const retrySource = () => {
      const shouldRetry = stillCurrent()
      if (audioRetryRef.current === retry) cancelAudioRetry(audioRetryRef)
      if (!shouldRetry) return
      const url = stalled && !useOriginalFormat ? source : retryTrackUrl(source, useOriginalFormat)
      if (url === source) {
        audio.load()
        playWithDiag(audio, 'error:retry')
      } else {
        setAudioSource({ trackId: trackAtError.id, url, retryOf: resolveRawUrl(trackAtError) })
      }
    }
    if (stalled) retrySource()
    else retry.timer = setTimeout(retrySource, RETRY_DELAY_MS * attempt)
  }
  audioErrorRef.current = handleAudioError

  return (
    <div
      className="player"
      ref={stripRef}
      onClick={handlePlayerTap}
      {...swipeHandlers}
      style={{
        '--strip-gap': `${MINI_STRIP_GAP}px`,
        '--player-background': lightenPlayerColor(coverColors?.[2], 0.08),
        '--player-fill': coverColors ? `${lightenPlayerColor(coverColors[1], 0.28)}66` : undefined,
      }}
    >
      {/* Соседние треки — такие же капсулы слева и справа на шаг «ширина +
          зазор»: свайп листает капсулу целиком (useTrackCarousel). Только
          на мобильном — на десктопе жеста нет. */}
      {isMobile && prevTrack && <MiniGhost track={prevTrack} slot={-1} />}
      {isMobile && upNext && <MiniGhost track={upNext} slot={1} />}
      <PlayerProgress audioRef={audioRef} seekable={!isMobile} />
      {/* <audio> здесь больше нет: оба элемента живут в services/audioEngine,
          вне дерева React. Причина — не эстетика, а фон: React волен
          перемонтировать поддерево и перекоммитить атрибуты в любой момент, а
          коммит src перезапускает media load algorithm и убивает уже
          стартовавший play(). Пока элемент был в JSX, от этого спасались тем,
          что src ставили императивно; с двумя элементами (текущий + заряженный
          следующим треком) держать их в дереве стало нечем — их время жизни
          принципиально длиннее любого компонента. Слушатели навешиваются в
          эффектах выше и переезжают на новый элемент по swapVersion. */}
      <div className="player-left">
        <button
          type="button"
          className="player-cover-wrap"
          onClick={() => openFullScreenWithTransition(false)}
          aria-label="Открыть плеер на весь экран"
        >
          <img
            ref={miniCoverRef}
            src={resolveCoverUrl(currentTrack.cover_url, 'thumb') || defaultCover}
            alt={currentTrack.title}
            className="player-cover"
            decoding="async"
            onError={handleCoverError}
          />
          {isBuffering && (
            <div className="player-cover-buffering" role="status" aria-label="Загрузка трека">
              <BoltLoader size={22} frame={50} />
            </div>
          )}
        </button>
        <div className="player-info">
          <div className="player-track-title" title={currentTrack.title}>{currentTrack.title}</div>
          <div className="player-track-artist">
            {isBuffering ? (
              'Загрузка…'
            ) : (
              <ArtistLink artist={currentTrack.artist} className="player-artist-names" />
            )}
          </div>
        </div>
        {canInteract && (
          <div className="player-track-actions" ref={trackActionsRef}>
            <button
              className={`like-btn ${isLiked ? 'liked' : ''}`}
              onClick={(event) => {
                event.stopPropagation()
                handleLike()
              }}
              disabled={loadingLike}
              title={isLiked ? 'Убрать из понравившихся' : 'Добавить в понравившиеся'}
            >
              <LikeHeart size={18} liked={!!isLiked} />
            </button>
            {!isMobile && (
              <button
                type="button"
                className="add-btn"
                title="Поток по треку"
                aria-label="Поток по треку"
                onClick={(event) => {
                  event.stopPropagation()
                  setTrackMenuOpen(false)
                  usePlayerStore.getState().startTrackFlow(currentTrack, 'mini_player')
                }}
              >
                <Flow size={18} />
              </button>
            )}
            <button
              type="button"
              className={`add-btn player-track-more${trackMenuOpen ? ' is-open' : ''}`}
              onClick={(event) => {
                event.stopPropagation()
                setTrackMenuOpen((open) => !open)
              }}
              aria-haspopup="menu"
              aria-expanded={trackMenuOpen}
              title="Ещё"
              aria-label="Дополнительные действия с треком"
            >
              <MoreHorizontal size={18} />
            </button>
            {trackMenuOpen && (
              <PlayerTrackMenu
                track={currentTrack}
                isDisliked={isDisliked}
                loadingDislike={loadingDislike}
                isAdmin={isAdmin}
                isExternalTrack={isExternalTrack}
                onDislike={handleDislike}
                onAddToPlaylist={handleOpenAddToPlaylist}
                onStartTrackFlow={() => usePlayerStore.getState().startTrackFlow(currentTrack, 'player_menu')}
                onOpenCensor={() => openCensorDialog(currentTrack)}
                onClose={() => setTrackMenuOpen(false)}
              />
            )}
          </div>
        )}
      </div>

      <div className="player-center">
        <div className="player-controls">
          {canInteract && (
            <button
              type="button"
              className={`like-btn player-mobile-like ${isLiked ? 'liked' : ''}`}
              onClick={(event) => {
                event.stopPropagation()
                handleLike()
              }}
              disabled={loadingLike}
              aria-label={isLiked ? 'Убрать из понравившихся' : 'Добавить в понравившиеся'}
              aria-pressed={isLiked}
            >
              <LikeHeart size={18} liked={!!isLiked} />
            </button>
          )}
          <button type="button" className="control-btn" onClick={previousTrack} aria-label="Предыдущий">
            <SkipBack size={20} />
          </button>
          <button className="play-pause-btn" onClick={() => togglePlayPause('mini_player')} aria-label={isPlaying ? 'Пауза' : 'Играть'}>
            {isPlaying ? (
              <Pause size={24} fill="currentColor" />
            ) : (
              <Play size={24} fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            className="control-btn"
            onClick={() => handleSkipForward('button')}
            aria-label="Следующий"
            title="Следующий"
          >
            <SkipForward size={20} />
          </button>
        </div>
      </div>

      <div className="player-right">
        <div className="player-actions-panel" role="group" aria-label="Дополнительное управление плеером">
          <button
            type="button"
            className={`control-btn ${isShuffle ? 'active' : ''}`}
            onClick={toggleShuffle}
            title={isShuffle ? 'Выключить случайный порядок' : 'Случайный порядок'}
          >
            <Shuffle size={20} fill={isShuffle ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className={`control-btn ${isRepeatOne ? 'active' : ''}`}
            onClick={toggleRepeatOne}
            title={isRepeatOne ? 'Выключить повтор трека' : 'Повторять трек'}
          >
            <Repeat1 size={20} fill={isRepeatOne ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className={`lyrics-btn${hasLyrics || lyricsError || lyricsLoading || flowTreeOpen ? '' : ' disabled'}`}
            onClick={(event) => {
              event.stopPropagation()
              if (hasLyrics || lyricsError || lyricsLoading || flowTreeOpen) openFullScreenWithTransition(true)
            }}
            disabled={!hasLyrics && !lyricsError && !lyricsLoading && !flowTreeOpen}
            title={lyricsError ? 'Повторить загрузку текста' : hasLyrics || lyricsLoading || flowTreeOpen ? 'Текст песни' : 'Текст не найден'}
          >
            <AlignLeft size={18} />
          </button>
          <div ref={volumeControlRef} className={`volume-control${volumeOpen ? ' is-open' : ''}`}>
            <Volume2 className="player-volume-icon" size={20} />
            <button
              type="button"
              className="control-btn player-volume-toggle"
              aria-label="Громкость"
              aria-expanded={volumeOpen}
              aria-controls="mini-player-volume"
              onClick={() => setVolumeOpen((open) => !open)}
            >
              <Volume2 size={20} />
            </button>
            <div className="player-volume-slider-wrap" id="mini-player-volume">
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="volume-slider"
                aria-label="Громкость"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const Player = React.memo(PlayerInner)

export default Player
