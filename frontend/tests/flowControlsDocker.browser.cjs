const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright-core')

;(async () => {
  const origin = process.env.FLOW_CONTROLS_URL || 'http://127.0.0.1:3000'
  const dist = path.join(__dirname, '../dist')
  assert.equal(await (await fetch(origin)).text(), fs.readFileSync(path.join(dist, 'index.html'), 'utf8'))
  const styles = fs.readdirSync(path.join(dist, 'assets')).filter(file => /^(Home|DesktopCdPlayer)-.*\.css$/.test(file))
  const browser = await chromium.launch({ executablePath: process.env.FLOW_CONTROLS_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' })
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: width === 390, hasTouch: width === 390 })
      await page.goto(origin)
      await page.setContent('<div class="hero-section has-mobile-deck"><div class="flow-controls"><button class="flow-start-button">Включить поток</button><a class="wave-settings-link">Настроить поток</a></div></div>')
      for (const file of styles) await page.addStyleTag({ url: `${origin}/assets/${file}` })
      const heights = await page.locator('.flow-controls').evaluate(node => [...node.children].map(button => getComputedStyle(button).height))
      assert.deepEqual(heights, width === 390 ? ['36px', '36px'] : ['44px', '44px'])
      console.log(`PASS Docker ${width}px: buttons ${heights.join(', ')}`)
      await page.close()
    }
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
