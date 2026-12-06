import { forwardRef, useLayoutEffect, useRef } from 'react'
import { canAnimateIcons, registerAnimatedIcon } from '../../services/iconMotion'

const motion = {
  'skip-forward': [{ transform: 'translateX(0)' }, { transform: 'translateX(3px)', offset: 0.4 }, { transform: 'translateX(0)' }],
  'skip-back': [{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)', offset: 0.4 }, { transform: 'translateX(0)' }],
  'repeat-1': [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
  shuffle: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-10deg)', offset: 0.3 }, { transform: 'rotate(7deg)', offset: 0.65 }, { transform: 'rotate(0deg)' }],
  download: [{ transform: 'translateY(0)' }, { transform: 'translateY(3px)', offset: 0.4 }, { transform: 'translateY(0)' }],
}
const pop = [{ transform: 'scale(1)' }, { transform: 'scale(0.86)', offset: 0.3 }, { transform: 'scale(1.06)', offset: 0.65 }, { transform: 'scale(1)' }]

// Rounded player glyphs: solid transport, outlined secondary actions.
function playerIcon(name, drawing, solid = false) {
  const Icon = forwardRef(function PlayerIcon({ size = 24, strokeWidth = 1.8, className = '', ...props }, ref) {
    const svgRef = useRef(null)
    const glyphRef = useRef(null)
    useLayoutEffect(() => {
      const svg = svgRef.current
      let animation
      const stopAnimation = () => { animation?.cancel(); animation = null }
      const startAnimation = async () => {
        if (!canAnimateIcons() || svg.closest('[data-icon-motion="off"]')) return
        stopAnimation()
        const control = svg.closest('button, a')
        if (control && (name === 'play' || name === 'pause')) control.dataset.playerIconPressed = String(Date.now())
        animation = glyphRef.current.animate(motion[name] || pop, {
          duration: name === 'repeat-1' ? 420 : 320,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        })
        try { await animation.finished } catch { /* Cancelled by another press or reduced motion. */ }
      }
      const unregister = registerAnimatedIcon(svg, { startAnimation, stopAnimation })
      if (typeof ref === 'function') ref(svg)
      else if (ref) ref.current = svg
      // Play/pause replaces the SVG during the click; animate the incoming glyph too.
      const pressed = Number(svg.closest('button')?.dataset.playerIconPressed)
      if ((name === 'play' || name === 'pause') && Date.now() - pressed < 150) startAnimation()
      return () => {
        unregister()
        if (typeof ref === 'function') ref(null)
        else if (ref) ref.current = null
      }
    }, [ref])
    return (
      <svg {...props} ref={svgRef} width={size} height={size} viewBox="0 0 24 24"
        fill={solid ? 'currentColor' : 'none'} stroke={solid ? 'none' : 'currentColor'}
        strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
        className={`lucide lucide-${name} lucide-animated ${className}`} data-lucide-animated={`Player-${name}`} aria-hidden="true">
        <g ref={glyphRef} style={{ transformOrigin: '12px 12px' }}>{drawing}</g>
      </svg>
    )
  })
  Icon.displayName = `Player${name}`
  return Icon
}

export const Play = playerIcon('play', <path d="M7 4.7c0-.9 1-1.4 1.7-.9l12 7.2c.8.5.8 1.5 0 2l-12 7.2c-.7.5-1.7 0-1.7-.9Z" />, true)
export const Pause = playerIcon('pause', <><rect x="5" y="3.5" width="5" height="17" rx="1.5" /><rect x="14" y="3.5" width="5" height="17" rx="1.5" /></>, true)
export const SkipForward = playerIcon('skip-forward', <><path d="M4.5 5c0-.8.9-1.3 1.6-.8l10 6.9c.6.4.6 1.4 0 1.8l-10 6.9c-.7.5-1.6 0-1.6-.8Z" /><rect x="18" y="4" width="2.5" height="16" rx="1" /></>, true)
export const SkipBack = playerIcon('skip-back', <><path d="M19.5 5c0-.8-.9-1.3-1.6-.8l-10 6.9c-.6.4-.6 1.4 0 1.8l10 6.9c.7.5 1.6 0 1.6-.8Z" /><rect x="3.5" y="4" width="2.5" height="16" rx="1" /></>, true)
export const Shuffle = playerIcon('shuffle', <><path d="M3 6h2.4c4.8 0 5.2 12 10 12H21M17.5 14.5 21 18l-3.5 3.5M3 18h2.4c1.9 0 3.1-2 4.2-4.5M13 8.5C14 6.8 14.8 6 16.4 6H21M17.5 2.5 21 6l-3.5 3.5" /></>)
export const Repeat1 = playerIcon('repeat-1', <><path d="M4 10V9a4 4 0 0 1 4-4h12M16.5 1.5 20 5l-3.5 3.5M20 14v1a4 4 0 0 1-4 4H4M7.5 15.5 4 19l3.5 3.5M11 10l1.5-1v6" /></>)
export const AlignLeft = playerIcon('align-left', <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M7 9h3m4 0h3M7 13h3m4 0h3M7 16h10" /></>)
export const ListPlus = playerIcon('list-plus', <><path d="M3 5h12M3 10h12M3 15h7M18 11v10M13 16h10" /></>)
export const Download = playerIcon('download', <><path d="M12 3v12m-4-4 4 4 4-4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></>)
