const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 1000 } });
    const user = { id: '10000000-0000-4000-8000-000000000001', username: 'listener', preferences_completed: true, preferred_genres: [], preferred_artists: [], excluded_artists: [] };
    await context.addInitScript(user => localStorage.setItem('auth-storage', JSON.stringify({ token: 'fixture', user })), user);
    await context.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({ json: path.endsWith('/auth/me') ? user : path.endsWith('/auth/refresh') ? { access_token: 'fixture' } : path.endsWith('/recommendations') ? { tracks: [] } : [] });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:3000');
    await page.waitForFunction(() => [...document.querySelectorAll('.hero-flow-ambient img')].length === 3 && [...document.querySelectorAll('.hero-flow-ambient img')].every(img => img.naturalWidth));
    const result = await page.evaluate(async () => {
      const orbits = [...document.querySelectorAll('.hero-flow-ambient .cd-deck-ambient-orbit')];
      const counts = orbits.map(() => 0);
      const observer = new MutationObserver(records => records.forEach(record => counts[orbits.indexOf(record.target)]++));
      orbits.forEach(orbit => observer.observe(orbit, { attributes: true, attributeFilter: ['style'] }));
      await new Promise(resolve => setTimeout(resolve, 1100));
      observer.disconnect();
      return { counts, animations: orbits.map(orbit => getComputedStyle(orbit).animationName), transforms: orbits.map(orbit => orbit.style.transform) };
    });
    assert.ok(result.counts.every(count => count >= 5 && count <= 24), JSON.stringify(result));
    assert.equal(new Set(result.counts).size, 1, 'All glow layers share the same tick');
    assert.ok(result.animations.every(name => name === 'none'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(100);
    const before = await page.locator('.hero-flow-ambient .cd-deck-ambient-orbit').evaluateAll(nodes => nodes.map(node => node.style.transform));
    await page.waitForTimeout(200);
    assert.deepEqual(await page.locator('.hero-flow-ambient .cd-deck-ambient-orbit').evaluateAll(nodes => nodes.map(node => node.style.transform)), before);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForTimeout(100);
    assert.notDeepEqual(await page.locator('.hero-flow-ambient .cd-deck-ambient-orbit').evaluateAll(nodes => nodes.map(node => node.style.transform)), before);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ result, reducedMotion: 'paused and resumed', errors }));
    await page.screenshot({ path: 'output/player-load-perf/ambient-cadence-docker.png' });
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
