import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'

const source = await readFile(new URL('../src/utils/powerSave.js', import.meta.url), 'utf8')
const script = new vm.Script(source.replace(/^import [^\r\n]*\r?\n/gm, '').replace(/^export /gm, '') +
  '\n;({ installPowerSaveWatch, isPowerSave })')

function installWatch({ standalone = false, android = false, cached = false } = {}) {
  const storage = new Map(cached ? [['power-save', '1']] : [])
  const classes = new Set()
  const frames = []
  let initialSample, periodicSample
  const watcher = script.runInContext(vm.createContext({
    isStandalone: standalone, isAndroid: android, diag() {}, window: {},
    document: {
      hidden: false,
      addEventListener() {},
      documentElement: { classList: {
        add: (name) => classes.add(name),
        toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name),
      } },
    },
    sessionStorage: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    setTimeout: (callback) => { initialSample = callback },
    setInterval: (callback) => { periodicSample = callback },
    requestAnimationFrame: (callback) => frames.push(callback),
  }))
  watcher.installPowerSaveWatch()
  return {
    ...watcher, classes, storage,
    sample(fps, periodic = false) {
      const start = periodic ? periodicSample : initialSample
      start?.()
      for (let frame = 0; frames.length; frame++) frames.shift()(frame * 1000 / fps)
    },
  }
}

test('a 30 Hz installed PWA ignores and removes a previous power-saving flag', () => {
  const app = installWatch({ standalone: true, cached: true })
  assert.equal(app.isPowerSave(), false)
  app.sample(30)
  app.sample(30, true)
  assert.equal(app.isPowerSave(), false)
  assert.equal(app.classes.has('power-save'), false)
  assert.equal(app.storage.has('power-save'), false)
})

test('Android tabs do not apply a stale power-saving flag', () => {
  const app = installWatch({ android: true, cached: true })
  app.sample(30)
  assert.equal(app.isPowerSave(), false)
  assert.equal(app.classes.has('power-save'), false)
  assert.equal(app.storage.has('power-save'), false)
})

test('regular browser tabs can still adapt to a sustained 30 Hz cap', () => {
  const app = installWatch()
  app.sample(30)
  assert.equal(app.isPowerSave(), true)
  assert.equal(app.classes.has('power-save'), true)
  app.sample(60, true)
  assert.equal(app.isPowerSave(), false)
  assert.equal(app.classes.has('power-save'), false)
})
