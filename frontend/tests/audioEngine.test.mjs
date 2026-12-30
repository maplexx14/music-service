import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'
import { transform } from 'esbuild'

const source = await readFile(new URL('../src/services/audioEngine.js', import.meta.url), 'utf8')
const { code } = await transform(source, { format: 'cjs', target: 'es2020' })
const engineScript = new vm.Script(`(function (module, exports, require) {\n${code}\n})`, {
  filename: 'audioEngine.js',
})
const url = '/api/ytdlp/stream/example'

class AudioStub extends EventTarget {
  HAVE_FUTURE_DATA = 3
  NETWORK_LOADING = 2
  src = ''
  currentTime = 0
  readyState = 0
  networkState = 0
  paused = true
  loads = 0
  setAttribute() {}
  removeAttribute(name) { if (name === 'src') this.src = '' }
  pause() { this.paused = true }
  load() {
    this.loads++
    this.networkState = this.src ? this.NETWORK_LOADING : 0
  }
}

function mount({ hidden = false } = {}) {
  const document = Object.assign(new EventTarget(), { hidden })
  const context = vm.createContext({
    performance, Date, setTimeout, clearTimeout, URL, Audio: AudioStub,
    document, window: { location: { href: 'https://player.test/' } },
  })
  const noop = () => {}
  const module = { exports: {} }
  engineScript.runInContext(context)(module, module.exports, () => ({
    diag: noop, snapshotAudio: noop, noteSpan: noop,
  }))
  const engine = module.exports
  const previous = engine.getActive()
  previous.src = 'https://player.test/previous'
  previous.paused = false
  engine.setVolume(0.42)
  assert.equal(engine.preload(url), true)
  const next = engine.getIdle()
  assert.equal(next.loads, 1)
  return { engine, previous, next, document }
}

test('foreground skip keeps the pending request, pauses the old slot and reports one swap', () => {
  const { engine, previous, next } = mount()
  let idleReady = 0
  const swaps = []
  engine.onIdleReady(() => idleReady++)
  engine.onSwap(() => swaps.push(engine.getActive()))
  assert.equal(engine.swapTo(url), null)
  assert.equal(engine.takeLoading(url), next)
  assert.deepEqual(swaps, [next])
  assert.equal(previous.paused, true)
  assert.equal(previous.src, '')
  assert.equal(engine.getIdle(), previous)
  assert.equal(next.volume, 0.42)
  engine.clearStalePreload(null)
  assert.equal(next.loads, 1)
  assert.equal(next.src, 'https://player.test' + url)
  next.dispatchEvent(new Event('canplay'))
  assert.equal(idleReady, 0)
  assert.equal(engine.finishSwap(), false)
  assert.equal(engine.preload('/other'), true)
  assert.equal(previous.src, 'https://player.test/other')
})

test('background waits until the idle slot can play and retains the previous session', () => {
  const { engine, previous, next } = mount({ hidden: true })
  next.readyState = 2
  assert.equal(engine.takeLoading(url), null)
  assert.equal(engine.swapTo(url), null)
  assert.equal(engine.getActive(), previous)
  assert.equal(previous.paused, false)
  next.readyState = next.HAVE_FUTURE_DATA
  assert.equal(engine.isReady(url), true)
  assert.equal(engine.takeLoading(url), null)
  assert.equal(engine.swapTo(url), next)
  assert.equal(engine.takeLoading(previous.src), null)
  assert.equal(previous.paused, false)
  next.dispatchEvent(new Event('playing'))
  assert.equal(previous.paused, true)
  assert.equal(next.loads, 1)
})

test('stale requests, seeks, network suspension and media errors are not adopted', () => {
  for (const [source, attrs] of [
    [url + '?quality=low', {}],
    [url, { seeking: true }],
    [url, { currentTime: 9 }],
    [url, { paused: false }],
    [url, { networkState: 1 }],
    [url, { error: { code: 2 } }],
    [url, { error: { code: 2 }, readyState: 4 }],
  ]) {
    const { engine, previous, next } = mount()
    Object.assign(next, attrs)
    assert.equal(engine.takeLoading(source), null)
    assert.equal(engine.swapTo(source), null)
    assert.equal(engine.isReady(source), false)
    assert.equal(engine.getActive(), previous)
    assert.equal(previous.paused, false)
  }
})

test('buffer at EOF after a seek does not cover a gap ahead of the playhead', () => {
  const { engine } = mount()
  const el = { currentTime: 5, duration: 180, buffered: {
    length: 2, start: i => [0, 170][i], end: i => [6, 179.9][i],
  } }
  assert.equal(engine.bufferedAhead(el), 1)
  assert.equal(engine.isFullyBuffered(el), false)
  el.currentTime = 171
  assert.equal(engine.isFullyBuffered(el), true)
})
