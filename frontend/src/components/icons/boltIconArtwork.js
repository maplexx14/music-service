import { cubicBezier, interpolate } from 'motion'
import { boltGradientMarkup, playBoltPaint } from './boltIconPaint.js'

const easeOut = 'cubic-bezier(0.23, 1, 0.32, 1)'
const easeInOut = 'cubic-bezier(0.77, 0, 0.175, 1)'
export const stateTransitionDuration = 460
const stateEasing = 'cubic-bezier(0.4, 0, 0.2, 1)'

const homeOutline = 'm3.5 10.5 7.2-6.2a2 2 0 0 1 2.6 0l7.2 6.2v8A2.5 2.5 0 0 1 18 21h-3.2v-5.8a1.4 1.4 0 0 0-1.4-1.4h-2.8a1.4 1.4 0 0 0-1.4 1.4V21H6a2.5 2.5 0 0 1-2.5-2.5Z'
// Resting outline of the AnimateIcons Heart used in Bolt's navigation.
const heartOutline = 'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5'
const books = [
  { d: 'M4 5.5v13.75', hinge: 4, tilt: -10 },
  { d: 'M8.6 4.5v14.75', hinge: 8.6, tilt: -10 },
  { d: 'M13.15 7.25v12', hinge: 13.15, tilt: -12 },
  { d: 'm17.55 5.45 2.8 13.8', hinge: 20.35, tilt: 12 },
]
const skipWedge = 'M5 5.9c0-.93 1.04-1.48 1.82-.98l9.31 6.1a1.17 1.17 0 0 1 0 1.96l-9.31 6.1c-.78.5-1.82-.05-1.82-.98Z'
const shuffleDown = 'M3.2 6.5h2.45c4.6 0 5.35 11 9.95 11h4.9'
const shuffleUp = 'M3.2 17.5h2.45c4.6 0 5.35-11 9.95-11h4.9'
const repeatTop = 'M4.3 11v-.9a4.3 4.3 0 0 1 4.3-4.3h10.9'
const repeatBottom = 'M19.7 13v.9a4.3 4.3 0 0 1-4.3 4.3H4.5'
const historyArc = 'M3.6 10A8.6 8.6 0 1 1 5.4 17.6'
const tray = 'M4.1 15v2.75a2.8 2.8 0 0 0 2.8 2.8h10.2a2.8 2.8 0 0 0 2.8-2.8V15'
const lyricLines = ['M7 10h3.1', 'M13.5 10H17', 'M7 14h5.7', 'M16 14h1']

const path = (part, d, paint = '') => '<path data-part="' + part + '" d="' + d + '" ' + paint + '/>'
const trace = (part, d, paint) => path(part, d, 'stroke="' + paint + '" opacity="0" pathLength="1"')
const paintStroke = 'data-bolt-paint="stroke"'
const paintFill = 'data-bolt-paint="fill"'
const pointText = (point) => point.map((coordinate) => Number(coordinate.toFixed(3))).join(' ')

// The two halves overlap inside the triangle and separate into the pause bars.
const transportCorners = {
  play: [
    [[6.5, 2.58, 2.64], [13.48, 6.64, 0], [13.48, 17.36, 0], [6.5, 21.42, 2.64]],
    [[13.08, 6.41, 0], [22.68, 12, 2.65], [18.6, 14.38, 0], [13.08, 17.59, 0]],
  ],
  pause: [
    [[5, 4, 1.52], [9.8, 4, 1.52], [9.8, 20, 1.52], [5, 20, 1.52]],
    [[14.2, 4, 1.52], [19, 4, 1.52], [19, 20, 1.52], [14.2, 20, 1.52]],
  ],
}

function roundedOutline(corners) {
  const toward = ([x, y, inset], [nx, ny]) => {
    const length = Math.hypot(nx - x, ny - y)
    return [x + (nx - x) * inset / length, y + (ny - y) * inset / length]
  }
  return corners.map((corner, index) => {
    const before = corners[(index + 3) % 4]
    const after = corners[(index + 1) % 4]
    return (index === 0 ? 'M' : 'L') + pointText(toward(corner, before)) +
      'Q' + pointText(corner.slice(0, 2)) + ' ' + pointText(toward(corner, after))
  }).join('') + 'Z'
}

const transport = {
  play: transportCorners.play.map(roundedOutline),
  pause: transportCorners.pause.map(roundedOutline),
}

function waveOutline(level, phase) {
  const amplitude = 1.76
  const frequency = .55
  const step = 17.2 / 6
  const anchor = (number) => {
    const angle = phase + number * step * frequency
    return [3.4 + number * step, level + amplitude * Math.sin(angle), amplitude * frequency * Math.cos(angle)]
  }
  let [x, y, slope] = anchor(0)
  let d = 'M' + pointText([x, y])
  for (let i = 1; i <= 6; i += 1) {
    const [nextX, nextY, nextSlope] = anchor(i)
    const control = step / 3
    d += 'C' + pointText([x + control, y + slope * control, nextX - control, nextY - nextSlope * control, nextX, nextY])
    x = nextX
    y = nextY
    slope = nextSlope
  }
  return d
}

const waves = [8.42, 15.04].map((level) => Array.from({ length: 9 }, (_, frame) => (
  waveOutline(level, 2.49 - frame * Math.PI / 4)
)))

const skip = path('wedge', skipWedge, paintFill) +
  '<rect data-part="stop" data-bolt-paint="fill" x="18.75" y="4.75" width="2.5" height="14.5" rx="1.25"/>'
const drawings = {
  home: path('house', homeOutline),
  search: '<circle data-part="lens" ' + paintStroke + ' cx="10.6" cy="10.6" r="6.65"/>' + path('handle', 'm15.3 15.3 4.8 4.8'),
  heart: path('heart', heartOutline),
  library: books.map(({ d }, i) => path('book-' + i, d, paintStroke)).join(''),
  previous: '<g transform="translate(24 0) scale(-1 1)">' + skip + '</g>',
  play: transport.play.map((d, i) => path('transport-' + i, d, paintFill)).join(''),
  pause: transport.pause.map((d, i) => path('transport-' + i, d, paintFill)).join(''),
  next: skip,
  shuffle: path('routes', shuffleDown + 'm-3.2-3.2 3.2 3.2-3.2 3.2' +
    'M3.2 17.5h2.45c1.55 0 2.7-1.25 3.7-2.9m3.38-5.15c1-1.74 2.13-2.95 3.65-2.95h4.12m-3.2-3.2 3.2 3.2-3.2 3.2'),
  repeat: path('arrows', repeatTop + 'm-2.8-2.8 2.8 2.8-2.8 2.8' + repeatBottom + 'm2.8 2.8-2.8-2.8 2.8-2.8') +
    path('one', 'm10.8 11.1 1.5-1.15v4.45', paintStroke),
  flow: waves.map(([d], i) => path('wave-' + i, d, paintStroke)).join(''),
  history: path('clock', historyArc + 'M3.6 5.8V10h4.2') + path('minute', 'M12 12.5V7.8') +
    path('hour', 'm12 12.5 3.3 2.45'),
  lyrics: '<rect x="3" y="5.5" width="18" height="13" rx="3.1"/>' +
    path('lines', lyricLines.join('')),
  playlist: path('row-0', 'M4 6.25h13.25') + path('row-1', 'M4 11.8h8') + path('row-2', 'M4 17.35h5.2') +
    path('plus', 'M17.7 12.5v8m-4-4h8', paintStroke),
  download: path('tray', tray) + path('arrow', 'M12 3.8v11.95m-4-4 4 4 4-4', paintStroke),
  share: path('tray', tray) + path('arrow', 'M12 15.75V3.8m-4 4 4-4 4 4', paintStroke),
}

const overlays = {
  home: (_, paint) => path('outline', homeOutline, `stroke="${paint}" stroke-width="3.2" opacity="0" pathLength="1"`),
  search: (id, paint) => '<defs><clipPath id="' + id + '"><circle cx="10.6" cy="10.6" r="5.15"/></clipPath></defs>' +
    '<g clip-path="url(#' + id + ')">' +
    path('beam', 'M3.8 17.4 17.4 3.8', `stroke="${paint}" stroke-width="3.2" opacity="0"`) + '</g>',
  heart: (id, paint) => '<defs><clipPath id="' + id + '"><rect data-part="level" y="24" width="24" height="24"/></clipPath></defs>' +
    '<g clip-path="url(#' + id + ')">' +
    path('fill', heartOutline, 'fill="' + paint + '" stroke="none" opacity="0"') + '</g>' +
    trace('edge', heartOutline, paint),
  shuffle: (_, paint) => trace('down', shuffleDown, paint) + trace('up', shuffleUp, paint),
  repeat: (_, paint) => trace('top', repeatTop, paint) + trace('bottom', repeatBottom, paint),
  history: (_, paint) => trace('rim', historyArc, paint),
  lyrics: (_, paint) => lyricLines.map((d, i) => trace('word-' + i, d, paint)).join(''),
  playlist: (_, paint) => trace('inserted', 'M4 6.25h13.25', paint),
  download: (_, paint) => trace('received', tray, paint),
  share: (_, paint) => path('rays', 'm5.7 8.5-1.45-1.3m14.05 1.3 1.45-1.3', 'stroke="' + paint + '" stroke-width="1.5" opacity="0"'),
}

function sweep(move, part, duration, { delay = 0, length = .34, reverse = false } = {}) {
  move(part, [
    { strokeDasharray: length + ' 2', strokeDashoffset: reverse ? '-1' : String(length), opacity: 0 },
    { offset: .16, opacity: 1 },
    { offset: .84, opacity: 1 },
    { strokeDasharray: length + ' 2', strokeDashoffset: reverse ? String(length) : '-1', opacity: 0 },
  ], duration, { delay })
}

function shuttle(move) {
  move('wedge', [
    { transform: 'translateX(0)', easing: easeOut },
    { offset: .43, transform: 'translateX(2.1px)', easing: easeInOut },
    { transform: 'translateX(0)' },
  ], 410)
  move('stop', [
    { transform: 'translateX(0)', easing: easeOut },
    { offset: .34, transform: 'translateX(1.35px)', easing: easeInOut },
    { transform: 'translateX(0)' },
  ], 330, { delay: 72 })
}

function pulseMorph(move, name) {
  const opposite = name === 'play' ? 'pause' : 'play'
  for (const [index, rest] of transport[name].entries()) {
    const target = transport[opposite][index]
    move('transport-' + index, [
      { d: rest, easing: easeInOut },
      { offset: .34, d: target },
      { offset: .59, d: target, easing: easeInOut },
      { d: rest },
    ], 750)
  }
}

const effects = {
  home(move) {
    sweep(move, 'outline', 680, { length: .36 })
  },
  search(move) {
    const duration = 580
    move('beam', [
      { transform: 'translateX(-10px)', opacity: 0 },
      { offset: .12, opacity: 1 },
      { offset: .84, opacity: 1 },
      { transform: 'translateX(10px)', opacity: 0 },
    ], duration)
    move('lens', [
      { fillOpacity: 1 },
      { offset: .2, fillOpacity: .28 },
      { offset: .78, fillOpacity: .28 },
      { fillOpacity: 1 },
    ], duration)
    move('handle', [
      { transform: 'none', transformOrigin: '10.6px 10.6px', easing: easeInOut },
      { offset: .48, transform: 'rotate(-11deg)', transformOrigin: '10.6px 10.6px', easing: easeInOut },
      { transform: 'none', transformOrigin: '10.6px 10.6px' },
    ], duration)
  },
  heart(move) {
    sweep(move, 'edge', 580, { length: .22 })
    move('level', [
      { transform: 'translateY(0)' },
      { transform: 'translateY(-24px)' },
    ], 590, { easing: easeOut })
    move('fill', [
      { opacity: 0 },
      { offset: .46, opacity: .68 },
      { offset: .66, opacity: .54 },
      { opacity: 0 },
    ], 590)
  },
  library(move) {
    books.forEach(({ hinge, tilt }, index) => {
      const transformOrigin = hinge + 'px 19.25px'
      move('book-' + index, [
        { transform: 'none', transformOrigin, easing: easeOut },
        { offset: .39, transform: 'translateY(-.9px) rotate(' + tilt + 'deg)', transformOrigin, easing: easeInOut },
        { transform: 'none', transformOrigin },
      ], 330, { delay: index * 62 })
    })
  },
  previous: shuttle,
  play: pulseMorph,
  pause: pulseMorph,
  next: shuttle,
  shuffle(move) {
    move('routes', [{ opacity: 1 }, { offset: .42, opacity: .5 }, { opacity: 1 }], 580)
    sweep(move, 'down', 500, { length: .32 })
    sweep(move, 'up', 490, { delay: 87, length: .29 })
  },
  repeat(move) {
    sweep(move, 'top', 380, { length: .46 })
    sweep(move, 'bottom', 375, { delay: 230, length: .46 })
  },
  flow(move) {
    waves.forEach((frames, index) => {
      move('wave-' + index, frames.map((d) => ({ d })), 540, { delay: index * 86 })
    })
  },
  history(move) {
    const rewind = [
      { transform: 'rotate(0deg)', transformOrigin: '12px 12.5px' },
      { transform: 'rotate(-360deg)', transformOrigin: '12px 12.5px' },
    ]
    move('minute', rewind, 550, { easing: easeInOut })
    move('hour', rewind, 492, { delay: 57, easing: easeInOut })
    sweep(move, 'rim', 548, { reverse: true, length: .27 })
  },
  lyrics(move) {
    move('lines', [{ opacity: 1 }, { offset: .22, opacity: .32 }, { offset: .7, opacity: .55 }, { opacity: 1 }], 540)
    lyricLines.forEach((_, index) => {
      move('word-' + index, [
        { strokeDasharray: '1 1', strokeDashoffset: '1', opacity: 0 },
        { offset: .15, opacity: 1 },
        { offset: .49, strokeDashoffset: '0', opacity: 1 },
        { strokeDasharray: '1 1', strokeDashoffset: '0', opacity: 0 },
      ], 320, { delay: index * 65 })
    })
  },
  playlist(move) {
    move('row-0', [
      { transform: 'none', opacity: 1, easing: easeOut },
      { offset: .37, transform: 'translateY(3.6px)', opacity: .2, easing: easeInOut },
      { transform: 'none', opacity: 1 },
    ], 500)
    move('row-1', [
      { transform: 'none', easing: easeOut },
      { offset: .36, transform: 'translateY(2.7px)', easing: easeInOut },
      { transform: 'none' },
    ], 400, { delay: 35 })
    move('plus', [
      { transform: 'none', transformOrigin: '17.7px 16.5px', easing: easeInOut },
      { offset: .52, transform: 'rotate(90deg)', transformOrigin: '17.7px 16.5px' },
      { transform: 'rotate(90deg)', transformOrigin: '17.7px 16.5px' },
    ], 435)
    sweep(move, 'inserted', 390, { delay: 110, length: .56 })
  },
  download(move) {
    move('arrow', [
      { transform: 'none', easing: easeInOut },
      { offset: .44, transform: 'translateY(2.6px)', easing: easeOut },
      { transform: 'none' },
    ], 440)
    sweep(move, 'received', 398, { delay: 126, length: .5 })
  },
  share(move) {
    move('arrow', [
      { transform: 'none', easing: easeOut },
      { offset: .36, transform: 'translateY(-2.1px)', easing: easeInOut },
      { transform: 'none' },
    ], 469)
    move('rays', [
      { transform: 'translateY(1.3px)', opacity: 0, easing: easeOut },
      { offset: .36, opacity: 1 },
      { transform: 'translateY(-2.2px)', opacity: 0 },
    ], 360, { delay: 55 })
  },
}


export const boltSolidIcons = new Set(['previous', 'play', 'pause', 'next'])

export function boltIconMarkup(name, id) {
  const overlay = overlays[name]
  const gradientId = id + '-motion'
  const defs = '<defs>' + boltGradientMarkup(gradientId) + '</defs>'
  return defs + drawings[name] + (overlay ? '<g fill="none">' + overlay(id, `url(#${gradientId})`) + '</g>' : '')
}

const easings = {
  [easeOut]: cubicBezier(0.23, 1, 0.32, 1),
  [easeInOut]: cubicBezier(0.77, 0, 0.175, 1),
}

function linear(progress) {
  return progress
}

// Drive the SVG attribute from the animation clock. WebKit ignores CSS keyframes for d.
function animateShape(element, frames, timing) {
  const original = element.getAttribute('d')
  const offsets = frames.map((frame, index) => frame.offset ?? index / (frames.length - 1))
  const eases = frames.slice(0, -1).map((frame) => easings[frame.easing] || linear)
  const sample = interpolate(offsets, frames.map((frame) => frame.d), { ease: eases })
  const animation = element.animate([{}, {}], timing)
  let frameId = null
  const tick = () => {
    const progress = animation.effect.getComputedTiming().progress
    if (progress !== null) element.setAttribute('d', sample(progress))
    frameId = requestAnimationFrame(tick)
  }
  const reset = () => {
    if (frameId === null) return
    cancelAnimationFrame(frameId)
    frameId = null
    element.setAttribute('d', original)
  }
  element.setAttribute('d', frames[0].d)
  frameId = requestAnimationFrame(tick)
  animation.finished.then(reset, reset)
  return {
    finished: animation.finished,
    cancel() {
      animation.cancel()
      reset()
    },
  }
}

export function readTransportPaths(svg) {
  return [0, 1].map((index) => svg.querySelector('[data-part="transport-' + index + '"]').getAttribute('d'))
}

export function playBoltIcon(svg, name, fromTransport) {
  const animations = []
  let finish = 0
  const move = (part, frames, duration, { delay = 0, easing = 'linear' } = {}) => {
    const element = svg.querySelector('[data-part="' + part + '"]')
    const timing = { duration, delay, easing }
    const animation = 'd' in frames[0] ? animateShape(element, frames, timing) : element.animate(frames, timing)
    animations.push(animation)
    finish = Math.max(finish, delay + duration)
  }
  if (fromTransport) {
    transport[name].forEach((d, index) => {
      move('transport-' + index, [{ d: fromTransport[index] }, { d }], stateTransitionDuration, { easing: stateEasing })
    })
  } else {
    effects[name](move, name)
  }
  animations.push(playBoltPaint(svg, finish))
  return {
    finished: Promise.allSettled(animations.map((animation) => animation.finished)),
    cancel: () => animations.forEach((animation) => animation.cancel()),
  }
}
