
const assert = require('node:assert/strict');
const http = require('node:http');
const { webkit, devices } = require('playwright-core');
let root;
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
  artist: 'Fixture artist', duration: 12, stream_url: '/api/ytdlp/stream/' + id
}));
async function runScenario(browser, mode) {
  const context = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const routes = [];
  const faults = [];
  let fixture;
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

    fixture = http.createServer((req,res) => {
      const url=new URL(req.url,'http://fixture');
      if (!url.pathname.startsWith('/api/')) {
        const upstream = http.request('http://127.0.0.1:3000' + req.url, {method:req.method,headers:req.headers}, response=>{
          res.writeHead(response.statusCode,response.headers); response.pipe(res);
        });
        upstream.on('error',()=>{if(!res.headersSent) res.writeHead(502);res.end();});
        req.pipe(upstream);
        return;
      }
      if (url.pathname.includes('/api/ytdlp/stream/')) {
        const id=url.pathname.split('/').at(-1), retry=url.searchParams.has('_media_retry');
        const invalid=id==='flow001' && (!retry||mode==='skip');
        const contents=invalid?badAudio:wav;
        const range=req.headers.range, dest=req.headers['sec-fetch-dest'];
        const type=dest==='empty'?'fetch':'media';
        routes.push({id,retry,fmt:url.searchParams.get('fmt'),type,range});
        let start=0, end=contents.length-1;
        const match=range?.match(/^bytes=(\d+)-(\d*)$/);
        const headers={'accept-ranges':'bytes','cache-control':'no-store','content-type':invalid?'audio/aac':'audio/wav'};
        if(match) {
          start=Number(match[1]);end=Math.min(end,match[2]?Number(match[2]):end);
          headers['content-range']='bytes '+start+'-'+end+'/'+contents.length;
        }
        const body=contents.subarray(start,end+1);
        headers['content-length']=body.length;
        res.writeHead(match?206:200,headers);
        res.end(req.method==='HEAD'?undefined:body);
        return;
      }
      let body=[];
      if (url.pathname.endsWith('/auth/me')) body=profile;
      else if (url.pathname.endsWith('/auth/refresh')) body={access_token:'browser-fixture'};
      else if (url.pathname.endsWith('/recommendations/flow')) body=tracks;
      
      else if (url.pathname.endsWith('/playlists/me/liked')) body={id:'fixture-liked',name:'Liked',tracks:[],is_liked:true};
      else if (url.pathname.endsWith('/recommendations') || url.pathname.endsWith('/recommendations/')) body={tracks:[]};
      else if (url.pathname.includes('prefetch')) body={ready:false};
      res.writeHead(200,{'content-type':'application/json'});
      res.end(JSON.stringify(body));
    });
    await new Promise(resolve=>fixture.listen(0,'127.0.0.1',resolve));
    root='http://127.0.0.1:'+fixture.address().port;

    const page=await context.newPage();
    page.on('pageerror', error => faults.push(error.message));
    await page.goto(root + '/', {waitUntil:'domcontentloaded'});
    await page.locator('.mobile-nav-global').waitFor({timeout:12000});
    const start = page.locator('.wave-title--initial');
    await start.focus({timeout:12000});
    await page.keyboard.press('Enter');
    const target = mode==='skip'?'flow002':'flow001';
    try {
      await page.waitForFunction(target => window.testAudios?.some(audio =>
        audio.src.includes('/'+target) && !audio.paused && audio.currentTime > 0.65
      ), target, {timeout:mode==='baseline'?5500:12000});
    } catch (error) {
      console.log(JSON.stringify({mode,routes,faults,media:await page.evaluate(() =>
        window.testAudios.map(a => ({src:a.src, code:a.error?.code, ready:a.readyState, t:a.currentTime}))) }));
      if (mode==='baseline' && routes.some(r=>r.id==='flow001' && r.range==='bytes=0-1')) return;
      throw error;
    }
    if (mode === 'baseline') throw Error('Old build unexpectedly recovered');
    assert.ok(routes.some(r => r.id==='flow001' && r.type==='fetch' && r.range==='bytes=0-1'));
    assert.ok(routes.some(r => r.id==='flow001' && r.retry && r.fmt===null));
    assert.equal(new Set(routes.filter(r => r.id==='flow001' && r.retry && r.type!=='fetch').map(r=>JSON.stringify(r))).size >= 1,true);
    if (mode==='recover') {
      const docId=await page.evaluate(() => window.testDocument);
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
      assert.ok(style.shadow==='none' || style.shadow.includes('inset'));
      assert.equal(style.powerSave,false);
      assert.equal(style.savedPower,null);
    }
    await page.waitForFunction(() => { const image=document.querySelector('.desktop-cd-player.is-mobile .cd-deck-ambient-artwork'); return image?.naturalWidth > 0; }, null, {timeout:12000});
    const light=await page.locator('.desktop-cd-player.is-mobile .cd-deck-ambient').evaluate(el=>({size:el.getBoundingClientRect().width,orbit:getComputedStyle(el.querySelector('.cd-deck-ambient-orbit')).animationName,opacity:getComputedStyle(el.querySelector('img')).opacity}));
    assert.ok(light.size > 300); assert.equal(light.orbit,'cd-ambient-orbit');
    const positions=await page.evaluate(()=>{const nav=document.querySelector('.mobile-nav-global').getBoundingClientRect(),control=document.querySelector('.flow-controls').getBoundingClientRect();return {nav:{top:nav.top,bottom:nav.bottom},control:{top:control.top,bottom:control.bottom},scroll:document.querySelector('.screen-scroll').scrollTop};});
    console.log(JSON.stringify({positions}));
    assert.ok(positions.control.top >= positions.nav.top && positions.control.bottom <= positions.nav.bottom, 'Flow control must fit behind the navigation');
    await page.screenshot({path:'output/player-load-perf/mobile-ambient-restored.png'});
    console.log(JSON.stringify({light}));
    console.log(JSON.stringify({mode,played:target,probeCount:routes.filter(r=>r.type==='fetch'&&r.range==='bytes=0-1').length,faults}));
  } finally {
    await context.close();
    fixture?.closeAllConnections();
    await new Promise(resolve=>fixture ? fixture.close(resolve) : resolve());
  }
}
(async()=>{
  const browser=await webkit.launch({executablePath: process.env.LOCALAPPDATA + '/ms-playwright/webkit-2370/Playwright.exe'});
  try { for (const mode of (process.env.BOLT_FLOW_BROWSER_MODES || 'recover,skip').split(',')) await runScenario(browser,mode); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
