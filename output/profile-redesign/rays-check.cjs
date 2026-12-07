const {chromium}=require('playwright-core');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});try{
for(const width of [390,1280]){
const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
await context.addInitScript(()=>{
Object.defineProperty(navigator,'standalone',{value:true});
const original=window.matchMedia.bind(window);window.matchMedia=query=>query==='(display-mode: standalone)'?{matches:true,addEventListener(){},removeEventListener(){}}:original(query);
const user={id:90001,username:'listener',preferred_genres:[],preferred_artists:[],excluded_artists:[],preferences_completed:true};localStorage.setItem('auth-storage',JSON.stringify({token:'visual-check-fixture',user}));
localStorage.setItem('ui-settings',JSON.stringify({vinylDisc:true,liteMode:false,liteModeOverride:false,rememberPlayer:true}));
localStorage.setItem('bolt-player-v2',JSON.stringify({userId:90001,queue:[{id:99001,title:'Ambient preview',artist:'Visual test',cover_url:'http://127.0.0.1:3001/ambient-fixture.svg',duration:180,source:'local'}],currentIndex:0,savedAt:Date.now(),position:0}));
});
await context.route('**/api/**',route=>{const path=new URL(route.request().url()).pathname;let body=[];if(path.endsWith('/playlists/me/liked'))body={id:1,tracks:[]};if(path.includes('/flow')||path.endsWith('/recommendations'))body={tracks:[]};if(path.endsWith('/auth/me'))body={id:90001,username:'listener',preferences_completed:true};if(path.endsWith('/auth/refresh'))body={access_token:'visual-check-fixture'};return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});});
await context.route('**/*cover-proxy*',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#376fa5"/><circle cx="160" cy="130" r="170" fill="#e3b856"/><circle cx="370" cy="370" r="170" fill="#b82c65"/></svg>'}));
const page=await context.newPage(); page.on('pageerror',e=>console.log('PAGE',e.message));page.on('console',m=>{if(m.type()==='error')console.log('ERROR',m.text())});await page.goto('http://127.0.0.1:3001');await page.waitForTimeout(2500); console.log(await page.evaluate(()=>({deck:!!document.querySelector('.desktop-cd-player'),ambient:!!document.querySelector('.cd-deck-ambient'),persist:localStorage.getItem('bolt-player-v2'),text:document.body.innerText.slice(0,500)}))); await page.locator('.cd-deck-ambient-artwork').waitFor({state:'attached',timeout:5000}); await page.locator('.cd-deck-ambient').evaluate(el=>el.dataset.paused='false');await page.waitForTimeout(3000);
const orbit=page.locator('.cd-deck-ambient-orbit');const first=await orbit.evaluate(el=>getComputedStyle(el).transform);await page.waitForTimeout(200);const second=await orbit.evaluate(el=>getComputedStyle(el).transform);if(first===second)throw Error('Glow is not rotating');
console.log(await page.locator('.cd-deck-ambient-artwork').evaluate(el=>({rect:el.getBoundingClientRect().toJSON(),background:getComputedStyle(el).backgroundImage,mask:getComputedStyle(el).maskImage,opacity:getComputedStyle(el).opacity}))); await page.screenshot({path:`output/profile-redesign/rays-${width}.png`});await page.emulateMedia({reducedMotion:'reduce'});if(await orbit.evaluate(el=>getComputedStyle(el).animationName)!=='none')throw Error('Reduced motion ignored');console.log(`PASS ${width}: artwork glow, rotation, reduced motion`);await context.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});







