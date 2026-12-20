// App-shell SW: кэширует только каркас (index.html, хэшированные ассеты,
// шрифты, иконки, сплэши) для мгновенного старта PWA и офлайн-заглушки.
//
// Онлайн-аудио и API не перехватываем (единственное
// исключение — обложки cover-proxy, см. COVER_CACHE). Прошлый аудио-SW
// ломал Range-запросы (пересобранный в SW Request теряет forbidden header
// names, плюс WebKit bug 189337) — см. комментарий в src/main.jsx. Любой
// запрос, который не попал в кэш-кандидаты, проходит насквозь к сети.
// Явно скачанные файлы обслуживаются отдельно по /__bolt_offline__/,
// с поддержкой Range; оригинальные stream URL остаются прозрачными.
//
// Стратегии:
//   * навигация (HTML) — network-first с таймаутом и кэш-фолбэком: свежий
//     деплой виден сразу, на медленной сети и офлайн — каркас из кэша;
//   * /assets/* — cache-first (имена хэшированы, immutable);
//   * прочая статика (шрифты, иконки, сплэши, манифест) — stale-while-
//     revalidate: отдаём из кэша мгновенно, фоном обновляем.

// Версию бампаем при смене состава кэшируемого каркаса: activate удаляет все
// кэши с другими именами. v2 — чтобы выселить два мастер-PNG по 331 КБ
// (favicon-64.png и apple-touch-icon.png), которые index.html больше не
// запрашивает: сами по себе они безвредны, но занимают квоту Cache Storage,
// а на iOS она самая тесная из всех платформ. v4 — выселить каркасы,
// закэшированные без своих ассетов (см. cacheShell). v5 — принудительно
// обновить мобильный каркас после смены фона CD-проигрывателя. v6 — новый
// логотип и комплект PWA-иконок. v7 — новый контур сердца и иконки v5.
// v8 — фиолетовая молния и восстановленная надпись BOLT.
// v9 — заполнение лайка и белая внутренняя кромка молнии.
// v14 — поток на мобильном на всю ширину, без зазоров по бокам у шапки.
// v15 — градиент потока под шапкой, прозрачный фон шапки в режиме потока.
// v16 — прозрачный фон шапки на главной (углы показывают градиент потока).
importScripts('/offline-response.js')
// v18 replaces the two application bundles with one responsive shell.
// v19 refreshes the launch screen and precaches its baked glow.
// v20 refreshes the shell for the new Bolt artwork.
// v21 refreshes the logo outline and icons.
// v22 replaces the launch screen with the full wordmark and bottom logo glow.
// v23 updates home-screen PWA and apple-touch icons to v10.
// v24 updates home-screen PWA, favicon, and apple-touch icons to v11.
// v25 precaches the remaining user-facing screens and uses network-first navigation with a timeout.
// v26 keeps previous shell caches while open tabs are still running, and prefers the active shell cache for navigation.
const CACHE_VERSION = 'bolt-shell-v26'
const NAV_TIMEOUT_MS = 1500
const PRECACHE = ['/manifest.webmanifest', '/launch-glow-v10.webp']
const SHELL_CONCURRENCY = 4

// Обложки внешних треков (/api/tracks/cover-proxy) — отдельный кэш, cache-first.
// HTTP-кэш WebKit в standalone-PWA на iOS выселяется агрессивно: после
// сворачивания или перезапуска приложения обложки рекомендаций и истории
// качались заново, хотя ответ помечен max-age=86400. URL обложки иммутабелен
// (размер и качество зашиты в параметр url), поэтому ревалидация не нужна.
// Отдельное имя — чтобы бамп CACHE_VERSION каркаса не выбрасывал обложки.
// Потолок по числу записей: карточная обложка ~20-60 КБ, 400 штук — ~15 МБ,
// в тесную квоту Cache Storage на iOS укладывается.
const COVER_CACHE = 'bolt-covers-v1'
const COVER_CACHE_LIMIT = 400
const COVER_PATH = '/api/tracks/cover-proxy'
const PLAYER_FRAME_CACHE = 'bolt-player-frames-v1'
const KEEP_CACHES = new Set([CACHE_VERSION, COVER_CACHE, 'bolt-offline-v1', PLAYER_FRAME_CACHE])

const ASSET_CACHE_RE = /^\/assets\//
const STATIC_CACHE_RE = /^\/(fonts|apple-splash-|launch-glow-|icon-|favicon-|apple-touch-icon|logoBolt|config\.js)/

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE)),
      fetch('/', { cache: 'no-store' }).then((response) => {
        if (!response.ok) throw new Error('Offline shell unavailable')
        return cacheShell(response)
      }),
    ]).then(() => self.skipWaiting()),
  )
})

function pruneObsoleteCaches(keepPreviousShells) {
  return caches.keys().then((keys) =>
    Promise.all(
      keys
        .filter((k) => !KEEP_CACHES.has(k) && !(keepPreviousShells && k.startsWith('bolt-shell-')))
        .map((k) => caches.delete(k)),
    ),
  )
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windows) => pruneObsoleteCaches(windows.length > 0))
      .then(() => self.clients.claim()),
  )
})

function isCacheableAsset(url) {
  if (url.origin !== self.location.origin) return false
  return ASSET_CACHE_RE.test(url.pathname) || STATIC_CACHE_RE.test(url.pathname)
}

// Cache.keys() идёт в порядке вставки — выселяем самые старые записи.
function trimCoverCache(cache) {
  return cache.keys().then((keys) => {
    const excess = keys.length - COVER_CACHE_LIMIT
    if (excess <= 0) return undefined
    return Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)))
  })
}

function coverResponse(event, request) {
  return caches.open(COVER_CACHE).then((cache) =>
    // ignoreVary: <img> (no-cors) и извлечение цвета (CORS) делят одну запись.
    cache.match(request.url, { ignoreVary: true }).then((cached) => {
      if (cached) return cached
      return fetch(request).then((response) => {
        const type = response.headers.get('content-type') || ''
        // Только полноценная картинка: ошибка CDN или заглушка не должны
        // закрепиться в кэше навсегда (у бэка на них короткий негативный TTL).
        if (response.ok && response.type === 'basic' && type.startsWith('image/')) {
          const copy = response.clone()
          event.waitUntil(
            cache
              .put(request.url, copy)
              .then(() => trimCoverCache(cache))
              .catch(() => {}),
          )
        }
        return response
      })
    }),
  )
}

// Каркас в кэше обязан быть самодостаточным. Раньше '/' клался сразу, а его
// бандлы — лишь когда страница их запросит; после деплоя кэш отдавал
// index.html, чьих /assets/* нет ни в кэше, ни на сервере (старые хэши
// удалены) — модуль не грузился, на iOS-PWA оставался чёрный экран.
// Теперь сначала докачиваем всё, на что ссылается HTML, и только потом
// подменяем '/'. Не докачалось — в кэше остаётся прежний целый каркас.
const SHELL_ASSET_RE = /(?:src|href)="(\/assets\/[^"]+)"/g

function cacheShell(response) {
  return response.text().then(async (html) => {
    const manifest = await fetch('/offline-ui.json', { cache: 'no-store' })
    if (!manifest.ok) throw new Error('Offline player manifest unavailable')
    const playerAssets = await manifest.json()
    if (!Array.isArray(playerAssets)) throw new Error('Invalid offline player manifest')
    const htmlAssets = [...html.matchAll(SHELL_ASSET_RE)].map((m) => m[1])
    const assets = [...new Set([...htmlAssets, ...playerAssets])]
    const cache = await caches.open(CACHE_VERSION)
    let cursor = 0
    const worker = async () => {
      while (cursor < assets.length) {
        const path = assets[cursor++]
        const hit = await cache.match(path)
        if (!hit) await cache.add(path)
      }
    }
    await Promise.all(Array.from({ length: Math.min(SHELL_CONCURRENCY, assets.length) }, worker))
    return cache.put(
      '/',
      new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers }),
    )
  })
}

async function playerFrameResponse(request) {
  const path = new URL(request.url).pathname
  const cached = await caches.match(path, { ignoreSearch: true })
  if (cached) return cached
  const response = await fetch(request)
  if (!response.ok) return response
  const type = response.headers.get('content-type') || ''
  if (path.endsWith('.webp') && !type.startsWith('image/')) return response
  const cache = await caches.open(PLAYER_FRAME_CACHE)
  try {
    await cache.put(path, response.clone())
    // Preserve only recently used appearances; entire atlas collection is large.
    const atlases = (await cache.keys()).filter((key) => key.url.endsWith('.webp'))
    await Promise.all(atlases.slice(0, Math.max(0, atlases.length - 4)).map((key) => cache.delete(key)))
  } catch { /* Limited storage must not prevent rendering from the network. */ }
  return response
}

// Web Push (см. backend/app/push.py): payload — {title, body, url, tag}.
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'bolt', {
      body: data.body || '',
      icon: '/apple-touch-icon-v9.png',
      tag: data.tag || undefined,
      data: { url: data.url || '/' },
    }),
  )
})

// Нажали на уведомление — открытое окно приложения переводим по ссылке,
// иначе открываем новое.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((client) => new URL(client.url).origin === self.location.origin)
      if (!open) return self.clients.openWindow(target)
      // A document navigation would restart the player. Let the SPA route it.
      return open
        .focus()
        .then((client) => client.postMessage({ type: 'bolt:navigate', url: target }))
        .catch(() => self.clients.openWindow(target))
    }),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  if (url.origin === self.location.origin && /^\/cd-player-frames\/(?:manifest\.json|[^/]+\.webp)$/.test(url.pathname)) {
    event.respondWith(playerFrameResponse(request))
    return
  }

  if (url.origin === self.location.origin && url.pathname.startsWith('/__bolt_offline__/')) {
    event.respondWith(offlineResponse(request))
    return
  }

  if (url.origin === self.location.origin && url.pathname === COVER_PATH) {
    event.respondWith(coverResponse(event, request).catch(() => Response.error()))
    return
  }

  // Аудио/стримы/API — прозрачный passthrough. Сюда же попадают
  // кросс-доменные stream_url провайдеров: их резолв на бэке, кэш в SW
  // вреден (протухающие CDN-ссылки).
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/music_files/') || url.pathname.startsWith('/cover_files/')) return
  if (request.destination === 'audio' || request.destination === 'video' || request.destination === 'media') return
  if (request.headers.get('range')) return
  // APK качается переходом: ветка навигации ниже на медленной сети подсунула
  // бы каркас из кэша, а успешный ответ записала бы в кэш вместо каркаса.
  if (url.pathname.endsWith('.apk')) return

  // Навигация: network-first с коротким таймаутом и фолбэком в кэш.
  // Свежий деплой подхватывается сразу, поэтому ленивые чанки соответствуют
  // текущему index.html. На медленной сети (> NAV_TIMEOUT_MS) и офлайн
  // мгновенно отдаётся самодостаточный каркас из кэша, а свежий обновляется в фоне.
  if (request.mode === 'navigate') {
    const network = fetch(request)
    const cacheCopy = network.then((response) => (response.ok ? response.clone() : null))
    event.waitUntil(
      cacheCopy
        .then((copy) => (copy ? cacheShell(copy) : undefined))
        .then(() => self.clients?.matchAll?.({ type: 'window', includeUncontrolled: true }))
        .then((windows) => (windows && windows.length <= 1 ? pruneObsoleteCaches(false) : undefined))
        .catch(() => {}),
    )
    event.respondWith(
      caches
        .open(CACHE_VERSION)
        .then((cache) => cache.match('/'))
        .then((cached) => cached || caches.match('/'))
        .then((cached) => {
          if (!cached) return network.catch(() => Response.error())
          return new Promise((resolve) => {
            let settled = false
            const finish = (response) => {
              if (settled) return
              settled = true
              resolve(response)
            }
            const timer = setTimeout(() => finish(cached), NAV_TIMEOUT_MS)
            network.then(
              (response) => {
                clearTimeout(timer)
                finish(response.ok ? response : cached)
              },
              () => {
                clearTimeout(timer)
                finish(cached)
              },
            )
          })
        }),
    )
    return
  }

  if (!isCacheableAsset(url)) return

  // Хэшированные ассеты одинаковы для предварительной загрузки и запросов
  // модулей. Vary: Origin от Vite не должен мешать открыть их офлайн.
  if (ASSET_CACHE_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(request, { ignoreVary: true }).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy)).catch(() => {})
            }
            return response
          }),
      ),
    )
    return
  }

  // Прочая статика — stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const refresh = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy)).catch(() => {})
          }
          return response
        })
        .catch(() => cached)
      return cached || refresh
    }),
  )
})
