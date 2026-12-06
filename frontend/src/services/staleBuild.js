import { createElement, lazy } from 'react'
import PageLoadError from '../components/PageLoadError'
import { useOffline } from '../hooks/useOffline'
import { isOffline } from './connectivity'

// Explicit recovery for a shell that references assets from an older build.
// Keep downloads and covers; the boot script shares the reload timestamp.
const RELOAD_KEY = 'bolt-stale-reload-at'
const RELOAD_WINDOW_MS = 60000

function recentlyReloaded() {
  try {
    const at = Number(sessionStorage.getItem(RELOAD_KEY) || 0)
    return Date.now() - at < RELOAD_WINDOW_MS
  } catch {
    return false
  }
}

function markReload() {
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    // приватный режим — без защиты от цикла, но recentlyReloaded тогда тоже false
  }
}

async function dropShellCache() {
  if (typeof caches === 'undefined') return
  try {
    const keys = await caches.keys()
    await Promise.all(keys.filter((k) => k.startsWith('bolt-shell')).map((k) => caches.delete(k)))
  } catch {
    // Cache Storage недоступен — перезагрузка всё равно попробует сеть
  }
}

// true — перезагрузка запущена; false — уже пробовали, показываем ошибку.
export async function reloadForStaleBuild({ force = false } = {}) {
  if (isOffline() || (!force && recentlyReloaded())) return false
  markReload()
  await dropShellCache()
  window.location.reload()
  return true
}

function UnavailableScreen() {
  const offline = useOffline()
  return createElement(PageLoadError, {
    title: 'Не удалось открыть экран',
    hint: offline ? 'Подключитесь к интернету, чтобы открыть этот экран.' : 'Обновите приложение, чтобы загрузить экран, или откройте другую вкладку.',
    retryLabel: 'Обновить приложение',
    onRetry: offline ? undefined : () => reloadForStaleBuild({ force: true }),
  })
}

export function lazyScreen(load) {
  const screen = lazy(() => load().catch(error => {
    console.error('[lazyScreen]', error)
    // The shell and audio are already running. A failing route must stay
    // within its own screen, including when a hidden tab is preloaded.
    return { default: UnavailableScreen }
  }))
  screen.preload = () => load().catch(() => {})
  return screen
}
