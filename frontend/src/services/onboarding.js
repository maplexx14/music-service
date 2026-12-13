import { playerSetupSeen } from './playerSetup'

// Только серверный статус прохождения определяет, нужен ли онбординг.
// Если старый кэш профиля ещё без этого поля, ждём свежий /auth/me.
export function needsOnboarding(user) {
  return Boolean(user?.id) && user.onboarding_completed === false
}

export function needsPlayerSetup(user) {
  return Boolean(user?.id) && user.onboarding_completed === true && user.player_setup_completed === false
}

// Дата выката распаковки: аккаунты старше неё коробку не видели (миграция
// 0038 пометила их настройку завершённой). Аккаунты, созданные позже, уже
// проходили распаковку в новом флоу, им повтор не нужен — это же условие
// делает повтор идемпотентным между браузерами.
const UNBOXING_ROLLOUT = Date.parse('2026-11-21T00:00:00Z')

// Старые аккаунты: настройка плеера давно отмечена завершённой (либо поле ещё
// не пришло в старом кэше профиля), аккаунт заведён до выката коробки, и в
// этом браузере распаковку ещё не показывали. Ведём в коробку без
// промежуточного окна с кнопкой.
export function needsPlayerSetupReplay(user) {
  if (!user?.id || user.onboarding_completed !== true || user.player_setup_completed === false) return false
  if (user.player_unboxing_seen === true) return false
  const created = Date.parse(user.created_at || '')
  if (!Number.isFinite(created) || created >= UNBOXING_ROLLOUT) return false
  return !playerSetupSeen(user.id)
}

export function needsPlayerFlow(user) {
  return needsPlayerSetup(user) || needsPlayerSetupReplay(user)
}

// Завершённую распаковку можно повторить из админской диагностики, не меняя
// серверный статус онбординга. Обычным пользователям query-параметр маршрута
// не открывает служебный сценарий.
export function canReplayPlayerSetup(user) {
  return Boolean(user?.is_admin) && user.onboarding_completed === true && !needsPlayerFlow(user)
}

// Тестовый повтор музыкального онбординга (включая выбор тега и аватара)
// только для админ-аккаунта @founders, без сброса статуса в БД.
export function canReplayOnboarding(user) {
  return Boolean(user?.is_admin) && String(user?.username || '').toLowerCase() === 'founders'
}

// Дата выката выбора тега и аватара для старых аккаунтов: новые аккаунты
// проходят этот шаг внутри /onboarding, а существующие видят его один раз
// после обновления (с возможностью пропустить).
const PROFILE_SETUP_ROLLOUT = Date.parse('2026-12-13T00:00:00Z')
const profileSetupKeyFor = (userId) => `profile-setup-seen:${userId}`

export function profileSetupSeen(userId) {
  if (!userId) return true
  try {
    return localStorage.getItem(profileSetupKeyFor(userId)) === '1'
  } catch {
    return true
  }
}

export function markProfileSetupSeen(userId) {
  if (!userId) return
  try {
    localStorage.setItem(profileSetupKeyFor(userId), '1')
  } catch {
    /* Repeat visit is not fatal. */
  }
}

export function needsProfileSetupPrompt(user) {
  if (!user?.id || user.onboarding_completed !== true || user.player_setup_completed === false) return false
  if (user.profile_setup_seen === true) return false
  if (needsPlayerSetupReplay(user)) return false
  const created = Date.parse(user.created_at || '')
  if (!Number.isFinite(created) || created >= PROFILE_SETUP_ROLLOUT) return false
  return !profileSetupSeen(user.id)
}

export function onboardingDestination(user) {
  if (needsOnboarding(user)) return '/onboarding'
  if (needsPlayerFlow(user)) return '/onboarding/player'
  if (needsProfileSetupPrompt(user)) return '/onboarding/profile'
  return null
}
