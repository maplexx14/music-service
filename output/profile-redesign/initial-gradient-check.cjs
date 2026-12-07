const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try {
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const user={id:90001,username:'listener',preferred_genres:[],preferred_artists:[],excluded_artists:[],preferences_completed:true};
 await context.addInitScript(user=>localStorage.setItem('auth-storage',JSON.stringify({token:'visual-check-fixture',user})),user);
 await context.route('**/api/**',async route=>{const url=new URL(route.request().url()).pathname;let body=[];if(url.endsWith('/auth/me'))body=user;else if(url.endsWith('/auth/refresh'))body={access_token:'visual-check-fixture'};else if(url.includes('/flow')||url.endsWith('/recommendations'))body={tracks:[]};await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});});
 const page=await context.newPage();await page.goto('http://localhost:3000');await page.locator('.mobile-nav-global').waitFor();
 const gradient=page.locator('.hero-grainient .grainient-container canvas'); await gradient.waitFor(); await page.waitForTimeout(600); const first=await gradient.screenshot(); await page.waitForTimeout(600); const second=await gradient.screenshot(); if(first.equals(second))throw Error('Gradient is static'); console.log('PASS: initial gradient canvas animates'); const launch=page.locator('.wave-title--initial');await launch.waitFor();console.log('Launch:',await launch.evaluate(el=>({background:getComputedStyle(el).backgroundImage,shadow:getComputedStyle(el).boxShadow})));
 for(const index of [1,0,1,0,1,0]){const tab=page.locator('.mobile-nav-global-item').nth(index);await tab.tap();await page.waitForTimeout(350);if(!await tab.evaluate(el=>el.classList.contains('active')))throw Error('Tab did not activate');const opacity=await tab.evaluate(el=>getComputedStyle(el).opacity);if(opacity!=='1')throw Error('Selected tab dimmed: '+opacity);}
 const active=page.locator('.mobile-nav-global-item.active');await active.tap();await page.waitForTimeout(200);if(await active.evaluate(el=>getComputedStyle(el).opacity)!=='1')throw Error('Repeated tap dimmed tab');
 await page.screenshot({path:'output/profile-redesign/flow-nav-finished.png'});console.log('PASS: six tab switches and repeated selected-tab tap; opacity=1');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});


