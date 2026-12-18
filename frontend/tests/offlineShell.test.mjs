import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'
import { offlineUiAssets } from '../scripts/offline-ui-manifest.mjs'

test('offline player manifest includes transitive modules, styles and artwork without unrelated pages', () => {
  const chunk = (name, facade, imports = [], css = [], assets = []) => ({ type: 'chunk', fileName: name, facadeModuleId: facade, imports, viteMetadata: { importedCss: new Set(css), importedAssets: new Set(assets) } })
  const files = offlineUiAssets({
    'mobile-main.js': chunk('mobile-main.js', 'C:/app/mobile-december/src/main.jsx', ['mobile-runtime.js'], ['mobile-main.css']),
    'desktop-main.js': chunk('desktop-main.js', 'C:/app/src/main.jsx', ['desktop-runtime.js'], ['desktop-main.css']),
    'mobile-runtime.js': chunk('mobile-runtime.js', ''),
    'desktop-runtime.js': chunk('desktop-runtime.js', ''),
    'home.js': chunk('home.js', 'C:/app/src/pages/Home.jsx', ['deck.js', 'shared.js'], ['home.css']),
    'deck.js': chunk('deck.js', 'C:/app/src/components/DesktopCdPlayer.jsx', ['shared.js'], ['deck.css'], ['cover.webp']),
    'scene.js': chunk('scene.js', 'C:/app/src/utils/cdDeckScene.js', ['shared.js']),
    'shared.js': chunk('shared.js', '', ['home.js']),
    'admin.js': chunk('admin.js', 'C:/app/src/pages/Admin.jsx'),
    'external.js': chunk('external.js', 'C:/app/src/pages/ExternalPlaylist.jsx', ['shared.js'], ['external.css']),
    'link.js': chunk('link.js', 'C:/app/src/pages/LinkPlaylist.jsx', ['shared.js'], ['link.css']),
    'track.js': chunk('track.js', 'C:/app/src/pages/Track.jsx', ['shared.js']),
    'geometry.js': { type: 'asset', fileName: 'assets/cdGeometry.worker-test.js' },
    'assets/fflate.module-test.js': chunk('assets/fflate.module-test.js', ''),
  })
  for (const name of ['home.js', 'deck.js', 'scene.js', 'shared.js', 'home.css', 'deck.css', 'cover.webp', 'external.js', 'external.css', 'link.js', 'link.css', 'track.js']) assert.ok(files.includes('/' + name), name)
  assert.equal(files.includes('/admin.js'), false)
  assert.ok(files.includes('/assets/cdGeometry.worker-test.js'))
  assert.ok(files.includes('/assets/fflate.module-test.js'))
  for (const name of ['mobile-main.js', 'desktop-main.js', 'mobile-runtime.js', 'desktop-runtime.js', 'mobile-main.css', 'desktop-main.css']) assert.ok(files.includes('/' + name), name)
})

const sw = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8')
function worker() {
  const stores = new Map()
  const listeners = new Map()
  let skippedWaiting = false
  const keyOf = (path) => new URL(typeof path === 'string' ? path : path.url, 'https://bolt.test').href
  const caches = {
    async keys() {
      return [...stores.keys()]
    },
    async delete(name) {
      return stores.delete(name)
    },
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map())
      const entries = stores.get(name)
      return {
        match: async (path) => entries.get(keyOf(path))?.clone(),
        put: async (path, response) => entries.set(keyOf(path), response.clone()),
        delete: async (path) => entries.delete(keyOf(path)),
        keys: async () => [...entries.keys()].map((path) => new Request(path)),
        add: async (path) => {
          const response = await context.fetch(path)
          if (!response.ok) throw new Error('Asset unavailable')
          entries.set(keyOf(path), response.clone())
        },
        addAll: async () => {},
      }
    },
    async match(path) {
      for (const entries of stores.values()) if (entries.has(keyOf(path))) return entries.get(keyOf(path)).clone()
    },
  }
  const context = vm.createContext({
    caches, Response, Request, URL, Set, Headers, Promise,
    setTimeout: () => 1,
    clearTimeout: () => {},
    importScripts() {},
    self: {
      location: { origin: 'https://bolt.test' },
      addEventListener: (type, callback) => listeners.set(type, callback),
      skipWaiting: () => { skippedWaiting = true },
    },
    fetch: async (path) => path === '/offline-ui.json'
      ? new Response(JSON.stringify(['/assets/home.js', '/assets/scene.js']))
      : new Response('asset', { headers: { 'Content-Type': 'image/webp' } }),
  })
  vm.runInContext(sw, context)
  return { context, caches, stores, listeners, didSkipWaiting: () => skippedWaiting }
}

test('a notification routes the existing player without reloading its document', async () => {
  const app = worker()
  let message, task, focused = false
  const client = {
    url: 'https://bolt.test/library',
    focus: async () => { focused = true; return client },
    navigate: () => { throw new Error('Must preserve the running player') },
    postMessage: (data) => { message = data },
  }
  app.context.self.clients = {
    matchAll: async () => [client],
    openWindow: () => { throw new Error('Must reuse the existing window') },
  }
  app.listeners.get('notificationclick')({
    notification: { close() {}, data: { url: '/playlists/123?push=1' } },
    waitUntil: (promise) => { task = promise },
  })
  await task
  assert.equal(focused, true)
  assert.equal(message.type, 'bolt:navigate')
  assert.equal(message.url, 'https://bolt.test/playlists/123?push=1')
})

test('a new shell is committed only after the lazy player files have been cached', async () => {
  const app = worker()
  await app.context.cacheShell(new Response('<script src="/assets/main.js"></script>'))
  assert.ok(await app.caches.match('/'))
  assert.ok(await app.caches.match('/assets/main.js'))
  assert.ok(await app.caches.match('/assets/home.js'))
  assert.ok(await app.caches.match('/assets/scene.js'))
})

test('a failed player download preserves the previous working shell', async () => {
  const app = worker()
  const cache = await app.caches.open('bolt-shell-v13')
  await cache.put('/', new Response('previous working shell'))
  const fetch = app.context.fetch
  app.context.fetch = (path) => path === '/assets/scene.js' ? Promise.resolve(new Response('', { status: 503 })) : fetch(path)
  await assert.rejects(app.context.cacheShell(new Response('<script src="/assets/main.js"></script>')))
  assert.equal(await (await cache.match('/')).text(), 'previous working shell')
})

test('a first install waits for a complete offline shell', async () => {
  const app = worker()
  const fetch = app.context.fetch
  app.context.fetch = (path) => path === '/offline-ui.json' ? Promise.resolve(new Response('', { status: 503 })) : fetch(path)
  let installed
  app.listeners.get('install')({ waitUntil: (task) => { installed = task } })
  await assert.rejects(installed, /manifest unavailable/)
  assert.equal(app.didSkipWaiting(), false)

  app.context.fetch = fetch
  app.listeners.get('install')({ waitUntil: (task) => { installed = task } })
  await installed
  assert.equal(app.didSkipWaiting(), true)
  assert.ok(await app.caches.match('/'))
})

test('navigation prefers fresh HTML over a cached shell when the network responds in time', async () => {
  const app = worker()
  const cache = await app.caches.open('bolt-shell-v26')
  await cache.put('/', new Response('old shell'))
  app.context.fetch = async (path) => path === '/offline-ui.json'
    ? new Response(JSON.stringify([]))
    : new Response('fresh shell', { status: 200 })
  let response
  app.listeners.get('fetch')({
    request: { url: 'https://bolt.test/', method: 'GET', mode: 'navigate', headers: new Headers() },
    waitUntil() {},
    respondWith: (task) => { response = task },
  })
  assert.equal(await (await response).text(), 'fresh shell')
})

test('activate keeps previous shell caches while open tabs are still running', async () => {
  const app = worker()
  const oldCache = await app.caches.open('bolt-shell-v25')
  await oldCache.put('/assets/old-tab.js', new Response('old chunk'))
  await app.caches.open('bolt-shell-v26')
  let claimed = false
  let windows = [{ url: 'https://bolt.test/' }]
  app.context.self.clients = {
    matchAll: async () => windows,
    claim: async () => { claimed = true },
  }
  let activated
  app.listeners.get('activate')({ waitUntil: (task) => { activated = task } })
  await activated
  assert.equal(claimed, true)
  assert.ok(app.stores.has('bolt-shell-v25'))
  assert.ok(await app.caches.match('/assets/old-tab.js'))

  windows = []
  app.listeners.get('activate')({ waitUntil: (task) => { activated = task } })
  await activated
  assert.equal(app.stores.has('bolt-shell-v25'), false)
  assert.ok(app.stores.has('bolt-shell-v26'))
})

test('a fast 503 uses the cached shell, or the server response if there is no shell', async () => {
  const app = worker()
  app.context.fetch = async () => new Response('Gateway unavailable', { status: 503 })
  const navigate = () => {
    let response
    app.listeners.get('fetch')({
      request: { url: 'https://bolt.test/downloads', method: 'GET', mode: 'navigate', headers: new Headers() },
      waitUntil() {},
      respondWith: (task) => { response = task },
    })
    return response
  }
  assert.equal((await navigate()).status, 503)
  const cache = await app.caches.open('bolt-shell-v16')
  await cache.put('/', new Response('working shell'))
  assert.equal(await (await navigate()).text(), 'working shell')
})

test('a module load with an Origin header can use its precached asset', async () => {
  const app = worker()
  const module = new Request('https://bolt.test/assets/track.js', { headers: { Origin: 'https://bolt.test' } })
  app.caches.match = async (request, options) => {
    assert.equal(request, module)
    return options?.ignoreVary ? new Response('cached module', { headers: { Vary: 'Origin' } }) : undefined
  }
  app.context.fetch = async () => { throw new Error('Offline') }
  let response
  app.listeners.get('fetch')({ request: module, respondWith: (task) => { response = task } })
  assert.equal(await (await response).text(), 'cached module')
})

test('player atlases can be read without network and retain only four appearances', async () => {
  const app = worker()
  for (let i = 0; i < 6; i++) await app.context.playerFrameResponse(new Request(`https://bolt.test/cd-player-frames/body-${i}.webp`))
  const cache = await app.caches.open('bolt-player-frames-v1')
  assert.equal((await cache.keys()).length, 4)
  app.context.fetch = () => { throw new Error('Offline') }
  const response = await app.context.playerFrameResponse(new Request('https://bolt.test/cd-player-frames/body-5.webp'))
  assert.equal(await response.text(), 'asset')
})
