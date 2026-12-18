import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'

const source = await readFile(new URL('../src/services/staleBuild.js', import.meta.url), 'utf8')
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
function environment(online) {
  const names = new Set(['bolt-shell-v12', 'bolt-offline-v1', 'bolt-covers-v1'])
  const storage = new Map()
  let reloads = 0
  const caches = { keys: async () => [...names], delete: async (key) => names.delete(key) }
  const layoutEffects = []
  const context = vm.createContext({
    navigator: { onLine: online }, caches, Date,
    isOffline: () => !online,
    useOffline: () => !online,
    useScreen: () => ({ active: true }),
    PageLoadError: () => {},
    Spinner: () => {},
    createElement: (component, props) => (props && component ? { component, ...props } : props),
    useState: (initial) => [initial, () => {}],
    useRef: (initial) => ({ current: initial }),
    useEffect: () => {},
    useLayoutEffect: (fn) => { layoutEffects.push(fn) },
    lazy: (factory) => ({ factory }),
    console: { error() {} },
    diag() {},
    sessionStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    location: { reload: () => { reloads++ } },
    window: { caches, location: { reload: () => { reloads++ } }, addEventListener() {} },
    document: {}, setTimeout() {},
  })
  vm.runInContext(source.replace(/\r\n/g, '\n').replace(/^import .+\n/gm, '').replace(/\bexport /g, '') + '\nthis.reloadForStaleBuild = reloadForStaleBuild; this.lazyScreen = lazyScreen;', context)
  return { context, names, storage, layoutEffects, reloads: () => reloads }
}

test('a failing lazy screen leaves the document and offline shell running', async () => {
  for (const online of [true, false]) {
    const app = environment(online)
    const screen = app.context.lazyScreen(() => Promise.reject(new TypeError('Failed to fetch dynamically imported module')))
    await screen.preload()
    const { default: unavailable } = await screen.factory()
    assert.equal(typeof unavailable, 'function')
    assert.equal(typeof unavailable().onRetry, online ? 'function' : 'undefined')
    assert.equal(app.reloads(), 0)
    assert.ok(app.names.has('bolt-shell-v12'))
    assert.ok(app.names.has('bolt-offline-v1'))
    if (online) {
      await unavailable().onRetry()
      assert.equal(app.reloads(), 1)
    }
  }
})

test('a transient lazy screen failure retries import before reloading the app', async () => {
  const app = environment(true)
  let attempts = 0
  const Page = () => 'ok'
  const screen = app.context.lazyScreen(() => {
    attempts++
    return attempts === 1
      ? Promise.reject(new TypeError('Failed to fetch dynamically imported module'))
      : Promise.resolve({ default: Page })
  })
  const { default: unavailable } = await screen.factory()
  assert.equal(attempts, 1)
  await unavailable().onRetry()
  assert.equal(attempts, 2)
  assert.equal(app.reloads(), 0)
  assert.ok(app.names.has('bolt-shell-v12'))
})

test('a tab that failed while hidden silently retries when it becomes active online', async () => {
  const app = environment(true)
  let attempts = 0
  let active = false
  let resolvedPage = null
  const Page = () => 'ok'
  app.context.useScreen = () => ({ active })
  app.context.useState = (initial) => [
    initial === null ? resolvedPage : initial,
    (next) => {
      const value = typeof next === 'function' ? next(resolvedPage) : next
      if (value === Page) resolvedPage = value
    },
  ]
  const screen = app.context.lazyScreen(() => {
    attempts++
    return attempts === 1
      ? Promise.reject(new TypeError('Failed to fetch dynamically imported module'))
      : Promise.resolve({ default: Page })
  })
  const { default: unavailable } = await screen.factory()
  assert.equal(attempts, 1)
  unavailable()
  app.layoutEffects.pop()()
  assert.equal(attempts, 1)

  active = true
  unavailable()
  app.layoutEffects.pop()()
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(attempts, 2)
  assert.equal(resolvedPage, Page)
  assert.equal(app.reloads(), 0)
})

test('a missing page chunk offline preserves the shell, downloads and current document', async () => {
  const app = environment(false)
  assert.equal(await app.context.reloadForStaleBuild(), false)
  assert.ok(app.names.has('bolt-shell-v12'))
  assert.ok(app.names.has('bolt-offline-v1'))
  assert.equal(app.storage.size, 0)
  assert.equal(app.reloads(), 0)
})

test('online recovery requires an explicit action and preserves downloaded music', async () => {
  const app = environment(true)
  assert.equal(await app.context.reloadForStaleBuild(), false)
  assert.equal(app.reloads(), 0)
  assert.equal(await app.context.reloadForStaleBuild({ force: true }), true)
  assert.equal(app.names.has('bolt-shell-v12'), false)
  assert.ok(app.names.has('bolt-offline-v1'))
  assert.ok(app.names.has('bolt-covers-v1'))
  assert.equal(app.reloads(), 1)
  assert.equal(await app.context.reloadForStaleBuild(), false)
  assert.equal(app.reloads(), 1)
})

test('inline boot recovery also preserves offline caches, including a manual retry', () => {
  const app = environment(false)
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find((match) => match[1].includes("var KEY = 'bolt-stale-reload-at'"))[1]
  vm.runInContext(script.replace("window.addEventListener('error'", "window.testRecover = recover; window.addEventListener('error'"), app.context)
  assert.equal(app.context.window.testRecover(false), false)
  assert.equal(app.context.window.testRecover(true), false)
  assert.ok(app.names.has('bolt-shell-v12'))
  assert.equal(app.reloads(), 0)
  assert.equal(app.storage.size, 0)
})

test('inline boot recovery never reloads automatically on a network error', () => {
  const app = environment(true)
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find((match) => match[1].includes("var KEY = 'bolt-stale-reload-at'"))[1]
  vm.runInContext(script.replace("window.addEventListener('error'", "window.testRecover = recover; window.addEventListener('error'"), app.context)
  assert.equal(app.context.window.testRecover(false), false)
  assert.equal(app.reloads(), 0)
  assert.equal(app.storage.size, 0)
  assert.ok(app.names.has('bolt-shell-v12'))
})
