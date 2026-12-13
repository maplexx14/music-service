const boltPalette = [
  'rgb(var(--brand-blue-rgb, 139, 167, 245))',
  'rgb(var(--brand-mint-rgb, 145, 217, 194))',
  'rgb(var(--brand-coral-rgb, 255, 191, 180))',
]

export function boltGradientMarkup(id) {
  const stops = boltPalette.map((color, index) => `<stop offset="${index * 50}%" stop-color="${color}"/>`).join('')
  return `<linearGradient id="${id}" data-bolt-gradient="" gradientUnits="userSpaceOnUse" x1="0%" y1="10%" x2="100%" y2="90%">${stops}</linearGradient>`
}

export function playBoltPaint(svg, duration) {
  const gradient = svg.querySelector('[data-bolt-gradient]')
  const paint = `url(#${gradient.id})`
  const animations = [...gradient.children].map((stop, index) => stop.animate([
    { stopColor: 'currentColor' },
    { offset: .2, stopColor: boltPalette[index] },
    { offset: .47, stopColor: boltPalette[(index + 1) % boltPalette.length] },
    { offset: .76, stopColor: boltPalette[(index + 2) % boltPalette.length] },
    { stopColor: 'currentColor' },
  ], { duration }))

  for (const part of svg.querySelectorAll('[data-bolt-paint]')) {
    const property = part.dataset.boltPaint
    animations.push(part.animate([{ [property]: paint }, { [property]: paint }], { duration }))
  }

  return {
    finished: Promise.allSettled(animations.map((animation) => animation.finished)),
    cancel: () => animations.forEach((animation) => animation.cancel()),
  }
}
