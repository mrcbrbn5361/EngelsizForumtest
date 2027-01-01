/** Browser-only synthetic admin navigation fixture; all Supabase browser calls are intercepted.
 * Never point this script at a shared deployment. No server-side authenticated action is attempted.
 */
const {chromium}=require('playwright'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3010';
if(!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base))throw Error('Fixture requires localhost');
const executable=process.env.BROWSER_EXECUTABLE||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined);
const config=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
if(!config||new URL(config.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname!=='synthetic.supabase.invalid')throw Error('Synthetic environment required');
(async()=>{
 const browser=await chromium.launch({headless:true,...(executable?{executablePath:executable,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 const result=[];
 try{
  for(const locale of ['tr','en']){
   const c=await browser.newContext({locale:locale==='tr'?'tr-TR':'en-US',viewport:{width:960,height:850}});
   await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
   await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic session"}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});return r.continue()});
   await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
   const p=await c.newPage();await p.goto(base+'/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.__efFixtureReady===true);await p.evaluate(()=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:'a'})));await p.waitForFunction(()=>window.__efFixtureMode==='a');
   await p.locator('.ef-nav-links a[href="/admin"]').waitFor({timeout:15000});
   for(const width of [320,390,768,960,1024,1250,1366,1920]){
    await p.setViewportSize({width,height:850}); await p.waitForTimeout(100);
    const measurement=await p.evaluate(()=>{
      const a=document.querySelector('.ef-nav-brand>a'),b=document.querySelector('.ef-nav-brand'),actions=document.querySelector('.ef-nav-actions'),q=document.querySelector('.ef-quick-options');
      return {viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,brandRight:a.getBoundingClientRect().right,actionsLeft:actions.getBoundingClientRect().left,brandOverflow:b.scrollWidth>b.clientWidth+2,quickOverflow:q.scrollWidth>q.clientWidth+2};
    });
    if(measurement.scroll>measurement.viewport+2||measurement.brandRight>measurement.actionsLeft+2||measurement.brandOverflow||measurement.quickOverflow)throw Error(locale+' '+width+' '+JSON.stringify(measurement));
    await p.locator('.ef-nav-brand button').first().click();
    await p.locator('.ef-drawer-modal[open]').waitFor();
    const valid=await p.locator('.ef-drawer-modal[open]').evaluate(el=>el.scrollWidth<=el.clientWidth+2&&el.querySelector('a[href="/admin"]')!==null&&el.querySelector('a[href="/auth/signout"]')===null);
    if(!valid)throw Error('Admin drawer invalid '+locale+' '+width);
    await p.keyboard.press('Escape');
    result.push({locale,width,passed:true});
   }
   await c.close();
  }
 }finally{await browser.close();}
 console.log(JSON.stringify({passed:result.length,result}));
})().catch(e=>{console.error(e.message);process.exit(1)});
