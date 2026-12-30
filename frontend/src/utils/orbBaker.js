// Off-main-thread 3D glass-orb cover baker producing lightweight WebP object URLs for native <img> tags.
// Eliminates ALL GPU Canvas2D contexts from FlowTreeOverlay's DOM (0 live <canvas> elements!).

const MAX_CACHE_ENTRIES = 200
const MAX_DISK_CACHE_ENTRIES = 160
const DISK_CACHE_NAME = 'bolt-orb-sprites-v2'
const WORKER_IDLE_TIMEOUT_MS = 5 * 60_000
const MAX_CONCURRENT_JOBS = 3
const OUTER_JOB_BREATHER_MS = 16
const PRUNED = Symbol('pruned')

// Module-level L1 LRU cache: coverUrl -> { src: string (blob: or direct url), isBlob: boolean }
const orbCache = new Map()
const failedUrls = new Map() // failed coverUrl -> fallback coverUrl
const inflight = new Map() // coverUrl -> Promise<string | null>

let diskCachePromise = null
let diskWritesSincePrune = 0

function openDiskCache() {
  if (typeof caches === 'undefined') return Promise.resolve(null)
  if (!diskCachePromise) {
    caches.delete('bolt-orb-sprites-v1').catch(() => {})
    diskCachePromise = caches.open(DISK_CACHE_NAME).catch(() => null)
  }
  return diskCachePromise
}

function diskCacheRequest(key) {
  return new Request(new URL(`/__orb_cache__/${encodeURIComponent(key)}`, window.location.origin).href)
}

async function readDiskCache(key) {
  try {
    const cache = await openDiskCache()
    if (!cache) return null
    const res = await cache.match(diskCacheRequest(key))
    if (!res) return null
    const blob = await res.blob()
    return blob && blob.size > 0 ? blob : null
  } catch {
    return null
  }
}

async function writeDiskCache(key, blob) {
  if (!blob || !blob.size) return
  try {
    const cache = await openDiskCache()
    if (!cache) return
    await cache.put(
      diskCacheRequest(key),
      new Response(blob, {
        headers: {
          'Content-Type': blob.type || 'image/png',
          'Cache-Control': 'public, max-age=2592000, immutable',
        },
      }),
    )
    diskWritesSincePrune++
    if (diskWritesSincePrune >= 20) {
      diskWritesSincePrune = 0
      const keys = await cache.keys()
      if (keys.length > MAX_DISK_CACHE_ENTRIES) {
        const overflow = keys.length - MAX_DISK_CACHE_ENTRIES
        for (let i = 0; i < overflow; i++) {
          cache.delete(keys[i]).catch(() => {})
        }
      }
    }
  } catch {
    // Ignore storage quota / private-mode Cache API failures
  }
}

let worker = null
let workerIdleTimer = 0
let pumpTimer = 0
let jobSeq = 1
let activeJobs = 0
let bakerPaused = false
const pendingQueue = []
const activeCallbacks = new Map()

const canUseWorker =
  typeof Worker === 'function' &&
  typeof OffscreenCanvas === 'function' &&
  typeof createImageBitmap === 'function'

function touchCache(url, entry) {
  if (orbCache.has(url)) orbCache.delete(url)
  orbCache.set(url, entry)
  while (orbCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = orbCache.keys().next().value
    const oldest = orbCache.get(oldestKey)
    orbCache.delete(oldestKey)
    if (oldest?.isBlob && oldest.src) {
      try { URL.revokeObjectURL(oldest.src) } catch { /* Cache eviction is best effort. */ }
    }
  }
}

function scheduleWorkerShutdown() {
  clearTimeout(workerIdleTimer)
  if (!worker || activeJobs > 0 || pendingQueue.length > 0) return
  workerIdleTimer = setTimeout(() => {
    if (worker && activeJobs === 0 && pendingQueue.length === 0) {
      worker.terminate()
      worker = null
    }
  }, WORKER_IDLE_TIMEOUT_MS)
}

function ensureWorker() {
  if (worker) return worker
  worker = new Worker(new URL('./orbBaker.worker.js', import.meta.url), { type: 'module' })
  worker.onmessage = (event) => {
    const { id, blob, error } = event.data
    const resolve = activeCallbacks.get(id)
    activeCallbacks.delete(id)
    activeJobs = Math.max(0, activeJobs - 1)
    resolve?.(error || !blob ? null : blob)
    scheduleNextPump()
    scheduleWorkerShutdown()
  }
  worker.onerror = () => {
    for (const [, resolve] of activeCallbacks) resolve(null)
    activeCallbacks.clear()
    activeJobs = 0
    if (worker) {
      worker.terminate()
      worker = null
    }
    pumpQueue()
  }
  return worker
}

function scheduleNextPump() {
  if (bakerPaused || !canUseWorker || pendingQueue.length === 0 || activeJobs >= MAX_CONCURRENT_JOBS || pumpTimer) return
  pendingQueue.sort((a, b) => a.priority - b.priority)
  // Priority 0 (active disc) runs immediately; outer discs pace gently so CPU never spikes on track switch
  if (pendingQueue[0].priority === 0) {
    pumpQueue()
    return
  }
  pumpTimer = setTimeout(() => {
    pumpTimer = 0
    pumpQueue()
  }, OUTER_JOB_BREATHER_MS)
}

function pumpQueue() {
  if (bakerPaused || !canUseWorker || pendingQueue.length === 0 || activeJobs >= MAX_CONCURRENT_JOBS) return
  pendingQueue.sort((a, b) => a.priority - b.priority)
  while (activeJobs < MAX_CONCURRENT_JOBS && pendingQueue.length > 0) {
    const job = pendingQueue.shift()
    const w = ensureWorker()
    clearTimeout(workerIdleTimer)
    activeJobs++
    activeCallbacks.set(job.id, job.resolve)
    w.postMessage({ id: job.id, url: job.url })
  }
}

export function setOrbBakerPaused(paused) {
  const next = Boolean(paused)
  if (next === bakerPaused) return
  bakerPaused = next
  if (bakerPaused) {
    if (pumpTimer) {
      clearTimeout(pumpTimer)
      pumpTimer = 0
    }
  } else {
    scheduleNextPump()
  }
}

function bakeViaWorker(key, absUrl, priority) {
  return new Promise((resolve) => {
    pendingQueue.push({ id: jobSeq++, key, url: absUrl, priority, resolve })
    pumpQueue()
  })
}

// Drop queued offscreen cover jobs during rapid clicks/pans so the Worker never builds a stale backlog
export function pruneOrbQueue(visibleUrls) {
  if (pendingQueue.length === 0) return
  for (let i = pendingQueue.length - 1; i >= 0; i--) {
    const job = pendingQueue[i]
    if (job.priority > 0 && !visibleUrls.has(job.key)) {
      pendingQueue.splice(i, 1)
      inflight.delete(job.key)
      job.resolve(PRUNED)
    }
  }
}

export function peekCachedOrbEntry(url) {
  if (!url) return null
  const hit = orbCache.get(url)
  if (hit) return hit
  const fb = failedUrls.get(url)
  return fb ? (orbCache.get(fb) || null) : null
}

export function getCachedOrbEntry(url) {
  if (!url) return null
  const resolvedKey = failedUrls.get(url) || url
  const hit = orbCache.get(resolvedKey)
  if (hit) {
    orbCache.delete(resolvedKey)
    orbCache.set(resolvedKey, hit)
    return hit
  }
  return null
}

export function requestOrbUrl(url, fallbackUrl, priority = 1) {
  const key = url || fallbackUrl
  if (!key) return Promise.resolve(null)

  const cached = getCachedOrbEntry(key)
  if (cached) return Promise.resolve(cached)

  const existing = inflight.get(key)
  if (existing) {
    for (const job of pendingQueue) {
      if (job.key === key && job.priority > priority) {
        job.priority = priority
        break
      }
    }
    return existing
  }

  const absUrl = new URL(key, window.location.href).href
  const promise = (async () => {
    // L2: check persistent disk Cache Storage before hitting network or Web Worker
    const diskBlob = await readDiskCache(key)
    if (diskBlob) {
      const entry = { src: URL.createObjectURL(diskBlob), isBlob: true }
      touchCache(key, entry)
      inflight.delete(key)
      return entry
    }

    const blob = canUseWorker ? await bakeViaWorker(key, absUrl, priority) : null
    if (blob === PRUNED) {
      inflight.delete(key)
      return null
    }
    if (blob) {
      writeDiskCache(key, blob)
    }
    const entry = blob
      ? { src: URL.createObjectURL(blob), isBlob: true }
      : { src: key, isBlob: false }
    touchCache(key, entry)
    inflight.delete(key)
    return entry
  })()

  inflight.set(key, promise)
  return promise
}

// Tiny offscreen scratch canvases reused ONLY once per track switch to create a smooth blurred JPEG dataURL
let tinyBgCanvas = null
let tinyBgCtx = null
let midBgCanvas = null
let midBgCtx = null
let outBgCanvas = null
let outBgCtx = null
const bgUrlCache = new Map() // `${orbUrl}:${isMobile}` -> dataURL

export function buildBlurredBgUrl(imgEl, key, isMobile = false) {
  if (!imgEl || !imgEl.complete || !imgEl.naturalWidth) return null
  const cacheKey = `${key}:${isMobile ? 'm' : 'd'}`
  if (bgUrlCache.has(cacheKey)) return bgUrlCache.get(cacheKey)

  try {
    if (!tinyBgCanvas) {
      tinyBgCanvas = document.createElement('canvas')
      tinyBgCanvas.width = 24
      tinyBgCanvas.height = 24
      tinyBgCtx = tinyBgCanvas.getContext('2d')
      midBgCanvas = document.createElement('canvas')
      midBgCanvas.width = 64
      midBgCanvas.height = 64
      midBgCtx = midBgCanvas.getContext('2d')
      outBgCanvas = document.createElement('canvas')
      outBgCanvas.width = 192
      outBgCanvas.height = 192
      outBgCtx = outBgCanvas.getContext('2d')
    }
    tinyBgCtx.imageSmoothingEnabled = true
    tinyBgCtx.imageSmoothingQuality = 'high'
    tinyBgCtx.clearRect(0, 0, 24, 24)
    tinyBgCtx.drawImage(imgEl, 0, 0, 24, 24)

    midBgCtx.imageSmoothingEnabled = true
    midBgCtx.imageSmoothingQuality = 'high'
    midBgCtx.clearRect(0, 0, 64, 64)
    midBgCtx.drawImage(tinyBgCanvas, -4, -4, 72, 72)

    outBgCtx.globalAlpha = 1
    outBgCtx.filter = 'none'
    outBgCtx.fillStyle = isMobile ? '#050505' : '#121212'
    outBgCtx.fillRect(0, 0, 192, 192)
    outBgCtx.imageSmoothingEnabled = true
    outBgCtx.imageSmoothingQuality = 'high'
    outBgCtx.globalAlpha = 0.78
    if ('filter' in outBgCtx) outBgCtx.filter = 'blur(16px)'
    outBgCtx.drawImage(midBgCanvas, -28, -28, 248, 248)
    outBgCtx.filter = 'none'
    outBgCtx.globalAlpha = 1
    outBgCtx.fillStyle = 'rgba(0, 0, 0, 0.56)'
    outBgCtx.fillRect(0, 0, 192, 192)

    const dataUrl = outBgCanvas.toDataURL('image/jpeg', 0.9)
    if (bgUrlCache.size > 48) {
      const oldest = bgUrlCache.keys().next().value
      bgUrlCache.delete(oldest)
    }
    bgUrlCache.set(cacheKey, dataUrl)
    return dataUrl
  } catch {
    return null
  }
}
