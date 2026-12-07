const assert = require('node:assert/strict')
const { webkit } = require('playwright-core')

// Requires Vite on CD_MOTION_URL (default port 3011).
;(async () => {
  const browser = await webkit.launch({ ...(process.env.CD_MOTION_BROWSER ? { executablePath: process.env.CD_MOTION_BROWSER } : {}) })
  try {
    for (const software of ['0', '1']) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.addInitScript(value => sessionStorage.setItem('no-gpu', value), software)
      await page.goto(`${process.env.CD_MOTION_URL || 'http://127.0.0.1:3011'}/tests/fixtures/cdMotion.html`)
      const moving = () => page.waitForFunction(() => document.getAnimations().some(animation => animation.id === 'cd-player-playback-tilt' && animation.playState === 'running'), null, { timeout: 15000 })
      await moving()
      if (software === '0') {
        await page.locator('.cd-deck-canvas[data-engine]').evaluate(node => node.dispatchEvent(new Event('webglcontextlost', { cancelable: true })))
        await page.waitForSelector('.cd-deck-scene.is-static', { timeout: 15000 })
        await moving()
      }
      await page.evaluate(() => window.motionPlayer.setState({ isPlaying: false }))
      await page.waitForFunction(() => !document.getAnimations().some(animation => animation.id === 'cd-player-playback-tilt' && animation.playState === 'running'))
      await page.evaluate(() => window.motionPlayer.setState({ isPlaying: true }))
      await moving()
      await page.evaluate(() => window.motionSettings.getState().setLiteMode(true))
      await page.waitForFunction(() => !document.getAnimations().some(animation => animation.id === 'cd-player-playback-tilt' && animation.playState === 'running'))
      await page.evaluate(() => window.motionSettings.getState().setLiteMode(false))
      await moving()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.waitForFunction(() => !document.getAnimations().some(animation => animation.id === 'cd-player-playback-tilt' && animation.playState === 'running'))
      assert.deepEqual(errors, [])
      console.log(`PASS mobile WebKit ${software === '1' ? 'automatic software rendering' : 'context loss recovery'}: tilt, pause, resume, reduced motion`)
      await page.close()
    }
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
