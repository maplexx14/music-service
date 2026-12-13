import { useId } from 'react'
import heart from '../assets/bolt-logo.png'
import whiteMask from '../assets/bolt-heart-mask.png'
import './BoltLoader.css'

// Центральная траектория внутри белой ленты сердца с молнией (0..100).
// Слой с этой линией маскируется строго по bolt-heart-mask.png, поэтому
// градиентная волна бежит прямо внутри белого тела логотипа.
const RIBBON_PATH =
  'M46,35 C42,21 30,12 18,16 C8,20 9,38 14,52 C21,69 35,84 45,91 ' +
  'C56,82 70,66 84,48 C78,46 74,45 70,45 ' +
  'C77,36 86,23 84,13 C81,6 68,9 58,20 C52,26 49,31 46,35 Z'

function BoltLoader({ size = 40, frame = size * 1.25, active = true, className = '', style }) {
  const gradId = useId()
  return (
    <span
      className={`bolt-loader${active ? '' : ' is-idle'}${className ? ` ${className}` : ''}`}
      style={{
        '--bl-size': `${size}px`,
        '--bl-frame': `${frame}px`,
        '--bl-mask': `url(${whiteMask})`,
        ...style,
      }}
      aria-hidden="true"
    >
      <span className="bolt-loader-stage">
        <img className="bolt-loader-base" src={heart} alt="" draggable={false} />
        {active && (
          <span className="bolt-loader-ribbon">
            <svg
              className="bolt-loader-svg"
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id={gradId} x1="10%" y1="15%" x2="88%" y2="88%">
                  <stop offset="0%" stopColor="#39509c" />
                  <stop offset="24%" stopColor="#4f74c5" />
                  <stop offset="44%" stopColor="#5ca9bd" />
                  <stop offset="60%" stopColor="#8fd9c2" />
                  <stop offset="78%" stopColor="#ffc0b6" />
                  <stop offset="92%" stopColor="#ff8f85" />
                  <stop offset="100%" stopColor="#ff7e75" />
                </linearGradient>
              </defs>
              <path
                className="bolt-loader-stroke"
                d={RIBBON_PATH}
                pathLength="100"
                stroke={`url(#${gradId})`}
              />
            </svg>
          </span>
        )}
      </span>
    </span>
  )
}

export default BoltLoader
