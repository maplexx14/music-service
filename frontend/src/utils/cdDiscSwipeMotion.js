// Match the release velocity and return from a small overshoot on one timeline.
export function cdDiscSwipeRelease(from, to, velocity = 0) {
  const distance = to - from
  if (Math.abs(distance) < 0.5) return { duration: 1, easing: 'linear', fill: 'both' }
  const speed = Math.max(0, velocity * Math.sign(distance))
  // Slow releases settle without a bounce. Only a deliberate flick carries
  // a small amount of momentum past the destination.
  const duration = Math.max(160, Math.min(280, Math.abs(distance) / Math.max(0.8, speed) * 0.9))
  const slope = Math.min(2.4, speed * duration / Math.abs(distance))
  const landing = speed > 0.6 ? 1.04 : 1
  return { duration, easing: `cubic-bezier(${1 / 3}, ${slope / 3}, ${2 / 3}, ${landing})`, fill: 'both' }
}
