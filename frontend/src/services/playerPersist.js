import api from './api'
import { usePlayerStore } from '../store/playerStore'
import { useUiSettingsStore } from '../store/uiSettingsStore'
import { noteSpan } from '../utils/frameMeter'

// Сохранение очереди и позиции между запусками. iOS выгружает PWA из памяти
// после долгой паузы или при нехватке памяти, и раньше следующее открытие
// начиналось с пустого плеера: ни трека, ни очереди, ни позиции, а ▶ на
// экране блокировки не делала ничего. Теперь состояние восстанавливается на
// паузе — продолжить можно одним нажатием.
//
// Позицию берём у самого <audio> (notePosition из Player): в скрытой вкладке
// store.currentTime не обновляется ради экономии рендеров.
//
// Состояние привязано к пользователю: при входе другим аккаунтом оно не
// восстанавливается, а logout удаляет его совсем (ключ продублирован в
// authStore — импорт отсюда потянул бы playerStore в authStore).
//
// Копия снимка уходит на сервер (PUT /users/me/player-state): на другом
// устройстве или после очистки данных браузера плеер открывается там же.
// Из двух записей берём свежую по savedAt; серверную подхватываем и при
// возврате во вкладку, если здесь ничего не играет — послушал на ноутбуке,
// открыл телефон, продолжил с того же места.
//
// Всё это — пока включено «Запоминать плеер» (по умолчанию включено) в настройках
// (uiSettingsStore.rememberPlayer). Выключение стирает обе копии. Снимок
// старше 48 часов не восстанавливается: сервер отдаёт пустоту по своему
// updated_at, локальный отбрасываем по savedAt.

export const PLAYER_PERSIST_KEY = 'bolt-player-v2'
export const PLAYER_POSITION_KEY = 'bolt-player-pos-v2'

// Окно очереди вокруг текущего трека: длинный плейлист целиком раздул бы
// localStorage (квота ~5 МБ на всё приложение), а дальний хвост дотянется
// пейджером или новой выдачей волны.
const KEEP_BEFORE = 50
const KEEP_AFTER = 250
const SAVE_DEBOUNCE_MS = 800
// Сервер получает снимок только на событиях — смена трека, очереди, режимов,
// пауза — и при уходе в фон (сразу, мимо троттлинга). Позиция тикает каждые
// 5 с, но ради неё одной снимок с очередью из сотен треков (десятки КБ) на
// сервер не уходит: раньше он уходил раз в 15 с, пока играет, а в фоне на
// мобильной сети каждый такой запрос посреди трека будил модем. Позицию
// сервер узнаёт с ближайшим событием или уходом в фон; локальная копия по-
// прежнему пишет её по тикам. Троттлинг склеивает пачку событий подряд
// (смена трека тянет за собой правку очереди).
const SERVER_PUSH_MS = 15000
// Короткий уход в фон (глянуть уведомление) не повод спрашивать сервер.
const SERVER_PULL_AFTER_HIDDEN_MS = 60000
const STREAMED_SOURCES = ['jamendo', 'soulseek', 'ytmusic', 'soundcloud']
const MAX_AGE_MS = 48 * 60 * 60 * 1000

const enabled = () => useUiSettingsStore.getState().rememberPlayer

let userId = null
let position = 0
let saveTimer = null
let posTimer = null
let installed = false
let pushTimer = null
let lastPushAt = 0
let lastPushedKey = null
// Было событие, о котором серверу стоит узнать (см. SERVER_PUSH_MS).
let pushPending = false
// savedAt последнего снимка, который это устройство записало или применило —
// серверная запись свежее него пришла с другого устройства.
let localSavedAt = 0
// Трек, выставленный восстановлением. Пока в плеере он и пауза, юзер ничего
// своего не начинал, и запись с сервера можно применить поверх.
let restoredTrackId = null
let hiddenAt = 0
// Store меняет само восстановление — это не новое состояние: перезапись
// savedAt «сейчас» затёрла бы на сервере более свежую запись другого устройства.
let applying = false

function snapshot() {
  const state = usePlayerStore.getState()
  if (!state.currentTrack || state.currentIndex < 0 || userId == null) return null
  const start = Math.max(0, state.currentIndex - KEEP_BEFORE)
  const end = Math.min(state.queue.length, state.currentIndex + KEEP_AFTER + 1)
  const trimmed = start > 0 || end < state.queue.length
  const queue = state.queue.slice(start, end)
  const shuffledOrder = state.shuffledOrder
    .filter((index) => index >= start && index < end)
    .map((index) => index - start)
  const currentIndex = state.currentIndex - start
  return {
    userId,
    queue,
    currentIndex,
    isShuffle: state.isShuffle,
    shuffledOrder,
    currentShuffleIndex: state.isShuffle ? shuffledOrder.indexOf(currentIndex) : -1,
    isRepeatOne: state.isRepeatOne,
    source: state.source,
    playContext: state.playContext,
    flowActive: state.flowActive,
    flowSeedTrack: state.flowSeedTrack,
    flowStartIndex: state.flowStartIndex != null && state.flowStartIndex >= start && state.flowStartIndex < end
      ? state.flowStartIndex - start : null,
    // Пейджер считает смещение по длине очереди — после обрезки оно неверное.
    queuePager: trimmed ? null : state.queuePager,
    position,
    savedAt: Date.now(),
  }
}

function saveNow() {
  clearTimeout(saveTimer)
  clearTimeout(posTimer)
  saveTimer = posTimer = null
  if (!enabled()) return
  const data = snapshot()
  if (!data) return
  localSavedAt = data.savedAt
  const startedAt = performance.now()
  try {
    localStorage.setItem(PLAYER_PERSIST_KEY, JSON.stringify(data))
    localStorage.removeItem(PLAYER_POSITION_KEY)
  } catch {
    // переполнение квоты / приватный режим — без сохранения, плеер работает
  }
  noteSpan('плеер: сохранение очереди', performance.now() - startedAt)
  if (pushPending) schedulePush()
}

function savePositionNow() {
  clearTimeout(posTimer)
  posTimer = null
  if (!enabled() || userId == null) return
  const trackId = usePlayerStore.getState().currentTrack?.id
  if (trackId == null) return
  const savedAt = Date.now()
  localSavedAt = savedAt
  try {
    localStorage.setItem(
      PLAYER_POSITION_KEY,
      JSON.stringify({ userId, trackId, position, savedAt }),
    )
  } catch {
    /* переполнение квоты / приватный режим */
  }
}

function pushNow() {
  clearTimeout(pushTimer)
  pushTimer = null
  pushPending = false
  if (!enabled()) return
  const data = snapshot()
  if (!data) return
  // Без savedAt: иначе каждый снимок «новый», даже если ничего не менялось.
  const { savedAt, ...rest } = data
  const key = JSON.stringify(rest)
  if (key === lastPushedKey) return
  lastPushedKey = key
  lastPushAt = Date.now()
  localSavedAt = savedAt
  api.put('/users/me/player-state', { state: data, saved_at: savedAt }, { skipErrorToast: true }).catch(() => {
    // Следующее изменение отправит снимок заново.
    lastPushedKey = null
  })
}

function schedulePush() {
  if (pushTimer) return
  const wait = Math.max(0, lastPushAt + SERVER_PUSH_MS - Date.now())
  pushTimer = setTimeout(pushNow, wait)
}

function scheduleSave() {
  if (saveTimer) return
  saveTimer = setTimeout(saveNow, SAVE_DEBOUNCE_MS)
}

// Позиция текущего трека. Пишем не чаще раза в несколько секунд — зовущая
// сторона (timeupdate) сама троттлит; здесь пишем только маленький объект позиции,
// не сериализуя всю очередь из сотен треков.
export function notePosition(seconds) {
  if (!Number.isFinite(seconds)) return
  position = seconds
  if (!posTimer) posTimer = setTimeout(savePositionNow, SAVE_DEBOUNCE_MS)
}

function forget() {
  clearTimeout(saveTimer)
  clearTimeout(posTimer)
  clearTimeout(pushTimer)
  saveTimer = posTimer = pushTimer = null
  pushPending = false
  lastPushedKey = null
  try {
    localStorage.removeItem(PLAYER_PERSIST_KEY)
    localStorage.removeItem(PLAYER_POSITION_KEY)
  } catch {
    /* noop */
  }
}

function install() {
  if (installed) return
  installed = true
  useUiSettingsStore.subscribe((state, prev) => {
    if (state.rememberPlayer === prev.rememberPlayer) return
    if (state.rememberPlayer) {
      // Включили — сразу пишем то, что сейчас в плеере.
      saveNow()
      pushNow()
    } else {
      forget()
      if (userId != null) api.delete('/users/me/player-state', { skipErrorToast: true }).catch(() => {})
    }
  })
  usePlayerStore.subscribe((state, prev) => {
    const changed =
      state.currentTrack !== prev.currentTrack ||
      state.queue !== prev.queue ||
      state.playContext !== prev.playContext ||
      state.isShuffle !== prev.isShuffle ||
      state.isRepeatOne !== prev.isRepeatOne
    if (changed && state.currentTrack?.id !== prev.currentTrack?.id) position = 0
    // Пауза — тоже событие: с ней уходит позиция, на которой продолжат на
    // другом устройстве.
    const paused = prev.isPlaying && !state.isPlaying
    if ((changed || paused) && !applying) {
      pushPending = true
      scheduleSave()
    }
  })
  // Уход в фон и выгрузка — последний шанс записать позицию: дальше страницу
  // могут заморозить или убить без единого события.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now()
      saveNow()
      pushNow()
    } else if (hiddenAt && Date.now() - hiddenAt >= SERVER_PULL_AFTER_HIDDEN_MS) {
      hiddenAt = 0
      pullServer(true)
    }
  })
  window.addEventListener('pagehide', () => {
    saveNow()
    pushNow()
  })
  window.addEventListener('beforeunload', saveNow)
}

function readLocal() {
  let data = null
  try {
    data = JSON.parse(localStorage.getItem(PLAYER_PERSIST_KEY) || 'null')
  } catch {
    return null
  }
  if (data && !(Date.now() - (Number(data.savedAt) || 0) <= MAX_AGE_MS)) {
    forget()
    return null
  }
  if (data) {
    try {
      const pos = JSON.parse(localStorage.getItem(PLAYER_POSITION_KEY) || 'null')
      const trackId = data.queue?.[data.currentIndex]?.id
      if (
        pos &&
        pos.userId === data.userId &&
        trackId != null &&
        pos.trackId === trackId &&
        Number.isFinite(pos.position) &&
        Number(pos.savedAt) >= (Number(data.savedAt) || 0) &&
        Date.now() - Number(pos.savedAt) <= MAX_AGE_MS
      ) {
        data.position = pos.position
        data.savedAt = pos.savedAt
      }
    } catch {
      /* битая запись позиции не ломает очередь */
    }
  }
  return data
}

// Ставит снимок в store на паузе. Позицию Player применит сам, когда выставит
// src (takeRestorePosition); если трек тот же и src уже стоит — через seekTo.
function applySnapshot(data) {
  const track = data.queue?.[data.currentIndex]
  if (!track) return false
  const savedPosition = Number(data.position) || 0
  const sameTrack = usePlayerStore.getState().currentTrack?.id === track.id
  applying = true
  try {
    usePlayerStore.setState({
      queue: data.queue,
      currentIndex: data.currentIndex,
      currentTrack: track,
      isShuffle: Boolean(data.isShuffle),
      shuffledOrder: Array.isArray(data.shuffledOrder) ? data.shuffledOrder : data.queue.map((_, i) => i),
      currentShuffleIndex: data.isShuffle ? data.currentShuffleIndex : -1,
      isRepeatOne: Boolean(data.isRepeatOne),
      source: data.source ?? null,
      playContext: data.playContext ?? null,
      flowActive: Boolean(data.flowActive),
      flowSeedTrack: data.source === 'track_flow' ? data.flowSeedTrack ?? null : null,
      flowStartIndex: Number.isInteger(data.flowStartIndex) && data.flowStartIndex >= 0 && data.flowStartIndex < data.queue.length
        ? data.flowStartIndex : null,
      queuePager: data.queuePager ?? null,
      isPlaying: false,
    })
  } finally {
    applying = false
  }
  // После setState: подписка выше на смене трека обнуляет position.
  position = savedPosition
  restoredTrackId = track.id
  localSavedAt = Number(data.savedAt) || 0
  restoreAt = null
  if (sameTrack) {
    // Как и в Player: перемотка потока внешнего трека в WebKit залипает в
    // seeking, поэтому их не двигаем (список — EXTERNAL_SOURCES в Player).
    if (!STREAMED_SOURCES.includes(track.source)) usePlayerStore.getState().seekTo(savedPosition, 'restore')
  } else if (savedPosition > 0) {
    restoreAt = { trackId: track.id, time: savedPosition }
  }
  return true
}

// Плеер можно перезаписать снимком с сервера: пусто или стоит на паузе то,
// что выставило восстановление. Начатое юзером не трогаем.
function canReplace() {
  const state = usePlayerStore.getState()
  if (state.isPlaying) return false
  return !state.currentTrack || state.currentTrack.id === restoredTrackId
}

// anyPaused: при возврате во вкладку достаточно паузы — юзер мог дослушать
// здесь, перейти на другое устройство и вернуться.
async function pullServer(anyPaused = false) {
  if (!enabled()) return
  const requestedFor = userId
  let body = null
  try {
    const response = await api.get('/users/me/player-state', { skipErrorToast: true })
    body = response.data
  } catch {
    return
  }
  const data = body?.state
  if (!data || !enabled() || userId == null || userId !== requestedFor || data.userId !== userId) return
  if ((Number(body.saved_at) || 0) <= localSavedAt) return
  const state = usePlayerStore.getState()
  if (anyPaused ? state.isPlaying : !canReplace()) return
  data.savedAt = Number(body.saved_at)
  if (!applySnapshot(data)) return
  // Применённое — уже на сервере, обратно слать нечего.
  const { savedAt, ...rest } = snapshot() || {}
  lastPushedKey = JSON.stringify(rest)
  try {
    localStorage.setItem(PLAYER_PERSIST_KEY, JSON.stringify({ ...data, userId }))
    localStorage.removeItem(PLAYER_POSITION_KEY)
  } catch {
    /* noop */
  }
}

// Восстановление для вошедшего пользователя. Зовётся, когда известен его id;
// трогает store, только если в нём ещё ничего не играет. Сначала локальная
// запись (мгновенно, без сети), затем серверная — если она свежее.
export function restorePlayer(currentUserId) {
  if (currentUserId == null) {
    // Выход: снимки дальше не пишутся ни локально, ни на сервер.
    userId = null
    clearTimeout(saveTimer)
    clearTimeout(posTimer)
    clearTimeout(pushTimer)
    saveTimer = posTimer = pushTimer = null
    pushPending = false
    lastPushedKey = null
    localSavedAt = 0
    restoredTrackId = null
    return
  }
  if (userId !== currentUserId) {
    lastPushedKey = null
    localSavedAt = 0
  }
  userId = currentUserId
  install()
  if (!enabled()) {
    // Остаток от прежней версии, писавшей снимок всегда.
    forget()
    return
  }
  if (usePlayerStore.getState().currentTrack) return
  const data = readLocal()
  if (data && data.userId === currentUserId) applySnapshot(data)
  pullServer()
}

// Позиция для восстановления — забирается один раз. Player применяет её сам,
// когда выставит src: seekRequest тут не годится, он отработал бы раньше
// назначения источника, и загрузка сбросила бы позицию в ноль.
let restoreAt = null

export function takeRestorePosition(trackId) {
  if (!restoreAt || restoreAt.trackId !== trackId) return 0
  const { time } = restoreAt
  restoreAt = null
  return time
}
