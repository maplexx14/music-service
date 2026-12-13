import assert from 'node:assert/strict'
import test from 'node:test'
import {
  COLOR_TRANSITION_MS,
  PALETTE_LUMINANCE,
  advanceTransition,
  buildPlaybackStops,
  createIdleTransition,
  easeOutCubic,
  lerpLinearTint,
  linearTintToCss,
  matchGlowLuminance,
  playbackProgress,
  samplePlaybackPalette,
  samplePlaybackStops,
  sampleTransition,
} from '../src/utils/flowAmbientColor.js'

function linearLuminance([r, g, b]) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

test('matchGlowLuminance matches target luminance and rejects invalid values', () => {
  const samples = ['#000000', '#ffffff', '#0044ff', '#ff8800', '#12ab34', '#7f7f7f']
  for (const hex of samples) {
    const tint = matchGlowLuminance(hex)
    assert.ok(Array.isArray(tint) && tint.length === 3, `expected RGB tuple for ${hex}`)
    assert.ok(
      Math.abs(linearLuminance(tint) - PALETTE_LUMINANCE) < 1e-4,
      `expected luminance near ${PALETTE_LUMINANCE} for ${hex}, got ${linearLuminance(tint)}`,
    )
  }

  assert.equal(matchGlowLuminance(null), null)
  assert.equal(matchGlowLuminance(''), null)
  assert.equal(matchGlowLuminance('#fff'), null)
  assert.equal(matchGlowLuminance('rgb(1, 2, 3)'), null)
  assert.equal(matchGlowLuminance('#zzzzzz'), null)
})

test('lerpLinearTint preserves constant luminance across complementary hues', () => {
  const blue = matchGlowLuminance('#0044ff')
  const orange = matchGlowLuminance('#ff8800')
  for (const t of [0.25, 0.5, 0.75]) {
    const mid = lerpLinearTint(blue, orange, t)
    assert.ok(Math.abs(linearLuminance(mid) - PALETTE_LUMINANCE) < 1e-4)
  }
})

test('linearTintToCss produces valid clamped rgb strings', () => {
  const css = linearTintToCss(matchGlowLuminance('#0044ff'))
  assert.match(css, /^rgb\(\d+, \d+, \d+\)$/)

  assert.equal(linearTintToCss([-1, 0.5, 10]), 'rgb(0, 255, 255)')
})

test('advanceTransition snaps instantly when requested', () => {
  const blue = matchGlowLuminance('#0044ff')
  const { state, changed } = advanceTransition(createIdleTransition(null), blue, 1000, { instant: true })
  assert.equal(changed, true)
  assert.equal(state.duration, 0)

  const sampled = sampleTransition(state, 1000)
  assert.equal(sampled.done, true)
  assert.equal(sampled.needsPalette, false)
  assert.equal(sampled.fillColor, linearTintToCss(blue))
})

test('tint to tint interpolates smoothly and completes at duration', () => {
  const blue = matchGlowLuminance('#0044ff')
  const orange = matchGlowLuminance('#ff8800')
  const start = createIdleTransition(blue)
  const { state, changed } = advanceTransition(start, orange, 100)
  assert.equal(changed, true)
  assert.equal(state.duration, COLOR_TRANSITION_MS)

  const mid = sampleTransition(state, 100 + COLOR_TRANSITION_MS / 2)
  assert.equal(mid.done, false)
  assert.equal(mid.needsPalette, false)
  assert.equal(mid.fillColor, linearTintToCss(lerpLinearTint(blue, orange, easeOutCubic(0.5))))
  assert.notEqual(mid.fillColor, linearTintToCss(blue))
  assert.notEqual(mid.fillColor, linearTintToCss(orange))

  const end = sampleTransition(state, 100 + COLOR_TRANSITION_MS)
  assert.equal(end.done, true)
  assert.equal(end.fillColor, linearTintToCss(orange))
})

test('interrupting tint transition starts from the current mid-transition color', () => {
  const blue = matchGlowLuminance('#0044ff')
  const orange = matchGlowLuminance('#ff8800')
  const green = matchGlowLuminance('#22cc55')

  const first = advanceTransition(createIdleTransition(blue), orange, 0).state
  const interruptAt = COLOR_TRANSITION_MS / 2
  const expectedMid = lerpLinearTint(blue, orange, easeOutCubic(0.5))

  const second = advanceTransition(first, green, interruptAt).state
  assert.equal(second.startTime, interruptAt)
  const atInterrupt = sampleTransition(second, interruptAt)
  assert.equal(atInterrupt.done, false)
  assert.equal(atInterrupt.fillColor, linearTintToCss(expectedMid))

  const done = sampleTransition(second, interruptAt + COLOR_TRANSITION_MS)
  assert.equal(done.done, true)
  assert.equal(done.fillColor, linearTintToCss(green))
})

test('palette and tint crossfades change overlayAlpha monotonically', () => {
  const purple = matchGlowLuminance('#8844ff')

  const toTint = advanceTransition(createIdleTransition(null), purple, 0).state
  const p1 = sampleTransition(toTint, 0)
  const p2 = sampleTransition(toTint, COLOR_TRANSITION_MS * 0.5)
  const p3 = sampleTransition(toTint, COLOR_TRANSITION_MS)

  assert.equal(p1.needsPalette, true)
  assert.equal(p1.overlayAlpha, 0)
  assert.equal(p2.needsPalette, true)
  assert.ok(p2.overlayAlpha > 0 && p2.overlayAlpha < 1)
  assert.equal(p3.done, true)
  assert.equal(p3.needsPalette, false)
  assert.equal(p3.fillColor, linearTintToCss(purple))

  const toPalette = advanceTransition(createIdleTransition(purple), null, 0).state
  const r1 = sampleTransition(toPalette, 0)
  const r2 = sampleTransition(toPalette, COLOR_TRANSITION_MS * 0.5)
  const r3 = sampleTransition(toPalette, COLOR_TRANSITION_MS)

  assert.equal(r1.needsPalette, true)
  assert.equal(r1.overlayAlpha, 1)
  assert.equal(r2.needsPalette, true)
  assert.ok(r2.overlayAlpha > 0 && r2.overlayAlpha < 1)
  assert.equal(r3.done, true)
  assert.equal(r3.needsPalette, true)
  assert.equal(r3.overlayAlpha, 0)
})

test('buildPlaybackStops and samplePlaybackStops evolve smoothly at constant luminance', () => {
  const stops = buildPlaybackStops(['#ff8800', '#0044ff', '#001144'])
  assert.equal(stops.length, 4)
  assert.deepEqual(stops[0], matchGlowLuminance('#0044ff'))
  assert.deepEqual(stops[1], matchGlowLuminance('#ff8800'))

  const colors = [0, 0.2, 0.3333, 0.6667, 1].map((p) => {
    const tint = samplePlaybackStops(stops, p)
    assert.ok(Math.abs(linearLuminance(tint) - PALETTE_LUMINANCE) < 1e-4)
    return linearTintToCss(tint)
  })
  assert.notEqual(colors[0], colors[2])
  assert.notEqual(colors[2], colors[3])

  const singleStops = buildPlaybackStops('#222222')
  assert.equal(singleStops.length, 4)
  assert.notEqual(
    linearTintToCss(samplePlaybackStops(singleStops, 0)),
    linearTintToCss(samplePlaybackStops(singleStops, 0.5)),
  )
  assert.equal(buildPlaybackStops(null), null)
})

test('samplePlaybackPalette returns three distinct luminance-matched colors', () => {
  const stops = buildPlaybackStops(['#ff8800', '#0044ff', '#001144'])
  const palette = samplePlaybackPalette(stops, 0.25)
  assert.equal(palette.length, 3)
  const css = palette.map((tint) => {
    assert.ok(Math.abs(linearLuminance(tint) - PALETTE_LUMINANCE) < 1e-4)
    return linearTintToCss(tint)
  })
  assert.notEqual(css[0], css[1])
  assert.notEqual(css[1], css[2])
  assert.equal(samplePlaybackPalette(null, 0), null)
})

test('playbackProgress clamps known duration and wraps unknown duration', () => {
  assert.equal(playbackProgress(30, 120), 0.25)
  assert.equal(playbackProgress(200, 120), 1)
  assert.equal(playbackProgress(-5, 120), 0)
  assert.equal(playbackProgress(90, 0), 0.5)
  assert.equal(playbackProgress(270, 0), 0.5)
})
