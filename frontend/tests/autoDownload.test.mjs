import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'
import { create } from 'zustand'
import {
  AUTO_DOWNLOAD_COMFORT_BUFFER_SEC,
  AUTO_DOWNLOAD_FALLBACK_SEC,
  AUTO_DOWNLOAD_MAX_QUEUE,
  AUTO_DOWNLOAD_MIN_SEC,
  createAutoDownloader,
} from '../src/services/autoDownloadCore.js'

const flush = () => new Promise((resolve) => setImmediate(resolve))

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function makeTrack(id, duration = 180) {
  return { id, source: 'ytmusic', external_id: id, duration, title: `Track ${id}` }
}

function createHarness(overrides = {}) {
  const saved = new Set()
  const activeJobs = new Set()
  const downloads = []
  let enabled = true
  let canDownload = true

  const downloader = createAutoDownloader({
    isEnabled: () => enabled,
    canDownload: () => canDownload,
    getToken: () => 'token-1',
    getTrackKey: (track) => `${track.source}:${track.external_id}`,
    hasDownloadUrl: (track) => track.noUrl !== true,
    isSaved: (key) => saved.has(key),
    isJobActive: (key) => activeJobs.has(key),
    download: async (track, token, signal) => {
      const entry = { track, key: `${track.source}:${track.external_id}`, token, signal }
      downloads.push(entry)
      if (overrides.download) return overrides.download(entry)
      saved.add(entry.key)
    },
  })

  const play = (track, extra = {}) =>
    downloader.maybeSchedule({
      track,
      isPlaying: true,
      guestMode: false,
      currentTime: AUTO_DOWNLOAD_MIN_SEC,
      duration: track.duration,
      paused: false,
      seeking: false,
      hasError: false,
      bufferedAhead: AUTO_DOWNLOAD_COMFORT_BUFFER_SEC,
      fullyBuffered: false,
      ...extra,
    })

  return {
    downloader,
    saved,
    activeJobs,
    downloads,
    play,
    setEnabled: (value) => { enabled = value },
    setCanDownload: (value) => { canDownload = value },
  }
}

test('threshold gating skips quick seeks, waits for buffer, and handles short tracks', async () => {
  const h = createHarness()
  const t1 = makeTrack('1', 180)
  h.play(t1, { currentTime: 2 })
  await flush()
  assert.equal(h.downloads.length, 0)

  // Thin buffer waits until fallback elapsed time.
  h.play(t1, { currentTime: AUTO_DOWNLOAD_MIN_SEC, bufferedAhead: 3 })
  await flush()
  assert.equal(h.downloads.length, 0)

  h.play(t1, { currentTime: AUTO_DOWNLOAD_FALLBACK_SEC, bufferedAhead: 3 })
  await flush()
  assert.equal(h.downloads.length, 1)
  assert.equal(h.downloads[0].key, 'ytmusic:1')

  // Short track downloads at 25% even before 5 seconds.
  const shortTrack = makeTrack('short', 12)
  h.downloader.onTrackChanged()
  h.play(shortTrack, { currentTime: 3, bufferedAhead: 0, fullyBuffered: false })
  await flush()
  assert.equal(h.downloads.length, 2)
  assert.equal(h.downloads[1].key, 'ytmusic:short')
})

test('respects disabled setting, guest mode, paused/seeking/error, offline and saved tracks', async () => {
  const h = createHarness()
  const track = makeTrack('guard')

  h.setEnabled(false)
  h.play(track)
  h.setEnabled(true)

  h.setCanDownload(false)
  h.play(track)
  h.setCanDownload(true)

  h.play(track, { guestMode: true })
  h.play(track, { isPlaying: false })
  h.play(track, { paused: true })
  h.play(track, { seeking: true })
  h.play(track, { hasError: true })
  h.play({ ...track, noUrl: true })
  await flush()
  assert.equal(h.downloads.length, 0)

  h.saved.add('ytmusic:guard')
  h.play(track)
  await flush()
  assert.equal(h.downloads.length, 0)
})

test('deduplicates within current play even if deleted mid-song, and resets on track change', async () => {
  const h = createHarness()
  const track = makeTrack('dedupe')
  h.play(track)
  await flush()
  assert.equal(h.downloads.length, 1)

  // User deletes the track while it is still playing.
  h.saved.delete('ytmusic:dedupe')
  h.play(track, { currentTime: 25 })
  await flush()
  assert.equal(h.downloads.length, 1)

  h.downloader.onTrackChanged()
  h.play(track)
  await flush()
  assert.equal(h.downloads.length, 2)
})

test('runs downloads sequentially and bounds the FIFO queue', async () => {
  const gates = new Map()
  const h = createHarness({
    download: async ({ key }) => {
      const gate = deferred()
      gates.set(key, gate)
      await gate.promise
    },
  })

  for (let i = 0; i < AUTO_DOWNLOAD_MAX_QUEUE + 3; i++) {
    h.downloader.onTrackChanged()
    h.play(makeTrack(String(i)))
  }
  await flush()
  // Track 0 is active; pending queue retains the newest AUTO_DOWNLOAD_MAX_QUEUE items.
  assert.equal(h.downloads.length, 1)
  assert.equal(h.downloader.getState().activeKey, 'ytmusic:0')
  assert.equal(h.downloader.getState().pendingKeys.length, AUTO_DOWNLOAD_MAX_QUEUE)
  assert.deepEqual(h.downloader.getState().pendingKeys, ['ytmusic:3', 'ytmusic:4', 'ytmusic:5', 'ytmusic:6', 'ytmusic:7'])

  gates.get('ytmusic:0').resolve()
  await flush()
  await flush()
  assert.equal(h.downloads.length, 2)
  assert.equal(h.downloader.getState().activeKey, 'ytmusic:3')
})

test('cancelAll aborts active download and clears pending queue', async () => {
  let aborted = false
  const gate = deferred()
  const h = createHarness({
    download: async ({ signal }) => {
      signal.addEventListener('abort', () => {
        aborted = true
        gate.reject(new DOMException('Cancelled', 'AbortError'))
      })
      await gate.promise
    },
  })

  h.play(makeTrack('a'))
  h.downloader.onTrackChanged()
  h.play(makeTrack('b'))
  await flush()
  assert.equal(h.downloader.getState().activeKey, 'ytmusic:a')

  h.downloader.cancelAll()
  await flush()
  assert.equal(aborted, true)
  assert.equal(h.downloader.getState().activeKey, null)
  assert.deepEqual(h.downloader.getState().pendingKeys, [])
})

test('quota error blocks further downloads until freed; regular failure skips only that track', async () => {
  let mode = 'fail'
  const h = createHarness({
    download: async ({ key }) => {
      if (key === 'ytmusic:bad' && mode === 'fail') throw new Error('HTTP 503')
      if (key === 'ytmusic:full' && mode === 'quota') throw new DOMException('Quota exceeded', 'QuotaExceededError')
    },
  })

  h.play(makeTrack('bad'))
  await flush()
  h.downloader.onTrackChanged()
  h.play(makeTrack('ok'))
  await flush()
  // Regular failure marks only 'bad' failed; 'ok' still downloads.
  assert.deepEqual(h.downloads.map((d) => d.key), ['ytmusic:bad', 'ytmusic:ok'])

  mode = 'quota'
  h.downloader.onTrackChanged()
  h.play(makeTrack('full'))
  await flush()
  assert.equal(h.downloader.getState().quotaBlocked, true)

  h.downloader.onTrackChanged()
  h.play(makeTrack('blocked'))
  await flush()
  assert.equal(h.downloads.length, 3)

  h.downloader.onTracksFreed()
  assert.equal(h.downloader.getState().quotaBlocked, false)
  h.downloader.onTrackChanged()
  h.play(makeTrack('after-free'))
  await flush()
  assert.equal(h.downloads.length, 4)
})

test('reset clears quota block, failed keys and pending queue on account switch', async () => {
  const h = createHarness({
    download: async () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    },
  })
  h.play(makeTrack('a'))
  await flush()
  assert.equal(h.downloader.getState().quotaBlocked, true)

  h.downloader.reset()
  assert.equal(h.downloader.getState().quotaBlocked, false)
  assert.equal(h.downloader.getState().activeKey, null)
  assert.deepEqual(h.downloader.getState().pendingKeys, [])
})

test('uiSettingsStore defaults autoDownload to true and persists false across reload', async () => {
  const raw = await readFile(new URL('../src/store/uiSettingsStore.js', import.meta.url), 'utf8')
  const transformed = raw
    .replace(/^import .+\r?\n/gm, '')
    .replace(/export \{ useUiSettingsStore \}/, 'this.useUiSettingsStore = useUiSettingsStore;')

  const storage = new Map()
  const loadStore = () => {
    const context = vm.createContext({
      create,
      isSoftwareRendering: () => false,
      DEFAULT_CD_APPEARANCE: {},
      normalizeCdAppearance: (v) => v,
      restoreCdAppearance: (v) => v || {},
      document: { documentElement: { classList: { toggle() {} } } },
      window: { innerWidth: 1280, matchMedia: () => ({ matches: false }) },
      navigator: { maxTouchPoints: 0 },
      localStorage: {
        getItem: (key) => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
      },
    })
    vm.runInContext(transformed, context)
    return context.useUiSettingsStore
  }

  const store1 = loadStore()
  assert.equal(store1.getState().autoDownload, true)
  store1.getState().toggleAutoDownload()
  assert.equal(store1.getState().autoDownload, false)
  assert.equal(JSON.parse(storage.get('ui-settings')).autoDownload, false)

  const store2 = loadStore()
  assert.equal(store2.getState().autoDownload, false)
  store2.getState().setAutoDownload(true)
  assert.equal(store2.getState().autoDownload, true)
})
