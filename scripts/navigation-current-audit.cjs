/** Verify rendered current-page/location states and grouped drawer links, without live data. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3065';assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const cases=[
 ['/','/','page','/','page','/'],
 ['/hakkimizda','/about','page','/about','page','/about'],
 ['/yardim','/help','page','/help','page','/help'],
 ['/yardim/erisilebilirlik','/help','location','/accessibility','page','/accessibility'],
 ['/accessibility-settings','/help','location','/accessibility-settings','page','/accessibility-settings'],
 ['/security','/help','location','/security','page','/security'],
 ['/privacy','/help','location','/privacy','page','/privacy'],
 ['/terms','/help','location','/terms','page','/terms'],
 ['/hesaplama','/hesaplama','page','/hesaplama','page','/hesaplama'],
 ['/hesaplama/evde-bakim','/hesaplama','location','/hesaplama/evde-bakim','page','/hesaplama/evde-bakim'],
 ['/hesaplama/kidem-ihbar','/hesaplama','location','/hesaplama/kidem-ihbar','page','/hesaplama/kidem-ihbar'],
 ['/discussions/new','/discussions','location','/discussions/new','page','/discussions/new'],
 ['/communities','/','location','/communities','page','/communities'],
 ['/search?q=fixture','/','location','/','location',null],
 ['/discussions','/discussions','page','/discussions','page','/discussions']
];
const rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const fontSize of ['md','xl']){
 const c=await b.newContext({viewport:{width:390,height:850}});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(f=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark',highContrast:f==='xl',fontSize:f}));},fontSize);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic session"}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{"total_visitors":37,"active_visitors":3,"available":true}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,contentType:'application/json',body:'{"error":"fixture_read_only"}'});return r.continue();});
 for(const [path,primary,primaryState,drawer,drawerState,footer] of cases){
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 try{
 await p.goto(base+path,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await p.waitForFunction(f=>document.documentElement.dataset.fontSize===f,fontSize);
 for(const width of [390,1366]){
 await p.setViewportSize({width,height:850});const main=p.locator('.ef-nav-links');const active=main.locator('a[aria-current]');assert.equal(await active.count(),1);assert.equal(await active.getAttribute('href'),primary);assert.equal(await active.getAttribute('aria-current'),primaryState);assert(await active.isVisible());
 const footerActive=p.locator('#site-footer nav a[aria-current]');assert.equal(await footerActive.count(),footer?1:0);if(footer){assert.equal(await footerActive.getAttribute('href'),footer);assert.equal(await footerActive.getAttribute('aria-current'),'page');}
 await p.locator('.ef-nav-brand button').first().click();const dialog=p.locator('.ef-drawer-modal[open]');await dialog.waitFor();
 const drawerActive=dialog.locator('a[aria-current]');assert.equal(await drawerActive.count(),1);assert.equal(await drawerActive.getAttribute('href'),drawer);assert.equal(await drawerActive.getAttribute('aria-current'),drawerState);
 const groups=await dialog.evaluate(el=>{const parent=href=>el.querySelector('a[href="'+href+'"]').parentElement;return {calculator:parent('/hesaplama')===parent('/hesaplama/evde-bakim')&&parent('/hesaplama')===parent('/hesaplama/kidem-ihbar'),support:parent('/help')===parent('/accessibility')&&parent('/help')===parent('/security')};});assert(groups.calculator&&groups.support);
 await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await p.locator('.ef-nav-brand button').first().evaluate(e=>document.activeElement===e));rows.push({locale,fontSize,path,width,primaryState,drawerState});
 }
 assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,fontSize,path,error:e.message,errors});}finally{await p.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v31b-current.json',JSON.stringify({rows,issues},null,2));}
 }
 await c.close();
}}finally{await b.close();}
console.log(JSON.stringify({checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
