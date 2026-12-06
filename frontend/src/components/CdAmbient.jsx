import { memo, useEffect, useRef } from 'react'

// Keep the orbit mounted across tracks so its rotation never jumps back to zero.
export default memo(function CdAmbient({ paused }) {
  const rootRef = useRef(null)
  useEffect(() => {
    const root = rootRef.current
    let inViewport = true
    const sync = () => {
      root.dataset.paused = paused || document.hidden || !inViewport ? 'true' : 'false'
    }
    sync()
    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => { inViewport = entry.isIntersecting; sync() })
      : null
    observer?.observe(root)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [paused])

  return <div ref={rootRef} className="cd-deck-ambient" aria-hidden="true" data-paused={paused ? 'true' : undefined}>
    <div className="cd-deck-ambient-orbit">
      <div className="cd-deck-ambient-artwork" data-visible="true" />
    </div>
  </div>
})
