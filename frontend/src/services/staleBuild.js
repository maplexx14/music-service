import { lazy } from 'react'
import { isOffline } from './connectivity'

// Восстановление после «устаревшей сборки». SW на медленной сети отдаёт
// каркас (index.html) из Cache Storage, а тот может ссылаться на хэшированные
// чанки прошлого деплоя, которых на сервере уже нет (404). Без обработки
// lazy-страница падает, React размонтирует дерево — на iOS-PWA это чёрный
// экран (фон html #000) без единой подсказки.
//
// Лечение: выбрасываем кэш каркаса SW (кэши обложек не трогаем) и один раз
// перезагружаемся — навигация уйдёт в сеть за свежим index.html. Флаг в
// sessionStorage не даёт зациклиться, если чанк не грузится по другой
// причине (сеть пропала): вторая ошибка за минуту уже не перезагружает.
// Дубль этой логики (без импорта — бандл может не загрузиться вовсе) есть
// инлайн-скриптом в index.html; ключ флага общий.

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
export async function reloadForStaleBuild() {
  if (isOffline()) return false
  if (recentlyReloaded()) return false
  markReload()
  await dropShellCache()
  window.location.reload()
  return true
}

export function isChunkLoadError(error) {
  const message = String(error?.message || error || '')
  // A generic fetch failure can come from any API call. Reloading for it
  // destroys the audio element and cannot repair the failing request.
  return /dynamically imported module|Importing a module script failed|error loading dynamically|Unable to preload CSS/i.test(
    message,
  )
}

// React.lazy с перезагрузкой при пропавшем чанке. Пока перезагрузка идёт,
// промис не резолвится — Suspense держит спиннер вместо вспышки ошибки.
// preload() — заранее скачать чанк: первый переход на экран тогда не ждёт
// сеть и анимация стартует сразу. Ошибку глотаем — lazy повторит загрузку
// сам и обработает её как обычно.
export function lazyWithReload(factory) {
  const component = lazy(() =>
    factory().catch(async (error) => {
      if (isChunkLoadError(error) && (await reloadForStaleBuild())) {
        return new Promise(() => {})
      }
      throw error
    }),
  )
  component.preload = () => factory().catch(() => {})
  return component
}
