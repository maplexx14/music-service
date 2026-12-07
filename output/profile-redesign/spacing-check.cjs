const { chromium } = require('playwright-core')
const fs = require('fs')
;(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await page.goto('http://localhost:3000')
    for (const file of ['frontend/src/index.css', 'frontend/src/components/Layout.css', 'frontend/src/pages/Home.css', 'frontend/src/components/DesktopCdPlayer.css']) {
      await page.addStyleTag({ content: fs.readFileSync(file, 'utf8') })
    }
    await page.evaluate(() => {
      document.body.innerHTML = '<div class="layout"><main class="main-content"><div class="screen-scroll"><div class="page-container home-page"><div class="home-intro"><header class="mobile-header"><div class="mobile-logo-img" style="width:48px"></div></header><section class="hero-section"><div class="flow-controls"><button class="flow-start-button">Включить поток</button></div></section></div></div></div></main><nav class="mobile-nav-global"></nav></div>'
    })
    let count = 0
    for (const safeTop of [0, 47]) for (const safeBottom of [0, 12, 34]) for (const deck of [false, true]) for (const player of [false, true]) {
      const gap = await page.evaluate(({ safeTop, safeBottom, deck, player }) => {
        document.documentElement.style.setProperty('--safe-top', `${safeTop}px`)
        document.documentElement.style.setProperty('--safe-bottom', `${safeBottom}px`)
        document.querySelector('.hero-section').classList.toggle('has-mobile-deck', deck)
        const layout = document.querySelector('.layout')
        layout.toggleAttribute('data-has-player', player)
        const css = getComputedStyle(layout)
        const navTop = document.querySelector('nav').getBoundingClientRect().top
        const panelTop = player ? navTop - 10 - parseFloat(css.getPropertyValue('--player-height')) : navTop
        return panelTop - document.querySelector('.flow-controls').getBoundingClientRect().bottom
      }, { safeTop, safeBottom, deck, player })
      if (Math.abs(gap - 16) > 1) throw Error(JSON.stringify({ safeTop, safeBottom, deck, player, gap }))
      count++
    }
    console.log(`PASS: ${count} layouts; flow controls stay 16px above navigation/player`)
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exit(1) })
