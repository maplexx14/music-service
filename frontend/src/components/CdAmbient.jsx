import { memo, useEffect, useRef } from 'react'
import ambientMask from '../assets/cd-ambient-rays.png'
import { heavyAnimationsHeld, onHeavyAnimationsHold } from '../services/navigation'

// Share a 20 Hz clock: compositor animations of these oversized translucent
// layers otherwise make the GPU blend them at the monitor's full refresh rate.
const orbitSubscribers = new Set()
let orbitTimer = null
function subscribeOrbit(callback) {
  orbitSubscribers.add(callback)
  const tick = () => {
    const at = performance.now()
    for (const subscriber of orbitSubscribers) subscriber(at)
    orbitTimer = orbitSubscribers.size ? setTimeout(tick, 50) : null
  }
  if (orbitTimer === null) orbitTimer = setTimeout(tick, 50)
  return () => {
    orbitSubscribers.delete(callback)
    if (!orbitSubscribers.size) { clearTimeout(orbitTimer); orbitTimer = null }
  }
}

// Keep the orbit mounted across tracks so its rotation never jumps back to zero.
export default memo(function CdAmbient({ paused, blur = 0 }) {
  const rootRef = useRef(null)
  const artworkRef = useRef(null)
  const orbitElapsedRef = useRef(0)
  useEffect(() => {
    const root = rootRef.current, artwork = artworkRef.current
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const context = canvas.getContext('2d')
    if (!context) return
    const mask = new Image()
    let disposed = false, lastPaint = ''
    const paint = () => {
      if (disposed || !mask.complete || !mask.naturalWidth) return
      const color = getComputedStyle(root).getPropertyValue('--cd-ambient-accent').trim() || '#c4b0f0'
      // Bake blur into the small texture once, rather than filtering a large
      // rotating surface. Match the CSS radius at the current display size.
      const radius = blur * canvas.width / Math.max(artwork.clientWidth, canvas.width)
      const paintKey = `${color}:${radius.toFixed(3)}`
      if (paintKey === lastPaint) return
      lastPaint = paintKey
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.filter = radius ? `blur(${radius}px)` : 'none'
      context.drawImage(mask, 0, 0, canvas.width, canvas.height)
      context.filter = 'none'
      // Resolve the color mask once. Firefox otherwise recomposites the large
      // CSS mask surface on every orbit refresh, even though its pixels match.
      context.globalCompositeOperation = 'source-in'
      context.globalAlpha = 0.75
      context.fillStyle = color
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.globalCompositeOperation = 'source-over'
      context.globalAlpha = 1
      artwork.src = canvas.toDataURL('image/png')
    }
    mask.onload = paint
    mask.src = ambientMask
    const observer = new MutationObserver(paint)
    const hero = root.closest('.hero-section')
    if (hero) observer.observe(hero, { attributes: true, attributeFilter: ['style'] })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
    const resize = blur && typeof ResizeObserver === 'function' ? new ResizeObserver(paint) : null
    resize?.observe(artwork)
    return () => { disposed = true; mask.onload = null; observer.disconnect(); resize?.disconnect() }
  }, [blur])
  useEffect(() => {
    const root = rootRef.current
    const orbit = root.querySelector('.cd-deck-ambient-orbit')
    const style = getComputedStyle(orbit)
    const duration = parseFloat(style.getPropertyValue('--cd-ambient-duration')) * 1000 || 40000
    const phase = parseFloat(style.getPropertyValue('--cd-ambient-phase')) || 0
    const direction = parseFloat(style.getPropertyValue('--cd-ambient-direction')) || 1
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    let previous = 0, unsubscribe = null
    const paintOrbit = () => {
      orbit.style.transform = `rotate(${direction * (phase + orbitElapsedRef.current / duration * 360)}deg)`
    }
    paintOrbit()
    let inViewport = true
    let held = heavyAnimationsHeld()
    let scrolling = false
    let scrollIdleTimer = 0
    const sync = () => {
      const stopped = paused || held || scrolling || document.hidden || !inViewport || reducedMotion.matches
      root.dataset.paused = stopped ? 'true' : 'false'
      if (stopped) { unsubscribe?.(); unsubscribe = null }
      else if (!unsubscribe) {
        previous = performance.now()
        unsubscribe = subscribeOrbit(at => {
          orbitElapsedRef.current = (orbitElapsedRef.current + at - previous) % duration
          previous = at
          paintOrbit()
        })
      }
    }
    sync()
    const onScroll = () => {
      if (!scrolling) {
        scrolling = true
        sync()
      }
      clearTimeout(scrollIdleTimer)
      scrollIdleTimer = setTimeout(() => {
        scrolling = false
        sync()
      }, 180)
    }
    document.addEventListener('scroll', onScroll, { passive: true, capture: true })
    const offHold = onHeavyAnimationsHold((value) => {
      held = value
      sync()
    })
    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => { inViewport = entry.isIntersecting; sync() })
      : null
    observer?.observe(root)
    document.addEventListener('visibilitychange', sync)
    reducedMotion.addEventListener('change', sync)
    return () => {
      unsubscribe?.()
      offHold()
      clearTimeout(scrollIdleTimer)
      document.removeEventListener('scroll', onScroll, { capture: true })
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reducedMotion.removeEventListener('change', sync)
    }
  }, [paused])

  return <div ref={rootRef} className="cd-deck-ambient" aria-hidden="true" data-paused={paused ? 'true' : undefined}>
    <div className="cd-deck-ambient-orbit">
      <img ref={artworkRef} alt="" width="256" height="256" className="cd-deck-ambient-artwork" data-visible="true" />
    </div>
  </div>
})
