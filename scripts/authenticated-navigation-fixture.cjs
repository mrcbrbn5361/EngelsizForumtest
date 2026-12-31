/** Browser-only synthetic admin navigation fixture; all Supabase browser calls are intercepted.
 * Never point this script at a shared deployment. No server-side authenticated action is attempted.
 */
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3010';
if(!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base))throw Error('Fixture requires localhost');
const project=process.env.FIXTURE_SUPABASE_PROJECT;
if(!project)throw Error('Set FIXTURE_SUPABASE_PROJECT to the local config project reference (not a secret).');
const id='00000000-0000-4000-8000-000000000042';
const user={id,aud:'authenticated',role:'authenticated',email:'fixture@example.invalid',created_at:'2026-01-01T00:00:00Z',app_metadata:{},user_metadata:{user_name:'fixture_admin_with_long_name'}};
const exp=Math.floor(Date.now()/1000)+3600;
const token='eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({sub:id,exp,aud:'authenticated',role:'authenticated'})).toString('base64url')+'.synthetic';
const session={access_token:token,refresh_token:'fixture-only',expires_at:exp,expires_in:3600,token_type:'bearer',user};
const value='base64-'+Buffer.from(JSON.stringify(session)).toString('base64url');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 const result=[];
 try{
  for(const locale of ['tr','en']){
   const c=await browser.newContext({locale:locale==='tr'?'tr-TR':'en-US',viewport:{width:960,height:850}});
   await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
   await c.route('**/*.supabase.co/**',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()!=='GET'&&req.method()!=='HEAD')return route.fulfill({status:403,contentType:'application/json',body:'{"message":"synthetic read only"}'});
    const payload=url.pathname.endsWith('/profiles')?{id,username:'fixture_admin_with_long_name',full_name:'Synthetic Fixture',role:'admin',account_status:'active',avatar_url:null}:url.pathname.endsWith('/user')?user:[];
    return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(payload)});
   });
   await c.addInitScript(({project,value})=>{document.cookie='sb-'+project+'-auth-token='+value+'; path=/; SameSite=Lax';localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));},{project,value});
   const p=await c.newPage();await p.goto(base+'/',{waitUntil:'domcontentloaded'});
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
