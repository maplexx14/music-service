const { firefox } = require('../../node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const powershell = source => execFileSync('powershell.exe', ['-NoProfile', '-Command', source], { encoding: 'utf8', windowsHide: true }).trim();
const firefoxPids = () => JSON.parse(powershell("@(Get-CimInstance Win32_Process -Filter \"name='firefox.exe'\" | Select-Object -ExpandProperty ProcessId) | ConvertTo-Json -Compress"));

(async () => {
  const originalPids = new Set(firefoxPids());
  const browser = await firefox.launch({ headless: process.env.FIREFOX_GPU_HEADFUL !== '1', firefoxUserPrefs: {
    'gfx.webrender.all': true, 'layers.acceleration.force-enabled': true,
    'layout.frame_rate': 144,
  } });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const errors = [];
  await page.addInitScript(() => sessionStorage.setItem('no-gpu', '0'));
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto('http://127.0.0.1:3001/__cd-preview.html');
    await page.waitForSelector('.cd-deck-canvas.is-ready', { timeout: 90000 });
    await page.evaluate(() => {
      const state = window.__store.getState();
      window.__store.setState({ isPlaying: true, audibleTrackId: state.currentTrack.id, heavyCoverTrackId: state.currentTrack.id });
      window.__ticker = setInterval(() => window.__store.setState({ currentTime: window.__store.getState().currentTime + .25 }), 250);
    });
    await page.waitForTimeout(8000);
    const measuredPids = firefoxPids().filter(pid => !originalPids.has(pid));
    const info = await page.evaluate(() => {
      const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl');
      const debug = gl?.getExtension('WEBGL_debug_renderer_info');
      const renderer = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return { userAgent: navigator.userAgent, renderer, hidden: document.hidden,
        canvases: [...document.querySelectorAll('canvas')].map(el => ({ class: el.className, width: el.width, height: el.height, visible: getComputedStyle(el).visibility, display: getComputedStyle(el).display })) };
    });
    fs.writeFileSync(path.join(__dirname, 'firefox-info.json'), JSON.stringify(info, null, 2));
    console.log(JSON.stringify({ renderer: info.renderer, errors, measuredPids }));
    for (const mode of ['baseline', 'no-ambient', 'paused', 'baseline-again']) {
      await page.evaluate(mode => {
        document.querySelector('.cd-deck-ambient').style.display = mode === 'no-ambient' ? 'none' : '';
        window.__store.setState({ isPlaying: mode !== 'paused' });
      }, mode);
      await page.waitForTimeout(2000);
      const gpuSamples = JSON.parse(powershell(`$ids = @(${measuredPids.join(',')}); $values = @(Get-Counter '\\GPU Engine(*)\\Utilization Percentage' -MaxSamples 4 -SampleInterval 1 -ErrorAction SilentlyContinue | ForEach-Object { $sum = 0; foreach ($sample in $_.CounterSamples) { if ($sample.InstanceName -match '^pid_(\\d+)_.*engtype_3d$' -and $ids -contains [int]$Matches[1] -and $sample.Status -eq 0) { $sum += $sample.CookedValue } }; $sum }); ConvertTo-Json -InputObject $values -Compress`));
      const metrics = await page.evaluate(() => document.querySelector('.cd-deck-scene').cdPerformance());
      console.log(JSON.stringify({ mode, gpuSamples, metrics }));
      await page.screenshot({ path: path.join(__dirname, `firefox-${mode}.png`) });
    }
    fs.writeFileSync(path.join(__dirname, 'firefox-errors.json'), JSON.stringify(errors));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
