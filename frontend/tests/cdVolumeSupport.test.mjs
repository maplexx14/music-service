import assert from 'node:assert/strict'
import test from 'node:test'
import { supportsCdVolume } from '../src/utils/gpu.js'

test('iOS keeps the cached chassis for Safari and other browsers', () => {
  for (const browser of ['Version/18.0 Safari/604.1', 'CriOS/140.0', 'FxiOS/140.0']) {
    assert.equal(supportsCdVolume({ userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) ${browser}` }), false)
  }
  assert.equal(supportsCdVolume({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 5 }), false)
  assert.equal(supportsCdVolume({ userAgent: 'Mozilla/5.0 (iPad)' }), false)
})

test('desktop and Android retain volume rendering', () => {
  assert.equal(supportsCdVolume({ userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0' }), true)
  assert.equal(supportsCdVolume({ userAgent: 'Mozilla/5.0 (Linux; Android 15)' }), true)
  assert.equal(supportsCdVolume({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 0 }), true)
})
