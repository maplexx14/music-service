import { createElement, lazy, useState } from 'react'
import PageLoadError from '../components/PageLoadError'
import { useOffline } from '../hooks/useOffline'
import { isOffline } from './connectivity'
import { diag } from '../utils/playerDiag'

// Explicit recovery for a shell that references assets from an older build.
// Keep downloads and covers; the boot script shares the reload timestamp.
const RELOAD_KEY = 'bolt-stale-reload-at'

function markReload() {
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    // Storage may be unavailable in private browsing.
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
  // Reload is allowed only after an explicit press on the recovery button.
  if (!force || isOffline()) return false
  diag('app:reload', { reason: 'manual:stale-build' })
  markReload()
  await dropShellCache()
  window.location.reload()
  return true
}

export function lazyScreen(load) {
  let loaded = null
  const screen = lazy(() => {
    if (loaded) return Promise.resolve({ default: loaded })
    return load()
      .then((mod) => {
        loaded = mod.default
        return mod
      })
      .catch((error) => {
        console.error('[lazyScreen]', error)
        // The shell and audio are already running. A failing route must stay
        // within its own screen, including when a hidden tab is preloaded.
        function UnavailableScreen(props) {
          const offline = useOffline()
          const [resolved, setResolved] = useState(null)
          const [retrying, setRetrying] = useState(false)
          if (resolved) return createElement(resolved, props)
          if (loaded) return createElement(loaded, props)
          const handleRetry = async () => {
            if (retrying) return
            setRetrying(true)
            try {
              const mod = await load()
              loaded = mod.default
              setResolved(() => mod.default)
            } catch {
              await reloadForStaleBuild({ force: true })
            } finally {
              setRetrying(false)
            }
          }
          return createElement(PageLoadError, {
            title: 'Не удалось открыть экран',
            hint: offline ? 'Подключитесь к интернету, чтобы открыть этот экран.' : 'Обновите приложение, чтобы загрузить экран, или откройте другую вкладку.',
            retryLabel: 'Обновить приложение',
            onRetry: offline ? undefined : handleRetry,
          })
        }
        return { default: UnavailableScreen }
      })
  })
  screen.preload = () => load().then((mod) => { loaded = mod.default }).catch(() => {})
  return screen
}
