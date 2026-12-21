import { memo, useEffect, useRef } from 'react'
import CdAmbient from './CdAmbient'
import { useScreen } from '../hooks/useScreen'
import { heavyAnimationsHeld } from '../services/navigation'
import { usePlayerStore } from '../store/playerStore'
import paletteUrl from '../assets/flow-colors.png'
import {
  COLOR_TRANSITION_MS,
  advanceTransition,
  buildPlaybackStops,
  createIdleTransition,
  linearTintToCss,
  playbackProgress,
  samplePlaybackPalette,
  samplePlaybackStops,
  sampleTransition,
} from '../utils/flowAmbientColor'

const MAX_RESOLUTION = 224

function orbitAngle(orbit) {
  const degrees = Number.parseFloat(orbit.style.transform.slice('rotate('.length))
  return (Number.isFinite(degrees) ? degrees : 0) * Math.PI / 180
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
}

export default memo(function FlowAmbient({ paused, coverColor, coverColors }) {
  const { active: screenActive } = useScreen()
  const screenActiveRef = useRef(screenActive)
  screenActiveRef.current = screenActive
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const paintRef = useRef(null)
  const measureRef = useRef(null)
  const dirtyRef = useRef(false)
  const initializedRef = useRef(false)
  const stopsRef = useRef(null)
  const lastProgressRef = useRef(0)
  const transitionRef = useRef(createIdleTransition(null))
  const startTransitionRef = useRef(null)
  const stopTransitionRef = useRef(null)

  const readProgress = () => {
    const { currentTime, duration } = usePlayerStore.getState()
    return playbackProgress(currentTime, duration)
  }

  useEffect(() => {
    const nextStops = buildPlaybackStops(coverColors?.length ? coverColors : coverColor)
    const progress = readProgress()
    const nextTarget = nextStops ? samplePlaybackStops(nextStops, progress) : null
    const instant = !initializedRef.current || !screenActiveRef.current || pausedRef.current || prefersReducedMotion()
    initializedRef.current = true
    const prevTransition =
      transitionRef.current.duration === 0 && stopsRef.current
        ? createIdleTransition(samplePlaybackStops(stopsRef.current, lastProgressRef.current))
        : transitionRef.current
    stopsRef.current = nextStops
    lastProgressRef.current = progress
    const { state, changed } = advanceTransition(prevTransition, nextTarget, performance.now(), {
      instant,
      duration: COLOR_TRANSITION_MS,
    })
    if (!changed) return
    transitionRef.current = state
    if (state.duration > 0) {
      startTransitionRef.current?.()
    } else {
      stopTransitionRef.current?.()
      paintRef.current?.()
    }
  }, [coverColor, coverColors])

  useEffect(() => {
    if ((paused || !screenActive) && transitionRef.current.duration > 0) {
      stopTransitionRef.current?.()
      transitionRef.current = createIdleTransition(transitionRef.current.to)
      if (screenActive) paintRef.current?.()
    }
    if (screenActive && dirtyRef.current) {
      dirtyRef.current = false
      measureRef.current?.()
    }
  }, [paused, screenActive])

  useEffect(() => {
    const root = rootRef.current
    const orbits = root.querySelector('.hero-flow-ambient-orbits')
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    if (!context) return

    const layers = [...orbits.querySelectorAll('.cd-deck-ambient-orbit')].map(orbit => ({
      orbit,
      image: orbit.querySelector('.cd-deck-ambient-artwork'),
    }))
    const main = layers[1]
    const palette = new Image()
    let geometry
    let composed = false
    let transitionRaf = 0

    function stopTransition() {
      if (transitionRaf) {
        cancelAnimationFrame(transitionRaf)
        transitionRaf = 0
      }
    }

    function paint() {
      const sampled = sampleTransition(transitionRef.current, performance.now())
      if (sampled.done && transitionRef.current.duration > 0) {
        transitionRef.current = createIdleTransition(transitionRef.current.to)
      }
      if (!geometry || (sampled.needsPalette && !palette.naturalWidth) || layers.some(({ image }) => !image.complete || !image.naturalWidth)) return

      const { scaleX, scaleY, paletteSize, drift } = geometry
      context.resetTransform()
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.globalCompositeOperation = 'source-over'

      // Use the player's existing orbit geometry and images, including their baked blur.
      for (const { orbit, image, box } of layers) {
        const { x, y, width, height, stretchX, stretchY, opacity } = box
        context.setTransform(scaleX * stretchX, 0, 0, scaleY * stretchY, scaleX * x, scaleY * y)
        context.rotate(orbitAngle(orbit))
        context.globalAlpha = opacity
        context.drawImage(image, -width / 2, -height / 2, width, height)
      }

      context.globalAlpha = 1
      context.globalCompositeOperation = 'source-in'
      const phase = orbitAngle(main.orbit)

      function paintPaletteGradient(paletteStops, progress, alpha = 1, composite = 'source-in') {
        const colors = samplePlaybackPalette(paletteStops, progress)
        if (!colors) return
        const [c0, c1, c2] = colors.map(linearTintToCss)
        const angle = phase * 0.45 + 0.65
        const cx = canvas.width / 2
        const cy = canvas.height / 2
        const reach = Math.hypot(cx, cy)
        const dx = Math.cos(angle) * reach
        const dy = Math.sin(angle) * reach

        const linear = context.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy)
        linear.addColorStop(0, c0)
        linear.addColorStop(0.5, c1)
        linear.addColorStop(1, c2)
        context.globalCompositeOperation = composite
        context.globalAlpha = alpha
        context.fillStyle = linear
        context.fillRect(0, 0, canvas.width, canvas.height)

        // Secondary drifting radial lobe for organic multi-hue depth.
        const lobeX = cx + Math.sin(phase * 0.9) * canvas.width * 0.24
        const lobeY = cy + Math.cos(phase * 0.6) * canvas.height * 0.2
        const lobeR = Math.max(canvas.width, canvas.height) * 0.62
        const radial = context.createRadialGradient(lobeX, lobeY, 0, lobeX, lobeY, lobeR)
        const transparent = c2.replace('rgb(', 'rgba(').replace(')', ', 0)')
        radial.addColorStop(0, c2)
        radial.addColorStop(0.55, c1.replace('rgb(', 'rgba(').replace(')', ', 0.35)'))
        radial.addColorStop(1, transparent)
        context.globalCompositeOperation = 'source-atop'
        context.globalAlpha = alpha * 0.62
        context.fillStyle = radial
        context.fillRect(0, 0, canvas.width, canvas.height)
      }

      if (!sampled.needsPalette) {
        context.resetTransform()
        if (stopsRef.current) {
          const progress = readProgress()
          lastProgressRef.current = progress
          if (sampled.done) {
            paintPaletteGradient(stopsRef.current, progress, 1, 'source-in')
          } else {
            context.fillStyle = sampled.fillColor
            context.fillRect(0, 0, canvas.width, canvas.height)
            paintPaletteGradient(stopsRef.current, progress, 0.72, 'source-atop')
          }
        } else {
          context.fillStyle = sampled.fillColor
          context.fillRect(0, 0, canvas.width, canvas.height)
        }
      } else {
        const x = main.box.x + drift * 0.10 * Math.sin(2 * phase)
        const y = main.box.y + drift * 0.07 * Math.sin(phase)
        context.setTransform(scaleX, 0, 0, scaleY, 0, 0)
        context.drawImage(palette, x - paletteSize / 2, y - paletteSize / 2, paletteSize, paletteSize)
        if (sampled.overlayColor && sampled.overlayAlpha > 0) {
          context.resetTransform()
          context.globalCompositeOperation = 'source-atop'
          context.globalAlpha = sampled.overlayAlpha
          context.fillStyle = sampled.overlayColor
          context.fillRect(0, 0, canvas.width, canvas.height)
        }
      }

      context.globalAlpha = 1
      context.globalCompositeOperation = 'source-over'

      if (!composed) {
        root.dataset.flowComposed = ''
        composed = true
      }
    }

    function stepTransition() {
      transitionRaf = 0
      paint()
      if (transitionRef.current.duration > 0) {
        transitionRaf = requestAnimationFrame(stepTransition)
      }
    }

    function startTransition() {
      paint()
      if (!transitionRaf && transitionRef.current.duration > 0) {
        transitionRaf = requestAnimationFrame(stepTransition)
      }
    }

    function measure() {
      if (!screenActiveRef.current) {
        dirtyRef.current = true
        return
      }
      dirtyRef.current = false
      const bounds = root.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return

      for (const layer of layers) {
        const { orbit } = layer
        const rect = orbit.getBoundingClientRect()
        const scale = getComputedStyle(orbit).getPropertyValue('scale')
        const [stretchX = 1, stretchY = stretchX] = scale.trim().split(/\s+/).map(Number).filter(value => value > 0)
        const ambient = orbit.parentElement
        layer.box = {
          x: rect.x + rect.width / 2 - bounds.x,
          y: rect.y + rect.height / 2 - bounds.y,
          width: orbit.offsetWidth,
          height: orbit.offsetHeight,
          stretchX,
          stretchY,
          opacity: Number(getComputedStyle(ambient).opacity) * Number(getComputedStyle(ambient.parentElement).opacity),
        }
      }

      const ratio = MAX_RESOLUTION / Math.max(bounds.width, bounds.height)
      const width = Math.max(1, Math.round(bounds.width * ratio))
      const height = Math.max(1, Math.round(bounds.height * ratio))
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height

      const drift = Math.min(orbits.clientWidth, orbits.clientHeight)
      geometry = {
        scaleX: width / bounds.width,
        scaleY: height / bounds.height,
        paletteSize: Math.max(main.box.width * Math.SQRT2, Math.hypot(bounds.width, bounds.height) + drift * 0.24),
        drift,
      }
      paint()
    }

    // Coalesce bursty orbit style mutations (3 orbits) and cap ambient redraws (~12 Hz).
    let lastOrbitPaintAt = 0
    let scheduledOrbitPaint = 0
    const MIN_ORBIT_PAINT_MS = 80
    const scheduleOrbitPaint = () => {
      if (scheduledOrbitPaint) return
      const now = performance.now()
      const wait = Math.max(0, MIN_ORBIT_PAINT_MS - (now - lastOrbitPaintAt))
      if (!wait) {
        lastOrbitPaintAt = now
        paint()
        return
      }
      scheduledOrbitPaint = window.setTimeout(() => {
        scheduledOrbitPaint = 0
        lastOrbitPaintAt = performance.now()
        paint()
      }, wait)
    }
    const motionObserver = new MutationObserver(scheduleOrbitPaint)
    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    paintRef.current = paint
    measureRef.current = measure
    startTransitionRef.current = startTransition
    stopTransitionRef.current = stopTransition
    for (const { orbit, image } of layers) {
      motionObserver.observe(orbit, { attributes: true, attributeFilter: ['style'] })
      resizeObserver?.observe(orbit)
      image.addEventListener('load', paint)
    }
    if (resizeObserver) resizeObserver.observe(root)
    else window.addEventListener('resize', measure)
    const unsubscribeProgress = usePlayerStore.subscribe((state) => {
      if (!screenActiveRef.current || pausedRef.current || heavyAnimationsHeld()) return
      if (!stopsRef.current || transitionRef.current.duration > 0) return
      const next = playbackProgress(state.currentTime, state.duration)
      if (Math.abs(next - lastProgressRef.current) >= 0.005) {
        paint()
      }
    })
    palette.addEventListener('load', paint)
    palette.src = paletteUrl
    measure()

    return () => {
      unsubscribeProgress()
      stopTransition()
      if (scheduledOrbitPaint) {
        window.clearTimeout(scheduledOrbitPaint)
        scheduledOrbitPaint = 0
      }
      paintRef.current = null
      measureRef.current = null
      startTransitionRef.current = null
      stopTransitionRef.current = null
      motionObserver.disconnect()
      if (resizeObserver) resizeObserver.disconnect()
      else window.removeEventListener('resize', measure)
      palette.removeEventListener('load', paint)
      for (const { image } of layers) image.removeEventListener('load', paint)
      delete root.dataset.flowComposed
    }
  }, [])

  return (
    <div ref={rootRef} className="hero-flow-ambient" aria-hidden="true">
      <div className="hero-flow-ambient-orbits">
        <div className="hero-flow-ambient-depth">
          <CdAmbient blur={22} paused={paused} />
        </div>
        <CdAmbient paused={paused} />
        <div className="hero-flow-ambient-secondary">
          <CdAmbient blur={3} paused={paused} />
        </div>
      </div>
      <canvas ref={canvasRef} className="flow-ambient-canvas" />
    </div>
  )
})
