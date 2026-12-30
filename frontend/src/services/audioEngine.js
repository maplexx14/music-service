// Движок воспроизведения на ДВУХ <audio>-элементах.
//
// Зачем вообще второй элемент. Всё, что ломалось в фоне (выход из PWA,
// заблокированный экран), ломалось в один и тот же момент — на ПЕРЕХОДЕ между
// треками. Одноэлементная схема вынуждена на каждом переходе делать
// `src = ...; load(); play()`, то есть начинать НОВУЮ сетевую загрузку. В фоне
// это самое хрупкое действие из возможных:
//   • load() вне жеста рвёт аудиосессию, а с ней и виджет на экране блокировки;
//   • WebKit в фоне откладывает свежую загрузку (suspend) и может не начать её
//     вовсе — отсюда «трек переключился, обложка есть, часы идут, звука нет»;
//   • play() на «холодном» элементе вне жеста отвергается (NotAllowedError).
// Вся машинерия вокруг (isStalledStart / kickStalled / вотчдог / nudge-seek в
// Player.jsx) — это лечение симптомов именно этой болезни, вплоть до явной
// капитуляции `if (document.hidden) → показать паузу`.
//
// Второй элемент убирает причину: следующий трек догружается ЗАРАНЕЕ, пока
// первый ещё играет. На переходе сети не нужно ничего — нужно лишь позвать
// play() на элементе, у которого данные уже в буфере. Такой play() в фоне
// проходит: элемент «тёплый», аудиосессия не рвётся, load() не вызывается.
//
// Почему элементы живут в модуле, а не в JSX. React перемонтирует и
// перекоммитит что угодно в любой момент, а коммит атрибута src перезапускает
// media load algorithm и убивает уже стартовавший play() (об этом отдельный
// комментарий в Player.jsx — там src уже давно ставится императивно). Модульный
// синглтон снимает этот класс гонок целиком: элементы создаются один раз за
// сессию страницы и не зависят от жизненного цикла компонентов.
//
// Полоса пропускания — отдельная забота. Канал бывает узкий (~140 КБ/с через
// туннель), и качать два потока одновременно значит отобрать байты у играющего
// трека. Поэтому Player зовёт preload() не сразу, а когда текущий трек либо
// докачан целиком, либо вот-вот кончится (см. isFullyBuffered и вызов
// maybePreloadNext).

import { diag, snapshotAudio } from '../utils/playerDiag'
import { noteSpan } from '../utils/frameMeter'

// Зацикливаемый WAV с тишиной. Собираем байтами, а не base64-строкой:
// строка была бы непрозрачным блобом, в котором не видно ни частоты, ни того,
// что тишина в 8-битном PCM кодируется значением 128, а не нулём (нули дали бы
// постоянное смещение — щелчок на старте и стопе).
//
// Две роли:
//   • разблокировка элемента жестом (см. unlock);
//   • «мост» аудиосессии на время, пока играть нечего (см. holdSession).
// Для обеих нужна ненулевая длительность: нулевой WAV кончается в тот же тик,
// и с ним элемент не успевает ни получить разрешение, ни удержать сессию.
//
// Полторы минуты, а не доли секунды: каждый круг петли — перемотка на начало,
// а перемотка в окне жеста освежает мосту метку Now Playing (см.
// claimNowPlaying) и ставит виджету его позицию, 0:00. Петля в 0.25 с
// перематывалась четыре раза в секунду и забирала виджет у трека. Полторы
// минуты длиннее отложенного перехода (DEFERRED_BRIDGE_MAX_MS в Player).
function makeSilenceUrl() {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined') return null
  const sampleRate = 8000
  const samples = sampleRate * 90
  const bytes = new Uint8Array(44 + samples)
  const view = new DataView(bytes.buffer)
  const ascii = (offset, text) => {
    for (let i = 0; i < text.length; i += 1) bytes[offset + i] = text.charCodeAt(i)
  }
  ascii(0, 'RIFF')
  view.setUint32(4, 36 + samples, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  view.setUint32(16, 16, true) // размер fmt-блока
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // моно
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate, true) // байт/с = rate * channels * bytes
  view.setUint16(32, 1, true) // выравнивание блока
  view.setUint16(34, 8, true) // бит на сэмпл
  ascii(36, 'data')
  view.setUint32(40, samples, true)
  bytes.fill(128, 44) // 8-bit PCM: тишина — это 128
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
}

const SILENCE_URL = makeSilenceUrl()

const isIOS =
  typeof navigator !== 'undefined' &&
  /iPad|iPhone|iPod/.test(navigator.userAgent) &&
  typeof window !== 'undefined' &&
  !window.MSStream

// Движок WebKit: Safari и любой браузер на iOS. Правило выбора Now Playing ниже
// (claimNowPlaying) — его; в Firefox атрибут autoplay ещё и запускает элемент.
const isWebKit =
  isIOS ||
  (typeof navigator !== 'undefined' &&
    /AppleWebKit/.test(navigator.userAgent) &&
    !/Chrome|Chromium|Edg|OPR/.test(navigator.userAgent))

// preload активного элемента: на iOS 'metadata' (исторически подобранное
// значение — не тянуть весь файл до play()), на остальных 'auto'. Заряжаемый
// (idle) элемент всегда 'auto': ему как раз и нужны байты вперёд.
const ACTIVE_PRELOAD = isIOS ? 'metadata' : 'auto'

// Потолок длительности handoff подмены (мс): столько предыдущему элементу
// позволено звучать поверх стартующего нового ради непрерывности аудиосессии.
// Тот же срок использует страховочный таймер в Player.jsx — значение одно на
// оба места, чтобы принудительное завершение в движке (reconcile) не
// разъезжалось с таймером.
export const SWAP_RELEASE_MAX_MS = 3000

function createSlot(label) {
  if (typeof Audio === 'undefined') return null
  const el = new Audio()
  el.preload = ACTIVE_PRELOAD
  el.playsInline = true
  // Атрибуты дублируют свойство: старые WebKit читают именно их.
  el.setAttribute('playsinline', '')
  el.setAttribute('webkit-playsinline', '')
  el.setAttribute('data-audio-slot', label)
  return el
}

const slots = [createSlot('a'), createSlot('b')]

// «Мост» аудиосессии. Отдельный элемент, который крутит тишину в те моменты,
// когда играть по-настоящему нечего, но отдавать сессию нельзя.
//
// Зачем. iOS держит аудиосессию, пока хоть один элемент реально воспроизводит.
// Как только всё замолкает, система через доли секунды сессию закрывает — и с
// этого момента play() без жеста уже не разрешён. Это ровно тот провал, в
// который попадает отложенный переход: трек кончился, следующий ещё грузится,
// и к моменту готовности буфера включать его уже некому. Тишина в этом окне
// удерживает сессию открытой, и запуск настоящего трека по готовности проходит.
//
// Громкость не трогаем и muted не ставим: беззвучный по громкости элемент часть
// версий WebKit за «воспроизведение» не считает и сессию по нему не держит.
// Поэтому тишина честная — нулевая по сигналу, а не приглушённая.
const bridge = createSlot('bridge')
if (bridge) {
  bridge.loop = true
  bridge.preload = 'auto'
}
let bridgeHeld = false

const slotsAndBridge = () => [...slots, bridge].filter(Boolean)

// Кому WebKit отдаёт Now Playing (экран блокировки, Пункт управления).
//
// Не тому, кто играет. Кандидат — любой незаглушённый <audio>, у которого был
// источник, в том числе стоящий на паузе: currentSrc WebKit помнит и после
// removeAttribute('src') + load(), так что освобождённый слот и мост остаются
// кандидатами. Из них побеждает тот, с кем последним «взаимодействовали»
// (HTMLMediaElement::selectBestMediaSession, одинаково в Safari 17.4–26).
// Метку освежают play(), pause(), load(), смена src и перемотка — но только
// «в жесте»: в обработчике касания или кнопки виджета, 5 с после них
// (transient activation) и 1 с после ended. Кнопку ▶/⏸ и ход часов виджет
// берёт у победителя, а название и позицию — у mediaSession.
//
// Отсюда ▶ поверх играющего трека: прогрев следующего (src + load на idle)
// через секунду после скипа или конца трека делал idle самым «свежим», а он на
// паузе. То же — после первого старта: unlock освобождал idle и мост уже после
// play() трека. Поэтому после любой операции с чужим элементом движок касается
// владельца последним. Касание — атрибут autoplay: на нём WebKit освежает
// метку так же (HTMLMediaElement::attributeChanged), но больше ничего не
// делает, а play() синхронно публикует Now Playing (до 76 мс на iPhone). Вне
// жеста касание ничего не меняет — как и операция перед ним.
//
// Проверено в WebKit 18.2 (Playwright) с чтением системного Now Playing через
// MediaRemote: прогрев в окне жеста — виджет на паузе поверх звука, прогрев с
// касанием активного следом — играет.
//
// Владелец — активный слот, кроме двух окон:
//   • мягкая пауза (lendNowPlaying): мост на паузе, чтобы виджет показал паузу;
//   • отложенный переход (holdSession): заряжаемый слот — заиграет он, а вне
//     жеста (подмена по готовности буфера) метку уже не освежить.
let standIn = false
let awaitingNext = false

function touch(el) {
  if (!el) return
  try {
    el.setAttribute('autoplay', '')
    el.removeAttribute('autoplay')
  } catch {
    /* noop */
  }
}

function claimNowPlaying() {
  if (!isWebKit) return
  if (standIn) {
    touch(bridge)
    return
  }
  touch(getActive())
  // Заряжаемый — последним. Активный перед ним — на случай, если заряжаемый не
  // годится (ошибка загрузки): тогда виджет останется за доигравшим треком на
  // паузе, а не за мостом с бегущими часами поверх тишины.
  if (awaitingNext) touch(getIdle())
}

let activeIndex = 0
let sharedVolume = 1
let mounted = false
let unlocked = false
let unlocking = false
let detachUnlockGestures = null
let detachPreloadWatch = null
// Незавершённая подмена: старый элемент продолжает держать аудиосессию, пока
// новый не начнёт реально воспроизводиться. Храним и новый элемент, чтобы
// запоздалый callback от предыдущей подмены не освободил уже другой переход.
let pendingRelease = null
let detachSwapHandoffWatch = null
// Момент старта текущей подмены — вход для reconcile (см. ниже).
let swapStartedAt = 0

const swapListeners = new Set()
const idleReadyListeners = new Set()
const idleFailedListeners = new Set()

// Неудачные прогревы. Раньше ошибка загрузки заряжаемого элемента оставляла
// в нём src, и preload/hasPrimedSrc считали трек «уже заряженным» — повторной
// загрузки не было никогда. Если трек кончался в фоне, переход ждал
// готовности буфера, которой не будет, а мост тишины играл бесконечно (▶ на
// виджете шёл тем же путём и тоже ничего не делал). Теперь ошибка — повод
// повторить с нарастающей паузой, а после PRELOAD_RETRY_DELAYS_MS.length
// повторов трек объявляется незагружаемым (onIdleFailed) — Player переходит
// через него. Ключ — абсолютный URL; запись живёт до прогрева другого трека.
const PRELOAD_RETRY_DELAYS_MS = [2000, 6000]
let preloadFailure = null // { url, count, retryAt, timer }

function absolutize(url) {
  if (!url) return null
  try {
    return new URL(url, window.location.href).href
  } catch {
    return null
  }
}

// Короткий хвост URL для лога: полные ссылки на стрим длинные и однообразные,
// а в кольцевом логе диагностики важен каждый символ.
function shortUrl(url) {
  if (!url) return null
  return String(url).slice(-48)
}

export function getActive() {
  return slots[activeIndex]
}

export function getIdle() {
  return slots[1 - activeIndex]
}

// Инвариант «звучит только активный слот». Нарушается, когда в фоне теряются
// сигналы завершения подмены (события/таймеры замороженной страницы): на
// возврате в приложение прежний элемент продолжал звучать, а поверх него
// стартовал следующий трек. Зовётся, когда активный элемент реально заиграл и
// при возврате на экран. Прогрев не трогаем: заряженный idle стоит на паузе, и
// pause() для него — no-op. Возвращает true, если что-то пришлось заглушить:
// тогда вызывающему стоит заново объявить системе «играет» (последним
// переходом, который видит iOS, оказалась пауза чужого элемента).
export function pauseInactive() {
  const active = getActive()
  let silenced = false
  for (const el of slots) {
    if (!el || el === active || el.paused) continue
    diag('engine:pauseInactive', snapshotAudio(el))
    try {
      el.pause()
    } catch {
      /* noop */
    }
    silenced = true
  }
  if (silenced) claimNowPlaying()
  return silenced
}

// Элементы держим в DOM: часть версий WebKit отказывается отдавать звук
// оторванному от документа media-элементу, а <audio> без controls не занимает
// места и ничего не рисует.
export function mount() {
  if (mounted || typeof document === 'undefined') return
  mounted = true
  for (const el of slotsAndBridge()) {
    if (!el.isConnected) document.body.appendChild(el)
  }
}

// Включить/выключить мост аудиосессии (см. комментарий у bridge).
// Держим его ровно столько, сколько длится окно «играть нечем»: лишняя тишина
// поверх настоящего трека iOS не нравится — она конкурирует за сессию.
export function holdSession() {
  if (!bridge || !SILENCE_URL || bridgeHeld) return
  bridgeHeld = true
  // На мягкой паузе мост держит вывод вместо Web Audio, и Now Playing остаётся
  // за ним (см. lendNowPlaying); иначе это отложенный переход.
  awaitingNext = !standIn
  try {
    // Без перемотки на начало: тишине всё равно, откуда играть, а перемотка
    // ставит виджету позицию моста (см. makeSilenceUrl).
    if (bridge.src !== SILENCE_URL) bridge.src = SILENCE_URL
    const promise = bridge.play()
    if (promise?.then) {
      promise.then(
        () => diag('bridge:hold', {}),
        (error) => {
          diag('bridge:fail', { name: error?.name })
          bridgeHeld = false
        },
      )
    } else {
      diag('bridge:hold', {})
    }
  } catch {
    bridgeHeld = false
  }
  claimNowPlaying()
}

// Отпускает мост — и держащий сессию, и одолженный мягкой паузе. Now Playing
// возвращается активному слоту.
export function releaseSession() {
  // awaitingNext — на случай, если сам мост не заиграл: отложенный переход
  // кончается и тогда, а владельцем должен стать активный.
  if (!bridge || (!bridgeHeld && !standIn && !awaitingNext)) return
  const wasHeld = bridgeHeld
  bridgeHeld = false
  awaitingNext = false
  standIn = false
  if (wasHeld) {
    try {
      bridge.pause()
      diag('bridge:release', {})
    } catch {
      /* noop */
    }
  }
  claimNowPlaying()
}

// Мягкая пауза (Player: handlers.pause): трек стоит на скорости 0 и для системы
// продолжает играть — иначе ▶ в фоне не вернёт звук. Но играющий владелец Now
// Playing — это ⏸ и бегущие часы на виджете поверх паузы. Отдаём Now Playing
// мосту, стоящему на паузе с тишиной: название и позицию виджет всё равно
// берёт у mediaSession, а состояние у моста — честная пауза. Владение
// возвращает releaseSession. Звать в жесте: вне него метку не освежить.
export function lendNowPlaying() {
  if (!isWebKit || !bridge || !SILENCE_URL) return
  standIn = true
  awaitingNext = false
  if (bridge.src !== SILENCE_URL) bridge.src = SILENCE_URL
  claimNowPlaying()
  diag('nowPlaying:lend', {})
}

// Звуковой вывод без media-элемента — для мягкой паузы в Player.jsx.
//
// Мост (holdSession) удерживает iOS от заморозки, но он сам media-элемент:
// играющий, он забирает Now Playing, и виджет показывает ⏸ и бегущее время
// поверх паузы. Web Audio в Now Playing не участвует, а виджет на это время
// отдан мосту, стоящему на паузе (lendNowPlaying). Генератор на −80 дБ, а не
// на нулевой громкости: нулевой вывод система может счесть тишиной.
//
// Вызывать в жесте (кнопка виджета): resume() вне жеста iOS отклонит.
// Результат приходит промисом: false — держать вывод не вышло.
let outputCtx = null
let outputOsc = null

export function holdOutput() {
  const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!Ctx) return Promise.resolve(false)
  try {
    if (!outputCtx) outputCtx = new Ctx()
    if (!outputOsc) {
      const gain = outputCtx.createGain()
      gain.gain.value = 0.0001
      gain.connect(outputCtx.destination)
      outputOsc = outputCtx.createOscillator()
      outputOsc.connect(gain)
      outputOsc.start()
    }
    return outputCtx.resume().then(
      () => {
        diag('output:hold', { state: outputCtx.state })
        return outputCtx.state === 'running'
      },
      (error) => {
        diag('output:fail', { name: error?.name })
        return false
      },
    )
  } catch (error) {
    diag('output:fail', { name: error?.name })
    return Promise.resolve(false)
  }
}

export function releaseOutput() {
  if (!outputCtx || outputCtx.state !== 'running') return
  outputCtx.suspend().then(() => diag('output:release', {}), () => {})
}

// Разблокировка жестом. На iOS право играть выдаётся КАЖДОМУ media-элементу
// отдельно и только в контексте пользовательского жеста. Активный элемент
// получает его сам — первым настоящим play() по нажатию ▶. А вот тот, на который
// мы потом переключимся в фоне, и мост аудиосессии к этому моменту не играли ни
// разу: их первый play() пришёлся бы уже на фон — то есть был бы отвергнут.
//
// Лечится проигрыванием короткой тишины внутри жеста: элемент «засчитывает»
// разрешение, слышно при этом ничего.
//
// Возвращает всегда true: попытка ровно одна за сессию страницы.
//
// Ретраи «на случай неудачного жеста» отсюда убраны, и намеренно. Каждый заход
// проигрывает тишину, а iOS отдаёт Now Playing тому элементу, который зазвучал
// последним — и, пока мы эту тишину глушим, виджет остаётся привязан к
// замолчавшему элементу: на экране блокировки ▶ вместо ⏸ и мёртвая шкала
// перемотки поверх честно играющего трека. Прежний код выставлял `unlocked`
// только внутри .then, поэтому синхронная проверка после вызова всегда видела
// false, слушатели жестов не снимались, и тишина переигрывалась на КАЖДОМ
// касании экрана.
//
// Цена одной попытки невелика: даже если разрешение не выдали, подмена элемента
// в фоне всё равно работает — она идёт из обработчика ended/медиакнопки, где
// аудиосессия жива и не прерывалась.
export function unlock() {
  if (unlocked || unlocking) return true
  if (!SILENCE_URL) {
    unlocked = true
    detachUnlockGestures?.()
    return true
  }
  // Если реальное воспроизведение уже идёт — не вмешиваемся вовсе. Красть у
  // него сессию ради разрешения, которое ему уже не нужно, значит ровно и
  // сломать виджет.
  if (slots.some((el) => el && !el.paused)) {
    unlocked = true
    detachUnlockGestures?.()
    return true
  }

  const targets = [getIdle(), bridge].filter((el) => el && !el.src)
  if (targets.length === 0) {
    unlocked = true
    detachUnlockGestures?.()
    return true
  }

  unlocking = true
  let remaining = targets.length
  let allSucceeded = true

  const finishAttempt = (ok) => {
    if (!ok) allSucceeded = false
    remaining -= 1
    if (remaining > 0) return
    unlocking = false
    if (allSucceeded) {
      unlocked = true
      detachUnlockGestures?.()
    }
  }

  for (const el of targets) {
    // Освобождаем ПОЛНОСТЬЮ, мост в том числе: элемент с висящим тихим src —
    // готовый кандидат в Now Playing. Мосту src вернёт holdSession, когда он
    // реально понадобится.
    const reset = () => {
      if (el.src !== SILENCE_URL) return
      try {
        el.pause()
        el.removeAttribute('src')
        el.load()
      } catch {
        /* noop */
      }
      claimNowPlaying()
    }
    try {
      el.src = SILENCE_URL
      const promise = el.play()
      if (promise?.then) {
        promise.then(
          () => {
            diag('engine:unlock:ok', {})
            reset()
            finishAttempt(true)
          },
          (error) => {
            diag('engine:unlock:fail', { name: error?.name })
            reset()
            finishAttempt(false)
          },
        )
      } else {
        reset()
        finishAttempt(true)
      }
    } catch {
      reset()
      finishAttempt(false)
    }
  }
  claimNowPlaying()
  return true
}

// Разблокировку вешаем на первый же реальный жест активации в фазе захвата:
// pointerdown/touchstart на тачскринах не дают user activation в Chromium и
// WebKit (чтобы скролл не считался кликом), из-за чего unlock() сжигался на
// первом касании с NotAllowedError, и второй слот оставался заблокированным
// до ручного переключения. pointerup/touchend/click/keydown срабатывают ДО
// обработчика клика по ▶ (в том числе до fastTap), внутри настоящего жеста.
if (typeof document !== 'undefined') {
  const GESTURES = ['pointerup', 'touchend', 'click', 'keydown']
  const onGesture = () => {
    unlock()
  }
  detachUnlockGestures = () => {
    for (const type of GESTURES) {
      document.removeEventListener(type, onGesture, { capture: true })
    }
    detachUnlockGestures = null
  }
  for (const type of GESTURES) {
    document.addEventListener(type, onGesture, { capture: true })
  }
}

// После перемотки конец файла может лежать в отдельном диапазоне.
// Прогреву можно отдать полосу, только если до конца нет дыр.
export function isFullyBuffered(el) {
  if (!el) return false
  const duration = el.duration
  if (!Number.isFinite(duration) || duration <= 0) return false
  const ahead = bufferedAhead(el)
  return ahead > 0 && el.currentTime + ahead >= duration - 1
}

// Сколько секунд непрерывного буфера есть впереди текущей позиции. Мера
// «насколько спокойно себя чувствует играющий трек»: пока запас велик, можно
// без ущерба для него начинать качать следующий.
export function bufferedAhead(el) {
  if (!el) return 0
  const buffered = el.buffered
  if (!buffered || buffered.length === 0) return 0
  const position = el.currentTime
  for (let i = 0; i < buffered.length; i += 1) {
    if (buffered.start(i) <= position && position <= buffered.end(i)) {
      return buffered.end(i) - position
    }
  }
  return 0
}

function release(el) {
  if (!el) return
  // Замер плавности: снятие источника — синхронная работа медиаплеера WebKit.
  const startedAt = performance.now()
  try {
    el.pause()
    el.removeAttribute('src')
    el.load()
  } catch {
    /* noop */
  }
  claimNowPlaying()
  noteSpan('аудио: освобождение элемента', performance.now() - startedAt)
}

function watchPreload(el, abs) {
  detachPreloadWatch?.()
  const stop = () => {
    el.removeEventListener('canplay', onCanPlay)
    el.removeEventListener('error', onError)
    if (detachPreloadWatch === stop) detachPreloadWatch = null
  }
  const onCanPlay = () => {
    diag('preload:ready', { url: shortUrl(abs), rs: el.readyState })
    stop()
    if (preloadFailure?.url === abs) {
      clearTimeout(preloadFailure.timer)
      preloadFailure = null
    }
    // Готовность заряженного элемента — это и есть настоящий сигнал «следующий
    // трек можно включать мгновенно»: он снимает гейт кнопки/виджета «вперёд».
    idleReadyListeners.forEach((cb) => {
      try {
        cb()
      } catch {
        /* noop */
      }
    })
  }
  const onError = () => {
    diag('preload:error', { url: shortUrl(abs), code: el.error?.code })
    stop()
    notePreloadFailure(el, abs)
  }
  detachPreloadWatch = stop
  el.addEventListener('canplay', onCanPlay)
  el.addEventListener('error', onError)
}

function notePreloadFailure(el, abs) {
  const count = preloadFailure?.url === abs ? preloadFailure.count + 1 : 1
  clearTimeout(preloadFailure?.timer)
  if (count > PRELOAD_RETRY_DELAYS_MS.length) {
    preloadFailure = { url: abs, count, retryAt: Infinity, timer: null }
    diag('preload:failed', { url: shortUrl(abs), count })
    idleFailedListeners.forEach((cb) => {
      try {
        cb(abs)
      } catch {
        /* noop */
      }
    })
    return
  }
  const delay = PRELOAD_RETRY_DELAYS_MS[count - 1]
  // Повтор сам, по таймеру: в отложенном переходе (трек кончился) timeupdate
  // уже не идёт, и звать preload снаружи было бы некому.
  const timer = setTimeout(() => {
    if (getIdle() === el && el.src === abs && el.error) preload(abs)
  }, delay)
  // Запас 100 мс: таймер не должен упереться в собственный retryAt.
  preloadFailure = { url: abs, count, retryAt: Date.now() + delay - 100, timer }
}

// Трек признан незагружаемым: все повторы прогрева кончились ошибкой.
export function hasFailed(url) {
  const abs = absolutize(url)
  return Boolean(abs && preloadFailure?.url === abs && preloadFailure.retryAt === Infinity)
}

// Заряжает свободный элемент указанным URL и начинает тянуть байты.
// Идемпотентно: повторный вызов с тем же URL ничего не перезапускает —
// кроме случая, когда прошлая загрузка кончилась ошибкой (см. preloadFailure).
export function preload(url) {
  reconcile()
  const abs = absolutize(url)
  const idle = getIdle()
  if (!abs || !idle) return false
  // Во время handoff «idle» — это ещё звучащий предыдущий слот. Подмена его
  // src остановила бы трек до старта нового и снова порвала аудиосессию.
  if (pendingRelease?.previous === idle) return false
  if (idle.src === abs && !idle.error) {
    if (idle.readyState >= idle.HAVE_FUTURE_DATA) return true
    if (idle.networkState === idle.NETWORK_LOADING) {
      if (!detachPreloadWatch) watchPreload(idle, abs)
      return true
    }
    // В фоне браузер может приостановить загрузку стоящего на паузе элемента
    // (NETWORK_IDLE) до того, как доехал буфер HAVE_FUTURE_DATA. Повторный
    // load() будит загрузку и снова вешает watchPreload, чтобы отложенный
    // переход дождался canplay вместо зависания до таймаута.
    const startedAt = performance.now()
    idle.preload = 'auto'
    idle.volume = sharedVolume
    watchPreload(idle, abs)
    try {
      idle.load()
    } catch {
      /* noop */
    }
    claimNowPlaying()
    noteSpan('аудио: прогрев (повтор load)', performance.now() - startedAt)
    diag('preload:kick', { url: shortUrl(abs), ...snapshotAudio(idle) })
    return true
  }
  if (preloadFailure?.url === abs && Date.now() < preloadFailure.retryAt) return false
  if (preloadFailure && preloadFailure.url !== abs) {
    clearTimeout(preloadFailure.timer)
    preloadFailure = null
  }
  const startedAt = performance.now()
  idle.preload = 'auto'
  idle.volume = sharedVolume
  idle.src = abs
  watchPreload(idle, abs)
  try {
    // iOS без явного load() загрузку может не начать вовсе.
    idle.load()
  } catch {
    /* noop */
  }
  claimNowPlaying()
  noteSpan('аудио: прогрев (src + load)', performance.now() - startedAt)
  diag('preload:start', { url: shortUrl(abs) })
  return true
}

// Заряжен ли свободный элемент этим URL (независимо от готовности данных) —
// защита от повторного прогрева того же трека.
export function hasPrimedSrc(url) {
  const abs = absolutize(url)
  const idle = getIdle()
  return Boolean(abs && idle && idle.src === abs && !idle.error)
}

// Готов ли свободный элемент играть этот URL прямо сейчас, без обращения к
// сети. HAVE_FUTURE_DATA (3), а не HAVE_CURRENT_DATA (2): нужен не «первый
// кадр», а возможность играть дальше — иначе подмена приведёт к мгновенному
// waiting, что в фоне равно тишине.
export function isReady(url) {
  const abs = absolutize(url)
  const idle = getIdle()
  if (!abs || !idle || idle.error || idle.src !== abs) return false
  return idle.readyState >= idle.HAVE_FUTURE_DATA
}

// WebKit в фоне иногда не присылает `playing`, хотя элемент уже звучит и его
// currentTime движется. Таймеры страницы при этом могут быть заморожены на
// десятки секунд. Движок поэтому сам завершает handoff по первому надёжному
// сигналу: `playing` либо фактическому продвижению позиции.
function watchSwapHandoff(active) {
  detachSwapHandoffWatch?.()
  const startedAt = active.currentTime
  const finish = () => finishSwap(active)
  const finishOnProgress = () => {
    if (active.currentTime > startedAt) finish()
  }
  const stop = () => {
    active.removeEventListener('playing', finish)
    active.removeEventListener('timeupdate', finishOnProgress)
    if (detachSwapHandoffWatch === stop) detachSwapHandoffWatch = null
  }
  detachSwapHandoffWatch = stop
  active.addEventListener('playing', finish)
  active.addEventListener('timeupdate', finishOnProgress)
}

// Самолечение зависшей подмены. Handoff завершают три сигнала: 'playing',
// продвижение позиции и страховочный таймер в Player. В фоне все три могут
// пропасть разом: WebKit теряет 'playing', таймеры скрытой страницы iOS
// замораживает на десятки секунд, а замороженную страницу не будит никто.
// Тогда finishSwap не происходит вовсе: предыдущий элемент продолжает
// звучать (на iOS его не заглушить — volume там только для чтения), а движок
// остаётся «занятым»: swapTo отказывает, preload и clearStalePreload не
// трогают звучащий слот. Следующий переход идёт медленным путём на активном
// элементе — и играет поверх брошенного трека. Отсюда «два трека
// одновременно» после возврата в приложение.
//
// Сверяемся по настенным часам: Date.now() не замерзает вместе с таймерами,
// поэтому после разморозки страницы зависшая подмена мгновенно видна как
// просроченная. Дедлайн — тот же SWAP_RELEASE_MAX_MS, что у страховочного
// таймера: раньше него reconcile молчит и не рвёт честный handoff.
export function reconcile() {
  if (!pendingRelease) return
  const age = Date.now() - swapStartedAt
  if (age < SWAP_RELEASE_MAX_MS) return
  diag('swap:reconcile', { age })
  finishSwap()
}

function promoteIdle() {
  activeIndex = 1 - activeIndex
  // Отложенный переход, если был, состоялся: заряжаемый стал активным.
  awaitingNext = false
  detachPreloadWatch?.()
}

function notifySwap() {
  swapListeners.forEach((cb) => {
    try {
      cb()
    } catch {
      /* noop */
    }
  })
}

// При быстром скипе запрос следующего трека уже идёт, но canplay ещё нет.
// Сохраняем и запрос, и прочитанные байты. Ждать старта с двумя звучащими
// слотами здесь нельзя, он может занять секунды. В фоне нужен готовый буфер.
export function takeLoading(url) {
  if (document.hidden || pendingRelease) return null
  const abs = absolutize(url)
  const idle = getIdle()
  if (!abs || !idle || idle.src !== abs || idle.error) return null
  if (idle.networkState !== idle.NETWORK_LOADING || idle.readyState >= idle.HAVE_FUTURE_DATA ||
      !idle.paused || idle.seeking || idle.currentTime !== 0) return null

  const previous = getActive()
  promoteIdle()
  idle.volume = sharedVolume
  release(previous)
  notifySwap()
  diag('engine:takeLoading', { url: shortUrl(abs), ...snapshotAudio(idle) })
  return idle
}

// Подмена активного элемента на заряженный. Возвращает элемент, который зовущей
// стороне остаётся только play() — СИНХРОННО, в том же жесте (ended / кнопка
// виджета). Возвращает null, если заряженного буфера нет: тогда вызывающий код
// идёт старым путём (src + load + play на активном элементе).
export function swapTo(url) {
  const abs = absolutize(url)
  reconcile()
  // Два одновременных handoff используют те же два элемента и не могут быть
  // корректно представлены одним pendingRelease. Окно обычно короче одного
  // timeupdate; повторная команда безопасно пройдёт сразу после завершения.
  if (pendingRelease) {
    diag('engine:swap:busy', { url: shortUrl(abs) })
    return null
  }
  const idle = getIdle()
  if (!abs || !idle || idle.error || idle.src !== abs) return null
  // Тот же порог, что в isReady: HAVE_CURRENT_DATA означает лишь «первый кадр
  // есть» — стартовав на нём, элемент немедленно уходит в waiting, а в фоне
  // waiting неотличим от тишины. Нужен запас вперёд.
  if (idle.readyState < idle.HAVE_FUTURE_DATA) return null

  const swapStarted = performance.now()
  const previous = getActive()
  promoteIdle()

  // Старый элемент не глушим здесь и вообще не глушим, пока новый не запоёт.
  // Между play() и реальным началом воспроизведения проходит до ~170 мс (лог с
  // устройства: play:call 55.484 → playing 55.651), и если в это окно замолчать,
  // не играет НИКТО. Аудиосессия при этом схлопывается: звук потом появляется,
  // но Now Playing остаётся привязанным к брошенному элементу — на экране
  // блокировки ▶ поверх звучащего трека и мёртвая шкала.
  //
  // Громкость убираем там, где это работает. На iOS не сработает: volume у
  // media-элемента доступен только для чтения, громкость там системная. Значит
  // на устройстве перекрытие СЛЫШНО — доли секунды двух треков сразу. Это
  // сознательный размен: muted вместо volume не годится совсем, потому что
  // приглушённый элемент iOS владельцем аудиосессии не считает, и мы вернулись
  // бы ровно к сломанному виджету. Окно держим минимальным — finishSwap зовётся
  // по playing либо первому продвижению позиции.
  try {
    previous.volume = 0
  } catch {
    /* noop */
  }
  idle.preload = ACTIVE_PRELOAD
  idle.volume = sharedVolume
  // Свежепрогретый элемент и так стоит на нуле, а трогать позицию без нужды
  // нельзя: seek по только что открытому потоку WebKit переживает плохо
  // (перезапрос диапазона, залипание в seeking). Проверка на ненулевую позицию
  // осталась подстраховкой на случай переиспользования элемента: play() с
  // конца мгновенно выстрелил бы ended и перещёлкнул трек дальше.
  if (idle.currentTime > 0) {
    try {
      idle.currentTime = 0
    } catch {
      /* элемент в несовместимом состоянии — стартуем как есть */
    }
  }
  pendingRelease = { previous, active: idle }
  swapStartedAt = Date.now()
  watchSwapHandoff(idle)
  diag('engine:swap', { url: shortUrl(abs), ...snapshotAudio(idle) })
  notifySwap()
  noteSpan('аудио: подмена элемента', performance.now() - swapStarted)
  return idle
}

// Завершение подмены: освобождаем элемент, с которого ушли. Зовётся ПОСЛЕ того,
// как новый элемент запел, — на этом и держится непрерывность сессии.
// Идемпотентно: лишний или запоздалый вызов ничего не делает. expectedActive
// связывает callback с той подменой, которая его создала.
export function finishSwap(expectedActive = null) {
  const pending = pendingRelease
  if (expectedActive && pending?.active !== expectedActive) return false
  pendingRelease = null
  detachSwapHandoffWatch?.()
  if (!pending) return false
  const { previous } = pending
  try {
    previous.pause()
    // Громкость вернуть обязательно: элемент переиспользуется под следующий
    // прогрев, и немой слот означал бы беззвучный трек через один.
    previous.volume = sharedVolume
  } catch {
    /* noop */
  }
  // Освобождаем ВСЕГДА, даже докачанный до конца. Раньше такой оставляли
  // заряженным ради мгновенной кнопки ◀, и на экране блокировки был ▶ поверх
  // звучащего трека с длительностью БРОШЕННОГО (в логе с устройства:
  // swap:finish dur=30 при играющем dur=133). Кандидатом в Now Playing элемент
  // остаётся и после освобождения — currentSrc WebKit помнит, — так что виджет
  // за играющим держит claimNowPlaying, а освобождение отдаёт декодер и сеть.
  //
  // Цена — «предыдущий трек» больше не мгновенный, он идёт обычным путём с
  // загрузкой. Правильное состояние виджета важнее: оно нужно на каждом треке,
  // а кнопка ◀ — изредка.
  release(previous)
  diag('swap:finish', { ...snapshotAudio(previous) })
  return true
}

// Подписка на подмену активного элемента: Player по ней перевешивает
// слушатели событий на новый элемент. Возвращает функцию отписки.
export function onSwap(cb) {
  swapListeners.add(cb)
  return () => swapListeners.delete(cb)
}

// Подписка на «заряженный элемент догрузился» — доигрывает отложенный переход.
export function onIdleReady(cb) {
  idleReadyListeners.add(cb)
  return () => idleReadyListeners.delete(cb)
}

// Подписка на «трек не загрузился и после повторов» (аргумент — его URL).
export function onIdleFailed(cb) {
  idleFailedListeners.add(cb)
  return () => idleFailedListeners.delete(cb)
}

// Громкость держим общей: после подмены новый активный элемент должен играть
// так же громко, как предыдущий.
export function setVolume(value) {
  sharedVolume = Math.max(0, Math.min(1, Number(value) || 0))
  for (const el of slots) {
    if (el) el.volume = sharedVolume
  }
}

// Сброс прогрева, который перестал быть актуальным: очередь сменилась и
// заряженный трек больше не следующий. Важно не «на будущее», а прямо сейчас —
// заряженный элемент может всё ещё тянуть байты, а на узком канале это отбирает
// полосу у играющего трека ради потока, который никто не услышит.
// keepUrl — URL, ради которого элемент стоит сохранить.
export function clearStalePreload(keepUrl) {
  reconcile()
  const idle = getIdle()
  if (!idle?.src) return
  // После смены currentTrack React вызывает этот cleanup почти сразу, но до
  // завершения handoff предыдущий слот ещё не preload, а владелец аудиосессии.
  if (pendingRelease?.previous === idle) return
  const keep = absolutize(keepUrl)
  if (keep && idle.src === keep) return
  diag('preload:drop', { url: shortUrl(idle.src) })
  detachPreloadWatch?.()
  release(idle)
}
