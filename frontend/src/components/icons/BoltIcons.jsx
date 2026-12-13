import { forwardRef, useId, useLayoutEffect, useMemo, useRef } from 'react'
import { animateIcon, canAnimateIcons, registerAnimatedIcon } from '../../services/iconMotion'
import { boltIconMarkup, boltSolidIcons, playBoltIcon, readTransportPaths } from './boltIconArtwork'

const controls = 'button, a[href], [role="button"], [data-fast-tap]'
const transportPresses = new WeakMap()
const navigationIcons = new Set(['home', 'search', 'heart', 'library'])

function boltIcon(name, drawing, slug = drawing) {
  const solid = boltSolidIcons.has(drawing)
  const transport = drawing === 'play' || drawing === 'pause'
  const Icon = forwardRef(function BoltIcon({
    size = 24, color = 'currentColor', strokeWidth = drawing === 'heart' ? 2.25 : 2.05,
    absoluteStrokeWidth = false, fill = 'none', className = '', ...props
  }, forwardedRef) {
    const svgRef = useRef(null)
    const id = useId()
    const artwork = useMemo(() => ({ __html: boltIconMarkup(drawing, `bolt-icon-${id.replace(/:/g, '')}`) }), [id])

    useLayoutEffect(() => {
      const svg = svgRef.current
      const control = svg.closest(controls)
      const pressed = transport && transportPresses.get(control)
      let handoff = pressed && pressed.drawing !== drawing && performance.now() - pressed.time < 220 ? pressed.paths : null
      if (handoff) transportPresses.delete(control)

      let playback = null
      const stopAnimation = () => {
        playback?.cancel()
        playback = null
      }
      const startAnimation = () => {
        if (!canAnimateIcons() || typeof svg.animate !== 'function' || svg.closest('[data-icon-motion="off"]')) return
        if (transport && control && !handoff) {
          transportPresses.set(control, { drawing, paths: readTransportPaths(svg), time: performance.now() })
        }
        if (playback) return playback.finished

        const current = playBoltIcon(svg, drawing, handoff)
        handoff = null
        playback = current
        return current.finished.then(() => {
          if (playback === current) playback = null
        })
      }

      const unregister = registerAnimatedIcon(svg, { startAnimation, stopAnimation })
      if (typeof forwardedRef === 'function') forwardedRef(svg)
      else if (forwardedRef) forwardedRef.current = svg
      // The button can replace Play with Pause during the same pointer action.
      if (handoff) animateIcon(svg)

      return () => {
        unregister()
        if (typeof forwardedRef === 'function') forwardedRef(null)
        else if (forwardedRef) forwardedRef.current = null
      }
    }, [forwardedRef])

    const paint = solid ? (fill === 'none' ? color : fill) : navigationIcons.has(drawing) ? fill : 'none'
    const weight = absoluteStrokeWidth && Number(size) > 0 ? strokeWidth * 24 / Number(size) : strokeWidth
    return (
      <svg
        {...props}
        ref={svgRef}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={paint}
        stroke={solid ? 'none' : color}
        strokeWidth={solid ? undefined : weight}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`lucide lucide-${slug} lucide-animated ${className}`.trim()}
        data-bolt-icon={drawing}
        data-lucide-animated={name}
        aria-hidden={props['aria-hidden'] ?? !(props['aria-label'] || props['aria-labelledby'])}
        dangerouslySetInnerHTML={artwork}
      />
    )
  })
  Icon.displayName = `${name}Icon`
  return Icon
}

export const Home = boltIcon('Home', 'home')
export const Search = boltIcon('Search', 'search')
export const Heart = boltIcon('Heart', 'heart')
export const Library = boltIcon('Library', 'library')
export const SkipBack = boltIcon('SkipBack', 'previous', 'skip-back')
export const Play = boltIcon('Play', 'play')
export const Pause = boltIcon('Pause', 'pause')
export const SkipForward = boltIcon('SkipForward', 'next', 'skip-forward')
export const Shuffle = boltIcon('Shuffle', 'shuffle')
export const Repeat1 = boltIcon('Repeat1', 'repeat', 'repeat-1')
export const Flow = boltIcon('Flow', 'flow')
export const History = boltIcon('History', 'history')
export const AlignLeft = boltIcon('AlignLeft', 'lyrics', 'align-left')
export const ListPlus = boltIcon('ListPlus', 'playlist', 'list-plus')
export const Download = boltIcon('Download', 'download')
export const Share = boltIcon('Share', 'share')
