import { hslToHex, rgbToHsl } from './coverColor.js'

export const SAMPLE_OPACITY = 0.56
export const BACKDROP_CONTRIBUTION = 23 / 255 * (1 - SAMPLE_OPACITY)
// The baked palette's mean linear luminance at the rays' sample opacity.
export const PALETTE_LUMINANCE = 0.147
export const COLOR_TRANSITION_MS = 900

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i

export function srgbToLinear(value) {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

export function linearToSrgb(value) {
  const safe = Math.max(0, value)
  return safe <= 0.0031308 ? safe * 12.92 : 1.055 * safe ** (1 / 2.4) - 0.055
}

export function matchGlowLuminance(color) {
  if (typeof color !== 'string') return null
  const normalized = color.trim()
  if (!HEX_COLOR_RE.test(normalized)) return null

  const channels = [1, 3, 5].map(offset => {
    const channel = parseInt(normalized.slice(offset, offset + 2), 16) / 255
    return srgbToLinear(BACKDROP_CONTRIBUTION + channel * SAMPLE_OPACITY)
  })
  const [red, green, blue] = channels
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue
  const neutral = srgbToLinear(BACKDROP_CONTRIBUTION + (luminance < PALETTE_LUMINANCE ? SAMPLE_OPACITY : 0))
  const denom = neutral - luminance
  const amount = Math.abs(denom) < 1e-6 ? 0 : (PALETTE_LUMINANCE - luminance) / denom

  return channels.map(channel => channel + (neutral - channel) * amount)
}

export function linearTintToCss(linearRgb) {
  const channels = linearRgb.map(channel => {
    const displayed = linearToSrgb(Math.max(0, channel))
    return Math.round(Math.min(255, Math.max(0, (displayed - BACKDROP_CONTRIBUTION) * 255 / SAMPLE_OPACITY)))
  })
  return `rgb(${channels.join(', ')})`
}

export function lerpLinearTint(from, to, t) {
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  ]
}

export function easeOutCubic(t) {
  const clamped = Math.min(1, Math.max(0, t))
  return 1 - (1 - clamped) ** 3
}

export function sameLinearTint(a, b) {
  if (a === b) return true
  if (!a || !b) return false
  return Math.max(
    Math.abs(a[0] - b[0]),
    Math.abs(a[1] - b[1]),
    Math.abs(a[2] - b[2]),
  ) < 1e-5
}

export function createIdleTransition(tint) {
  return { from: tint, to: tint, startTime: 0, duration: 0 }
}

export function advanceTransition(prev, nextTarget, now, { instant = false, duration = COLOR_TRANSITION_MS } = {}) {
  if (sameLinearTint(prev.to, nextTarget) && (prev.duration === 0 || !instant)) {
    return { state: prev, changed: false }
  }

  if (instant || duration <= 0) {
    return { state: createIdleTransition(nextTarget), changed: true }
  }

  const rawT = prev.duration > 0 ? Math.min(1, Math.max(0, (now - prev.startTime) / prev.duration)) : 1
  const easedT = rawT >= 1 ? 1 : easeOutCubic(rawT)

  let currentFrom = null
  let startTime = now

  if (prev.from && prev.to) {
    currentFrom = easedT >= 1 ? prev.to : lerpLinearTint(prev.from, prev.to, easedT)
  } else if (!prev.from && prev.to) {
    if (nextTarget === null) {
      currentFrom = prev.to
      startTime = now - (1 - easedT) * duration
    } else {
      currentFrom = easedT < 0.15 ? null : prev.to
    }
  } else if (prev.from && !prev.to) {
    if (nextTarget !== null) {
      currentFrom = easedT > 0.85 ? null : prev.from
    }
  }

  return {
    state: { from: currentFrom, to: nextTarget, startTime, duration },
    changed: true,
  }
}

export function sampleTransition(state, now) {
  const rawT = state.duration > 0 ? Math.min(1, Math.max(0, (now - state.startTime) / state.duration)) : 1
  const done = rawT >= 1
  const easedT = done ? 1 : easeOutCubic(rawT)
  const { from, to } = state

  if (from && to) {
    return {
      done,
      needsPalette: false,
      fillColor: linearTintToCss(done ? to : lerpLinearTint(from, to, easedT)),
      overlayColor: null,
      overlayAlpha: 0,
    }
  }

  if (!from && !to) {
    return {
      done: true,
      needsPalette: true,
      fillColor: null,
      overlayColor: null,
      overlayAlpha: 0,
    }
  }

  if (!from && to) {
    if (done) {
      return {
        done: true,
        needsPalette: false,
        fillColor: linearTintToCss(to),
        overlayColor: null,
        overlayAlpha: 0,
      }
    }
    return {
      done: false,
      needsPalette: true,
      fillColor: null,
      overlayColor: linearTintToCss(to),
      overlayAlpha: easedT,
    }
  }

  if (done) {
    return {
      done: true,
      needsPalette: true,
      fillColor: null,
      overlayColor: null,
      overlayAlpha: 0,
    }
  }

  return {
    done: false,
    needsPalette: true,
    fillColor: null,
    overlayColor: linearTintToCss(from),
    overlayAlpha: 1 - easedT,
  }
}

function hexToRgb(hex) {
  return [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16))
}

function hueDistance(a, b) {
  const diff = Math.abs(a - b) % 360
  return diff > 180 ? 360 - diff : diff
}

export function buildPlaybackStops(coverColors) {
  const list = Array.isArray(coverColors) ? coverColors : coverColors ? [coverColors] : []
  const primaryHex = (list[1] || list[0] || '').trim()
  const primaryTint = matchGlowLuminance(primaryHex)
  if (!primaryTint) return null

  const [h, s, l] = rgbToHsl(...hexToRgb(primaryHex))
  const workS = Math.max(s, 0.38)
  const workL = Math.min(0.66, Math.max(0.42, l))

  const secondaryHex = list.length >= 2 && typeof list[0] === 'string' ? list[0].trim() : ''
  let secondaryTint = null
  if (HEX_COLOR_RE.test(secondaryHex)) {
    const [secH, secS] = rgbToHsl(...hexToRgb(secondaryHex))
    if (hueDistance(h, secH) >= 20 && secS >= 0.15) {
      secondaryTint = matchGlowLuminance(secondaryHex)
    }
  }

  return [
    primaryTint,
    secondaryTint || matchGlowLuminance(hslToHex((h + 48) % 360, workS, workL)),
    matchGlowLuminance(hslToHex((h - 54 + 360) % 360, workS, workL)),
    matchGlowLuminance(hslToHex((h + 28) % 360, workS, workL)),
  ]
}

export function samplePlaybackStops(stops, progress) {
  if (!Array.isArray(stops) || stops.length === 0) return null
  if (stops.length === 1) return stops[0]
  const clamped = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0))
  const scaled = clamped * (stops.length - 1)
  const idx = Math.min(stops.length - 2, Math.floor(scaled))
  const local = scaled - idx
  const smooth = local * local * (3 - 2 * local)
  return lerpLinearTint(stops[idx], stops[idx + 1], smooth)
}

export function samplePlaybackStopsCyclic(stops, progress) {
  if (!Array.isArray(stops) || stops.length === 0) return null
  if (stops.length === 1) return stops[0]
  const raw = Number.isFinite(progress) ? progress : 0
  const wrapped = ((raw % 1) + 1) % 1
  const scaled = wrapped * stops.length
  const idx = Math.floor(scaled) % stops.length
  const nextIdx = (idx + 1) % stops.length
  const local = scaled - Math.floor(scaled)
  const smooth = local * local * (3 - 2 * local)
  return lerpLinearTint(stops[idx], stops[nextIdx], smooth)
}

export function samplePlaybackPalette(stops, progress) {
  if (!Array.isArray(stops) || stops.length === 0) return null
  return [
    samplePlaybackStopsCyclic(stops, progress),
    samplePlaybackStopsCyclic(stops, progress + 1 / 3),
    samplePlaybackStopsCyclic(stops, progress + 2 / 3),
  ]
}

export function playbackProgress(currentTime, duration) {
  const time = Number.isFinite(currentTime) && currentTime > 0 ? currentTime : 0
  if (Number.isFinite(duration) && duration > 0) {
    return Math.min(1, Math.max(0, time / duration))
  }
  return (time % 180) / 180
}
