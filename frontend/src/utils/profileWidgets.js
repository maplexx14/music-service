import { MONTH_GENITIVE, plural } from './format.js'

export const PROFILE_WIDGET_CATALOG = [
  {
    id: 'listening_time',
    label: 'Время прослушивания',
    description: 'Сколько всего времени вы слушали музыку',
    kind: 'stat',
  },
  {
    id: 'member_since',
    label: 'Дата регистрации',
    description: 'С какого числа вы в сервисе',
    kind: 'stat',
  },
  {
    id: 'liked_tracks_count',
    label: 'Любимые треки',
    description: 'Количество треков в «Любимом»',
    kind: 'stat',
  },
  {
    id: 'favorite_track',
    label: 'Любимый трек',
    description: 'Самый прослушиваемый трек',
    kind: 'media',
  },
  {
    id: 'favorite_artist',
    label: 'Любимый артист',
    description: 'Исполнитель, которого вы слушаете чаще всего',
    kind: 'media',
  },
  {
    id: 'favorite_genre',
    label: 'Любимый жанр',
    description: 'Главный жанр вашей истории',
    kind: 'stat',
  },
]

export const PROFILE_WIDGET_IDS = PROFILE_WIDGET_CATALOG.map((widget) => widget.id)

export const PROFILE_WIDGET_MAP = Object.fromEntries(
  PROFILE_WIDGET_CATALOG.map((widget) => [widget.id, widget]),
)

export function normalizeProfileWidgets(widgets) {
  if (!Array.isArray(widgets)) return []
  const seen = new Set()
  const result = []
  for (const raw of widgets) {
    const id = typeof raw === 'string' ? raw.trim() : ''
    if (!id || seen.has(id) || !(id in PROFILE_WIDGET_MAP)) continue
    seen.add(id)
    result.push(id)
  }
  return result
}

export function formatListeningTime(seconds) {
  const total = Math.floor(Number(seconds))
  if (!Number.isFinite(total) || total <= 0) {
    return { value: '0 мин', detail: 'Пока без прослушиваний' }
  }
  if (total < 60) {
    return { value: '< 1 мин', detail: 'Всего прослушано' }
  }
  if (total < 3600) {
    const mins = Math.floor(total / 60)
    return { value: `${mins} мин`, detail: 'Всего прослушано' }
  }
  const hours = Math.floor(total / 3600)
  const remMins = Math.floor((total % 3600) / 60)
  const value = remMins > 0 ? `${hours} ч ${remMins} мин` : `${hours} ч`
  if (hours >= 24) {
    const approxDays = Math.round(hours / 24)
    return {
      value,
      detail: `≈ ${approxDays} ${plural(approxDays, 'день', 'дня', 'дней')}`,
    }
  }
  return { value, detail: 'Всего прослушано' }
}

export function formatMemberSince(isoString, now = new Date()) {
  if (!isoString) return { value: '—', detail: '' }
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return { value: '—', detail: '' }
  const value = `${date.getDate()} ${MONTH_GENITIVE[date.getMonth()]} ${date.getFullYear()}`
  const diffMs = Math.max(0, now.getTime() - date.getTime())
  const days = Math.floor(diffMs / 86_400_000)
  if (days <= 0) return { value, detail: 'Сегодня' }
  if (days >= 365) {
    const years = Math.floor(days / 365)
    return { value, detail: `${years} ${plural(years, 'год', 'года', 'лет')} с нами` }
  }
  return { value, detail: `${days} ${plural(days, 'день', 'дня', 'дней')} с нами` }
}
