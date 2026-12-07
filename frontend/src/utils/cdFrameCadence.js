// Chassis motion gets every display refresh. Resting playback keeps its rate
// budget; core count must not turn hardware-accelerated motion into 24 fps.
export function createCdFrameCadence() {
  let nextPlaybackDraw = 0
  return {
    shouldRender(at, fps = 60, immediate = false, moving = false) {
      if (moving) return true
      const interval = 1000 / fps
      if (!immediate && at + 1 < nextPlaybackDraw) return false
      nextPlaybackDraw = immediate || nextPlaybackDraw === 0 ? at + interval
        : nextPlaybackDraw + interval * Math.max(1, Math.floor((at - nextPlaybackDraw) / interval) + 1)
      return true
    },
  }
}

// Use an integer number of display refreshes per resting frame. A 144Hz
// display then presents at 72fps with even intervals, rather than alternating
// two/three-refresh holds at 60fps or paying for 144 GPU draws per second.
export function createCdDisplayCadence(minFps = 60) {
  let previous = null, samples = [], interval = 0, divisor = 1, refresh = 0
  return {
    reset() { previous = null; samples = []; interval = 0; divisor = 1; refresh = 0 },
    shouldRender(at, interacting = false) {
      const elapsed = previous == null ? 0 : at - previous
      previous = at
      if (elapsed > 100) { samples = []; interval = 0; divisor = 1; refresh = 0 }
      else if (elapsed >= 2 && elapsed <= 40) samples.push(elapsed)
      if (samples.length >= 24) {
        const sorted = [...samples].sort((a, b) => a - b)
        interval = (sorted[11] + sorted[12]) / 2
        const nextDivisor = Math.max(1, Math.floor(1000 / interval / minFps + 0.04))
        if (nextDivisor !== divisor) refresh = 0
        divisor = nextDivisor
        samples = []
      }
      if (interacting || !interval || divisor === 1) { refresh = 0; return true }
      // Count actual refreshes, not rounded timestamp deadlines. Firefox's
      // timer precision must not introduce an occasional extra held frame.
      return refresh++ % divisor === 0
    },
  }
}
