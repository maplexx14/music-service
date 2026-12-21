import { createRef, PureComponent } from 'react'
import { usePlayerStore } from '../store/playerStore'
import { useLyrics, useActiveLyricIndex } from '../hooks/useLyrics'
import { AlignLeft } from '@/components/icons'
import BoltLoader from './BoltLoader'
import './LyricsPanel.css'

// Сколько держим ручной выбор строки, прежде чем вернуться к воспроизведению.
const SCROLL_HOLD_MS = 3200
// Один шаг прокрутки на колесо: нотики мыши прилетают пачками.
const WHEEL_STEP_MS = 120
const TOUCH_STEP_PX = 28
// Якорь активной строки — по середине экрана, но на одну строчку выше.
const ACTIVE_ANCHOR_RATIO = 0.5
const ACTIVE_MIN_ANCHOR_RATIO = 0.3
// Каскадная задержка между строками при перелистывании (как в Apple Music).
const STAGGER_STEP_MS = 42
const STAGGER_MAX_STEPS = 5
// Анимируем задержкой только видимую окрестность вокруг активной строки.
const STAGGER_RADIUS = 6

const focusOf = (props, state) => state.focus ?? props.activeIndex

class SyncedLyrics extends PureComponent {
  containerRef = createRef()
  trackRef = createRef()
  lineRefs = new Map()
  state = { focus: null, ready: false }
  holdTimer = 0
  lastWheelAt = 0
  touchY = null
  resizeObserver = null
  rafId = 0

  setLineRef = (index, element) => {
    if (element) {
      this.lineRefs.set(index, element)
    } else {
      this.lineRefs.delete(index)
    }
  }

  positionTrack = (instant = false, prevFocus = null) => {
    const container = this.containerRef.current
    const track = this.trackRef.current
    if (!container || !track) return

    const { lines } = this.props
    if (!lines.length) return

    const focus = Math.max(0, Math.min(lines.length - 1, focusOf(this.props, this.state)))
    const activeEl = this.lineRefs.get(focus)
    if (!activeEl) return

    const viewportH = container.clientHeight
    if (!viewportH) return

    const isCompactMobile =
      window.matchMedia('(max-width: 768px)').matches &&
      !container.closest('.fullscreen-player.lyrics-expanded')
    let anchorY = viewportH * ACTIVE_ANCHOR_RATIO
    if (!isCompactMobile) {
      const lineStyle = getComputedStyle(activeEl)
      const trackStyle = getComputedStyle(track)
      const oneLineHeight = parseFloat(lineStyle.lineHeight) || activeEl.offsetHeight
      const rowGap = parseFloat(trackStyle.rowGap) || 0
      anchorY = Math.max(
        viewportH * ACTIVE_MIN_ANCHOR_RATIO,
        anchorY - (oneLineHeight + rowGap)
      )
    }
    anchorY = Math.round(anchorY)
    const activeCenter = activeEl.offsetTop + activeEl.offsetHeight / 2
    const offsetY = Math.round(anchorY - activeCenter)

    const isJump = prevFocus === null || Math.abs(focus - prevFocus) > 2
    const direction = prevFocus !== null && focus < prevFocus ? -1 : 1
    const origin = prevFocus ?? focus

    this.lineRefs.forEach((el, index) => {
      if (instant) {
        el.style.transitionProperty = 'none'
        el.style.transitionDelay = '0ms'
      } else {
        el.style.transitionProperty = ''
        const distance = Math.abs(index - focus)
        if (!isJump && distance <= STAGGER_RADIUS) {
          const rawStep = direction >= 0 ? index - origin : origin - index
          const clampedStep = Math.max(0, Math.min(STAGGER_MAX_STEPS, rawStep))
          el.style.transitionDelay = `${clampedStep * STAGGER_STEP_MS}ms`
        } else {
          el.style.transitionDelay = '0ms'
        }
      }
      el.style.transform = `translate3d(0, ${offsetY}px, 0)`
    })

    if (instant) {
      // Force reflow so the next non-instant update animates smoothly.
      void track.offsetHeight
      this.lineRefs.forEach((el) => {
        el.style.transitionProperty = ''
      })
    }
  }

  componentDidMount() {
    this.positionTrack(true)
    this.rafId = requestAnimationFrame(() => {
      this.positionTrack(true)
      this.setState({ ready: true })
    })
    if (typeof ResizeObserver !== 'undefined' && this.containerRef.current) {
      this.resizeObserver = new ResizeObserver(() => {
        this.positionTrack(true)
      })
      this.resizeObserver.observe(this.containerRef.current)
    }
  }

  componentDidUpdate(previous, previousState) {
    const linesChanged = previous.lines !== this.props.lines
    const prevFocus = focusOf(previous, previousState)
    const nextFocus = focusOf(this.props, this.state)
    if (linesChanged) {
      if (this.state.focus !== null) {
        this.setState({ focus: null })
      }
      this.positionTrack(true)
      return
    }
    if (prevFocus !== nextFocus) {
      this.positionTrack(false, prevFocus)
    }
  }

  componentWillUnmount() {
    cancelAnimationFrame(this.rafId)
    clearTimeout(this.holdTimer)
    if (this.resizeObserver) {
      this.resizeObserver.disconnect()
      this.resizeObserver = null
    }
  }

  // Ручная прокрутка двигает ленту по строкам; через паузу возвращается автоподстройка.
  scrollBy = (step) => {
    const { lines, activeIndex } = this.props
    if (!lines.length || !step) return
    const base = this.state.focus ?? activeIndex
    const next = Math.max(0, Math.min(lines.length - 1, base + step))
    clearTimeout(this.holdTimer)
    this.holdTimer = setTimeout(() => this.setState({ focus: null }), SCROLL_HOLD_MS)
    if (next !== base) this.setState({ focus: next })
  }

  onWheel = (event) => {
    const step = Math.sign(event.deltaY)
    if (!step) return
    const now = performance.now()
    if (now - this.lastWheelAt < WHEEL_STEP_MS) return
    this.lastWheelAt = now
    this.scrollBy(step)
  }

  onTouchStart = (event) => {
    this.touchY = event.touches[0]?.clientY ?? null
  }

  onTouchMove = (event) => {
    if (this.touchY == null) return
    const y = event.touches[0]?.clientY
    if (y == null) return
    const delta = this.touchY - y
    if (Math.abs(delta) < TOUCH_STEP_PX) return
    this.touchY = y
    this.scrollBy(Math.sign(delta))
  }

  onTouchEnd = () => { this.touchY = null }

  select = (line) => {
    clearTimeout(this.holdTimer)
    if (this.state.focus !== null) this.setState({ focus: null })
    this.props.seekTo(line.time, 'lyrics')
  }

  render() {
    const { lines } = this.props
    const { ready } = this.state
    const focus = Math.max(0, Math.min(lines.length - 1, focusOf(this.props, this.state)))

    return (
      <div
        className={`lyrics-synced${ready ? ' is-ready' : ''}`}
        ref={this.containerRef}
        onWheel={this.onWheel}
        onTouchStart={this.onTouchStart}
        onTouchMove={this.onTouchMove}
        onTouchEnd={this.onTouchEnd}
      >
        <div className="lyrics-track" ref={this.trackRef}>
          {lines.map((line, index) => {
            const distance = Math.abs(index - focus)
            const distClass =
              distance === 0 ? 'active' :
              distance === 1 ? 'dist-1' :
              distance === 2 ? 'dist-2' :
              'dist-far'
            const stateClass = index < focus ? 'sung' : index > focus ? 'upcoming' : ''
            return (
              <div
                key={`${index}-${line.time}`}
                ref={(el) => this.setLineRef(index, el)}
                data-line-index={index}
                className={`lyrics-line ${distClass}${stateClass ? ` ${stateClass}` : ''}`}
                onClick={() => this.select(line)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    this.select(line)
                  }
                }}
                role="button"
                tabIndex={0}
              >
                {line.text}
              </div>
            )
          })}
        </div>
      </div>
    )
  }
}

function LyricsPanel({ isolateTouches = false }) {
  const guestMode = usePlayerStore((state) => state.guestMode)
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const seekTo = usePlayerStore((s) => s.seekTo)
  const { syncedLines, plainText, loading, error, retry } = useLyrics(guestMode ? null : currentTrack)
  const activeIndex = useActiveLyricIndex(syncedLines, currentTime, isPlaying)
  const hasLyrics = syncedLines.length > 0 || plainText.length > 0
  const isSynced = syncedLines.length > 0
  const stopSwipe = isolateTouches ? (event) => event.stopPropagation() : undefined

  if (!currentTrack) return null

  if (loading) {
    return (
      <div className="lyrics-panel">
        <div className="lyrics-empty">
          <BoltLoader size={32} frame={80} />
          <div className="lyrics-empty-text">Поиск текста...</div>
        </div>
      </div>
    )
  }

  if (!hasLyrics) {
    return (
      <div className="lyrics-panel">
        <div className="lyrics-empty">
          <AlignLeft size={32} strokeWidth={1.5} />
          <div className="lyrics-empty-text">{error ? 'Не удалось загрузить текст' : 'Текст не найден'}</div>
          {error && <button type="button" className="lyrics-retry" onClick={retry}>Повторить</button>}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`lyrics-panel${isSynced ? ' is-synced' : ''}`}
      onTouchStart={stopSwipe}
      onTouchMove={stopSwipe}
      onTouchEnd={stopSwipe}
    >
      {isSynced ? (
        <SyncedLyrics lines={syncedLines} activeIndex={activeIndex} seekTo={seekTo} />
      ) : (
        <div className="lyrics-plain">
          {plainText.split('\n').map((line, i) => (
            <div key={i} className="lyrics-line">{line || '\u00A0'}</div>
          ))}
        </div>
      )}
    </div>
  )
}

export { LyricsPanel }
export default LyricsPanel
