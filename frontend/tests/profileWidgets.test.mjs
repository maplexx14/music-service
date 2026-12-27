import assert from 'node:assert/strict'
import test from 'node:test'
import {
  computeListenerLevel,
  formatCompactListeningStat,
  formatListeningTime,
  formatMemberSince,
  getMemberDaysCount,
  normalizeProfileWidgets,
} from '../src/utils/profileWidgets.js'

test('normalizeProfileWidgets deduplicates, trims, and filters unknown keys', () => {
  assert.deepEqual(
    normalizeProfileWidgets([
      ' listening_time ',
      'unknown',
      'favorite_track',
      'listening_time',
      '',
      null,
      'favorite_genre',
    ]),
    ['listening_time', 'favorite_track', 'favorite_genre'],
  )
  assert.deepEqual(normalizeProfileWidgets(null), [])
})

test('formatListeningTime formats empty, short, hour, and multi-day durations', () => {
  assert.deepEqual(formatListeningTime(0), { value: '0 мин', detail: 'Пока без прослушиваний' })
  assert.deepEqual(formatListeningTime(42), { value: '< 1 мин', detail: 'Всего прослушано' })
  assert.deepEqual(formatListeningTime(600), { value: '10 мин', detail: 'Всего прослушано' })
  assert.deepEqual(formatListeningTime(3600), { value: '1 ч', detail: 'Всего прослушано' })
  assert.deepEqual(formatListeningTime(5400), { value: '1 ч 30 мин', detail: 'Всего прослушано' })
  assert.deepEqual(formatListeningTime(90000), { value: '25 ч', detail: '≈ 1 день' })
})

test('formatMemberSince formats date and tenure in Russian', () => {
  assert.deepEqual(
    formatMemberSince('2026-12-13T08:00:00Z', new Date('2026-12-13T10:00:00Z')),
    { value: '13 декабря 2026', detail: 'Сегодня' },
  )
  assert.deepEqual(
    formatMemberSince('2026-12-10T08:00:00Z', new Date('2026-12-13T10:00:00Z')),
    { value: '10 декабря 2026', detail: '3 дня с нами' },
  )
  assert.deepEqual(
    formatMemberSince('2024-01-01T00:00:00Z', new Date('2026-12-13T10:00:00Z')),
    { value: '1 января 2024', detail: '2 года с нами' },
  )
  assert.deepEqual(formatMemberSince('invalid'), { value: '—', detail: '' })
})

test('computeListenerLevel computes level, title, progress, and max level from listening seconds', () => {
  const zero = computeListenerLevel(0)
  assert.equal(zero.level, 1)
  assert.equal(zero.label, 'Новичок 1-го уровня')
  assert.equal(zero.progress, 0)
  assert.equal(zero.nextThreshold, 1)
  assert.equal(zero.isMax, false)

  const mid = computeListenerLevel(4.5 * 3600)
  assert.equal(mid.level, 3)
  assert.equal(mid.progress, 0.5)
  assert.equal(mid.remainingHours, 1.5)

  const max = computeListenerLevel(700 * 3600)
  assert.equal(max.level, 12)
  assert.equal(max.progress, 1)
  assert.equal(max.isMax, true)
  assert.equal(max.remainingHours, 0)
})

test('formatCompactListeningStat and getMemberDaysCount return concise values', () => {
  assert.deepEqual(formatCompactListeningStat(0), { value: '0', label: 'Минут' })
  assert.deepEqual(formatCompactListeningStat(1800), { value: '30', label: 'Минут' })
  assert.deepEqual(formatCompactListeningStat(3600 * 14.8), { value: '14', label: 'Часов' })
  assert.equal(getMemberDaysCount('2026-12-10T08:00:00Z', new Date('2026-12-13T10:00:00Z')), 3)
  assert.equal(getMemberDaysCount('2026-12-13T08:00:00Z', new Date('2026-12-13T10:00:00Z')), 1)
  assert.equal(getMemberDaysCount('bad-date'), 0)
})
