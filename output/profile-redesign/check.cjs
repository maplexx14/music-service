const { chromium } = require('playwright-core')
const fs = require('fs')
const path = require('path')
const phase = process.argv[2] || 'after'
const user = { id: 90001, username: 'listener', full_name: 'Александр', email: 'listener@example.test', preferred_genres: [], preferred_artists: [], excluded_artists: [], discovery_ratio: 0.2, preferences_completed: true }

;(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
  const results = []
  for (const [width, height, route] of [[390, 844, '/settings'], [390, 844, '/settings/app'], [1280, 900, '/settings/app'], [320, 740, '/settings/app'], [768, 1024, '/settings/wave'], [1920, 1080, '/settings/account'], [375, 812, '/settings/feedback'], [390, 844, '/settings/taste']]) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' })
    await context.addInitScript((user) => localStorage.setItem('auth-storage', JSON.stringify({ token: 'visual-check-fixture', user })), user)
    await context.route('**/api/**', async (request) => {
      const url = new URL(request.request().url()).pathname
      let body = []
      if (url.endsWith('/auth/me')) body = user
      else if (url.endsWith('/auth/refresh')) body = { access_token: 'visual-check-fixture' }
      else if (url.endsWith('/users/me/taste')) body = { genres: [], artists: [] }
      else if (url.endsWith('/tracks/flow') || url.endsWith('/recommendations')) body = { tracks: [] }
      await request.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
    })
    const page = await context.newPage()
    await page.goto((process.env.SETTINGS_CHECK_URL || 'http://localhost:3000') + route)
    await page.locator('.settings-header').waitFor()
    await page.waitForTimeout(600)
    const name = `${phase}-${width}-${route.split('/')[2] || 'profile'}`
    await page.screenshot({ path: path.join(__dirname, name + '.png'), fullPage: true })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    results.push({ name, overflow })
    if (phase === 'after' && width === 390 && route === '/settings') {
      await page.getByRole('link', { name: /Приложение/ }).click()
      await page.waitForURL('**/settings/app')
      await page.waitForTimeout(600)
      const toggle = page.getByRole('checkbox', { name: 'Запоминать плеер', exact: true })
      const before = await toggle.isChecked()
      await toggle.setChecked(!before)
      if (await toggle.isChecked() === before) throw Error('Toggle did not change')
      await toggle.setChecked(before)
      await toggle.focus()
      await page.keyboard.press('Space')
      if (await toggle.isChecked() === before) throw Error('Keyboard toggle did not change')
      await page.keyboard.press('Space')
      results.push({ navigation: true, toggle: true })
    }
    await context.close()
  }
  fs.writeFileSync(path.join(__dirname, `${phase}-checks.json`), JSON.stringify(results, null, 2))
  console.log(JSON.stringify(results))
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })
