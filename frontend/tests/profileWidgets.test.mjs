import assert from 'node:assert/strict'
import test from 'node:test'
import {
  formatListeningTime,
  formatMemberSince,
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
