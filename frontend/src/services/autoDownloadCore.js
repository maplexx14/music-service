// Порог, отсекающий быстрые скипы в первые секунды трека.
export const AUTO_DOWNLOAD_MIN_SEC = 5
export const AUTO_DOWNLOAD_MIN_RATIO = 0.25
// Запас буфера вперёд, при котором скачивание не мешает старту воспроизведения.
export const AUTO_DOWNLOAD_COMFORT_BUFFER_SEC = 15
// На медленной сети всё равно начинаем скачивание через 15 секунд прослушивания.
export const AUTO_DOWNLOAD_FALLBACK_SEC = 15
export const AUTO_DOWNLOAD_MAX_QUEUE = 5

const isQuotaError = (error) =>
  error?.name === 'QuotaExceededError' || /Недостаточно места/.test(error?.message || '')

/**
 * Координатор фонового автоскачивания: не больше одного скачивания за раз,
 * ограниченная FIFO-очередь, отмена при выключении или смене аккаунта и пауза
 * при нехватке места на устройстве.
 */
export function createAutoDownloader(deps) {
  let active = null
  const pending = new Map()
  const failedKeys = new Set()
  let handledPlayKey = null
  let quotaBlocked = false

  const drain = () => {
    while (!active && pending.size > 0) {
      if (!deps.isEnabled() || quotaBlocked || !deps.canDownload()) {
        pending.clear()
        return
      }
      const [key, track] = pending.entries().next().value
      pending.delete(key)
      if (deps.isSaved(key) || deps.isJobActive(key) || failedKeys.has(key)) continue
      const controller = new AbortController()
      active = { key, controller }
      Promise.resolve()
        .then(() => deps.download(track, deps.getToken(), controller.signal))
        .catch((error) => {
          if (error?.name === 'AbortError') return
          if (isQuotaError(error)) {
            quotaBlocked = true
            pending.clear()
          } else {
            failedKeys.add(key)
          }
        })
        .finally(() => {
          if (active?.controller === controller) {
            active = null
            drain()
          }
        })
    }
  }

  const maybeSchedule = ({
    track,
    isPlaying,
    guestMode,
    currentTime,
    duration,
    paused,
    seeking,
    hasError,
    bufferedAhead,
    fullyBuffered,
  } = {}) => {
    if (!track || !isPlaying || guestMode || paused || seeking || hasError) return
    if (!deps.isEnabled() || quotaBlocked || !deps.canDownload()) return
    const dur = Number.isFinite(duration) && duration > 0 ? duration : (Number(track.duration) || 0)
    const time = Number.isFinite(currentTime) ? currentTime : 0
    const listenedEnough =
      time >= AUTO_DOWNLOAD_MIN_SEC ||
      (dur > 0 && time / dur >= AUTO_DOWNLOAD_MIN_RATIO)
    if (!listenedEnough) return
    const bufferReady =
      Boolean(fullyBuffered) ||
      (Number.isFinite(bufferedAhead) && bufferedAhead >= AUTO_DOWNLOAD_COMFORT_BUFFER_SEC) ||
      time >= AUTO_DOWNLOAD_FALLBACK_SEC ||
      (dur > 0 && time / dur >= AUTO_DOWNLOAD_MIN_RATIO && dur < AUTO_DOWNLOAD_FALLBACK_SEC * 2)
    if (!bufferReady) return
    const key = deps.getTrackKey(track)
    if (!key || !deps.hasDownloadUrl(track)) return
    if (handledPlayKey === key) return
    handledPlayKey = key
    if (deps.isSaved(key) || deps.isJobActive(key) || failedKeys.has(key) || active?.key === key || pending.has(key)) {
      return
    }
    if (pending.size >= AUTO_DOWNLOAD_MAX_QUEUE) {
      const oldestKey = pending.keys().next().value
      pending.delete(oldestKey)
    }
    pending.set(key, track)
    drain()
  }

  const cancelAll = () => {
    const current = active
    active = null
    pending.clear()
    current?.controller.abort()
  }

  const onTrackChanged = () => {
    handledPlayKey = null
  }

  const onTracksFreed = () => {
    quotaBlocked = false
  }

  const reset = () => {
    cancelAll()
    failedKeys.clear()
    handledPlayKey = null
    quotaBlocked = false
  }

  const getState = () => ({
    activeKey: active?.key ?? null,
    pendingKeys: [...pending.keys()],
    quotaBlocked,
  })

  return { maybeSchedule, cancelAll, onTrackChanged, onTracksFreed, reset, getState }
}
