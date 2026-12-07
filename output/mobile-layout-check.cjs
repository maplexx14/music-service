const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  const report = [];
  try {
    for (const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]) {
      const context = await browser.newContext({ viewport, isMobile:true, hasTouch:true, serviceWorkers:'block' });
      await context.addInitScript(() => localStorage.setItem('auth-storage', JSON.stringify({token:'fixture',user:{id:'10000000-0000-4000-8000-000000000001',username:'listener',preferences_completed:true}})));
      await context.route('**/api/**', async route => {
        const path = new URL(route.request().url()).pathname;
        let body = [];
        if (path.endsWith('/auth/me')) body = {id:'10000000-0000-4000-8000-000000000001',username:'listener',preferences_completed:true};
        if (path.endsWith('/auth/refresh')) body = {access_token:'fixture'};
        if (path.endsWith('/playlists/me/liked')) body = {id:'liked',name:'Liked',tracks:[],is_liked:true};
        if (/\/recommendations\/?$/.test(path)) body = {tracks:[]};
        if (path.includes('/status')) body = {configured:false};
        await route.fulfill({status:200,json:body});
      });
      const page = await context.newPage();
      const faults = []; page.on('pageerror', e => faults.push(e.message));
      for (const path of ['/', '/search', '/playlists', '/settings']) {
        await page.goto('http://127.0.0.1:3000'+path);
        await page.locator('.mobile-nav-global').waitFor();
        await page.waitForTimeout(500);
        const geometry = await page.evaluate(() => {
          const nav = document.querySelector('.mobile-nav-global');
          return {overflow:document.documentElement.scrollWidth > innerWidth,nav:nav.getBoundingClientRect().toJSON(),items:[...nav.children].map(el=>el.getBoundingClientRect().height),inputFont:document.querySelector('.search-input') ? getComputedStyle(document.querySelector('.search-input')).fontSize : null};
        });
        assert.equal(geometry.overflow,false,path);
        assert.ok(geometry.nav.x >= 0 && geometry.nav.right <= viewport.width && geometry.nav.bottom <= viewport.height,path);
        assert.ok(geometry.items.every(height => height >= 44),path);
        if (geometry.inputFont) assert.ok(parseFloat(geometry.inputFont)>=16);
        report.push({viewport,path,...geometry});
      }
      await page.goto('http://127.0.0.1:3000/');
      await page.locator('.mobile-nav-global').waitFor();
      const items = page.locator('.mobile-nav-global-item');
      const a=await items.nth(0).boundingBox(), b=await items.nth(1).boundingBox();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width/2,y:a.y+a.height/2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForURL('**/search',{waitUntil:'domcontentloaded'});
      assert.deepEqual(faults,[]);
      await context.close();
    }
    fs.writeFileSync('output/mobile-layout-check.json',JSON.stringify(report,null,2));
    console.log('PASS: 12 mobile screens, portrait/landscape, navigation drag, no runtime errors');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
