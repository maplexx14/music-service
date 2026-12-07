
const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright-core');
const root = 'http://127.0.0.1:3000';
const sampleCount = 8000 * 12;
const wav = Buffer.alloc(44 + sampleCount * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4);
wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28);
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(sampleCount * 2, 40);
const badAudio = Buffer.alloc(8192, 0xff);
const profile = {id:'10000000-0000-4000-8000-000000000001',username:'listener',preferred_genres:[],preferred_artists:[],excluded_artists:[],preferences_completed:true};
const tracks = ['flow001','flow002','flow003'].map((id,n) => ({
  id: 'ytmusic:' + id, source: 'ytmusic', external_id: id, title: 'Flow track ' + (n + 1),
  artist: 'Fixture artist', duration: 12, stream_url: root + '/api/ytdlp/stream/' + id
}));
async function runScenario(browser, mode) {
  const context = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const routes = [];
  const faults = [];
  try {
    await context.addInitScript((user) => {
      localStorage.setItem('auth-storage', JSON.stringify({token:'browser-fixture',user}));
      sessionStorage.setItem('power-save', '1');
      Object.defineProperty(navigator, 'standalone', {configurable:true, get:() => true});
      window.testDocument = Math.random();
      window.testAudios = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        if (!window.testAudios.includes(this)) window.testAudios.push(this);
        return play.apply(this, args);
      };
    }, profile);
    await context.route('**/api/**', async route => {
      const req = route.request(), url = new URL(req.url());
      if (/\/api\/ytdlp\/stream\//.test(url.pathname)) {
        const id = url.pathname.split('/').at(-1), retry = url.searchParams.has('_media_retry');
        const invalid = id === 'flow001' && (!retry || mode === 'skip');
        const contents = invalid ? badAudio : wav;
        const range = req.headers().range;
        routes.push({id, retry, fmt:url.searchParams.get('fmt'), type:req.resourceType(),range});
        let start=0, end=contents.length-1;
        const match = range?.match(/^bytes=(\d+)-(\d*)$/);
        const headers = {'accept-ranges':'bytes', 'cache-control':'no-store'};
        if (match) {
          start=Number(match[1]); end=Math.min(end, match[2] ? Number(match[2]) : end);
          headers['content-range']='bytes '+start+'-'+end+'/'+contents.length;
        }
        await route.fulfill({status:match ? 206 : 200, contentType:invalid?'audio/aac':'audio/wav', headers,
          body:contents.subarray(start,end+1)});
        return;
      }
      let body = [];
      if (url.pathname.endsWith('/auth/me')) body = profile;
      else if (url.pathname.endsWith('/auth/refresh')) body={access_token:'browser-fixture'};
      else if (url.pathname.endsWith('/recommendations/flow')) body=tracks;
      
      else if (url.pathname.endsWith('/playlists/me/liked')) body={id:'fixture-liked',name:'Liked',tracks:[],is_liked:true};
      else if (url.pathname.endsWith('/recommendations') || url.pathname.endsWith('/recommendations/')) body={tracks:[]};
      else if (url.pathname.includes('prefetch')) body={ready:false};
      await route.fulfill({status:200,json:body});
    });
    const page=await context.newPage();
    page.on('pageerror', error => faults.push(error.message));
    await page.goto(root + '/', {waitUntil:'domcontentloaded'});
    await page.locator('.mobile-nav-global').waitFor({timeout:12000});
    const start = page.locator('.wave-title--initial');
    await start.waitFor({state:'attached',timeout:12000});
    const initialHero = await page.locator('.hero-section').evaluate(el => ({top:el.getBoundingClientRect().top,height:el.getBoundingClientRect().height})); await start.dispatchEvent('click');
    const target = mode==='skip'?'flow002':'flow001';
    try {
      await page.waitForFunction(target => window.testAudios?.some(audio =>
        audio.src.includes('/'+target) && !audio.paused && audio.currentTime > 0.65
      ), target, {timeout:mode==='baseline'?5500:12000});
    } catch (error) {
      console.log(JSON.stringify({mode,routes,faults,media:await page.evaluate(() =>
        window.testAudios.map(a => ({src:a.src, code:a.error?.code, ready:a.readyState, t:a.currentTime}))) }));
      if (mode==='baseline' && routes.some(r=>r.id==='flow001' && r.type==='fetch' && r.range==='bytes=0-1')) return;
      throw error;
    }
    if (mode === 'baseline') throw Error('Old build unexpectedly recovered');
    assert.ok(routes.some(r => r.id==='flow001' && r.type==='fetch' && r.range==='bytes=0-1'));
    assert.ok(routes.some(r => r.id==='flow001' && r.retry && r.fmt===null && r.type!=='fetch'));
    
    if (mode==='recover') {
      const docId=await page.evaluate(() => window.testDocument);
      assert.deepEqual(faults,[]);
      await page.locator('.mobile-nav-global-item').nth(1).tap({timeout:7000});
      await page.waitForURL('**/search',{timeout:7000});
      await page.locator('.mobile-nav-global-item').nth(0).tap({timeout:7000});
      await page.waitForURL(root + '/', {timeout:7000});
      assert.equal(await page.evaluate(() => window.testDocument),docId);
      const style = await page.locator('.mobile-nav-global').evaluate(el => ({
        backdrop: getComputedStyle(el).backdropFilter ?? getComputedStyle(el).webkitBackdropFilter ?? 'none',
        shadow: getComputedStyle(el).boxShadow,
        powerSave: document.documentElement.classList.contains('power-save'),
        savedPower: sessionStorage.getItem('power-save')
      }));
      assert.equal(style.backdrop,'none');
      assert.ok(style.shadow==='none' || (style.shadow.includes('inset') && !style.shadow.includes('), ')));
      assert.equal(style.powerSave,false);
      assert.equal(style.savedPower,null);
    }
    await page.waitForFunction(() => { const image=document.querySelector('.desktop-cd-player.is-mobile .cd-deck-ambient-artwork'); return image?.naturalWidth > 0; }, null, {timeout:12000});
    const light=await page.locator('.desktop-cd-player.is-mobile .cd-deck-ambient').evaluate(el=>({size:el.getBoundingClientRect().width,orbit:getComputedStyle(el.querySelector('.cd-deck-ambient-orbit')).animationName,opacity:getComputedStyle(el.querySelector('img')).opacity}));
    assert.ok(light.size > 300); assert.equal(light.orbit,'cd-ambient-orbit');
    const positions=await page.evaluate(()=>{const nav=document.querySelector('.mobile-nav-global').getBoundingClientRect(),control=document.querySelector('.flow-controls').getBoundingClientRect();return {nav:{top:nav.top,bottom:nav.bottom},control:{top:control.top,bottom:control.bottom},scroll:document.querySelector('.screen-scroll').scrollTop};});
    console.log(JSON.stringify({positions}));
    const overlap = await page.evaluate(() => { const tabs = document.querySelector('.home-tabs'), player = document.querySelector('.player'), button = document.querySelector('.flow-controls button, .flow-controls a'); const t = tabs.getBoundingClientRect(), p = player.getBoundingClientRect(); return { tabs: {top:t.top,bottom:t.bottom}, player: {top:p.top,bottom:p.bottom}, border:getComputedStyle(tabs).borderTopWidth, ring:getComputedStyle(tabs,'::after').content, buttonBackground:getComputedStyle(button).backgroundColor }; }); console.log(JSON.stringify({overlap})); const playingHero = await page.locator('.hero-section').evaluate(el => ({top:el.getBoundingClientRect().top,height:el.getBoundingClientRect().height})); assert.deepEqual(playingHero, initialHero, 'Flow size stays unchanged when the player appears'); assert.ok(overlap.player.top < overlap.tabs.bottom && overlap.player.bottom > overlap.tabs.top, 'Mini-player overlaps tabs'); assert.equal(overlap.border,'0px'); assert.equal(overlap.ring,'none'); assert.ok(overlap.buttonBackground.startsWith('rgba('));
    await page.screenshot({path:'output/player-load-perf/mobile-ambient-restored.png'});
    console.log(JSON.stringify({light}));
    console.log(JSON.stringify({mode,played:target,probeCount:routes.filter(r=>r.type==='fetch'&&r.range==='bytes=0-1').length,faults}));
  } finally {
    await context.close();
  }
}
(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--autoplay-policy=no-user-gesture-required']});
  try { for (const mode of ['recover']) await runScenario(browser,mode); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
