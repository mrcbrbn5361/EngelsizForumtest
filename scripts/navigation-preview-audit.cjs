/** Read-only visual/navigation smoke test. Never use fixture mode outside localhost. */
const { chromium } = require('playwright');
const fs=require('node:fs');
const base = process.env.BASE_URL || 'http://127.0.0.1:3010';
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error('Synthetic localhost only');
const executable=process.env.BROWSER_EXECUTABLE||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined);
const widths = [320,390,768,960,1024,1250,1366,1920];
const results=[];
const expect=(condition, description)=>{ if(!condition) throw Error(description); };
(async()=>{
 const browser=await chromium.launch({headless:true,...(executable ? {executablePath:executable,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 try{
 for(const locale of ['tr','en']){
  const context=await browser.newContext({locale:locale==='tr'?'tr-TR':'en-US',viewport:{width:960,height:850}});
  await context.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
  await context.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic anonymous session"}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});return r.continue()});
  await context.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
  const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/',{waitUntil:'domcontentloaded'});await p.locator('.ef-global-nav').waitFor();
  if(await p.evaluate(()=>window.__efFixtureReady===true)){await p.evaluate(()=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:'out'})));await p.waitForFunction(()=>window.__efFixtureMode==='out');}
  for(const width of widths){
   await p.setViewportSize({width,height:850});
   await p.waitForTimeout(100);
   const measurements=await p.evaluate(()=>({vw:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,bar:document.querySelector('.ef-quick-options').scrollWidth,barClient:document.querySelector('.ef-quick-options').clientWidth}));
   expect(measurements.scroll<=measurements.vw+2 && measurements.bar<=measurements.barClient+2,locale+' '+width+' nav overflow '+JSON.stringify(measurements));
   const drawerTrigger=p.locator('.ef-nav-brand button').first();
   await drawerTrigger.click();
   const drawer=p.locator('.ef-drawer-modal[open]');await drawer.waitFor();
   const d=await drawer.evaluate(el=>({w:el.getBoundingClientRect().width,scroll:el.scrollWidth,client:el.clientWidth}));
   expect(d.scroll<=d.client+2,locale+' '+width+' drawer overflow');
   await p.keyboard.press('Escape');await drawer.waitFor({state:'hidden'});
   expect(await drawerTrigger.evaluate(el=>document.activeElement===el),'drawer focus not restored');
   const a11yTrigger=p.locator('[aria-controls="accessibility-menu-panel"]');
   await a11yTrigger.click();
   const a11y=p.locator('#accessibility-menu-panel[open]');await a11y.waitFor();
   const dims=await a11y.evaluate(el=>({w:el.getBoundingClientRect().width,scroll:el.scrollWidth,client:el.clientWidth,bodyScroll:el.querySelector('.ef-a11y-body').scrollWidth,bodyClient:el.querySelector('.ef-a11y-body').clientWidth}));
   expect(dims.scroll<=dims.client+2&&dims.bodyScroll<=dims.bodyClient+2,locale+' '+width+' accessibility overflow '+JSON.stringify(dims));
   await p.keyboard.press('Shift+Tab');expect(await a11y.evaluate(el=>el.contains(document.activeElement)),'focus escaped dialog');
   await p.keyboard.press('Escape');await a11y.waitFor({state:'hidden'});
   expect(await a11yTrigger.evaluate(el=>document.activeElement===el),'accessibility focus not restored');
   results.push({locale,width,navigation:'pass',drawer:'pass',accessibility:'pass'});
  }
  // Use actual client navigation, not independent reloads.
  await p.setViewportSize({width:960,height:850});
  for(const route of ['/discussions','/hesaplama','/help','/']){
   const node=p.locator('.ef-nav-links a[href="'+route+'"]').first();
   await node.click();
   await p.waitForURL(base+route); await p.locator('#main-content').waitFor();
   expect(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),locale+' transition overflow '+route);
   results.push({locale,route,transition:'pass'});
  }
  expect(errors.length===0,'Page errors: '+errors.join('; '));
  await context.close();
 }
 } finally {await browser.close();}
 console.log(JSON.stringify({passed:results.length,results},null,2));
})().catch(e=>{console.error(e.message); console.error(JSON.stringify(results));process.exit(1);});
