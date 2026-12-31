/** Local preview only; login is intercepted with an invalid synthetic account.
 * No registration, recovery email or password mutation is ever sent. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3010';
if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local fixture required');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let passed=0;
 try{for(const locale of ['tr','en']){
  const c=await browser.newContext({viewport:{width:390,height:780}});
  await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
  await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
  let attemptedLogin=0,mutations=0;
  await c.route('**/auth/v1/**',r=>{
   const q=r.request(),url=new URL(q.url());
   if(q.method()==='POST'&&url.pathname.endsWith('/token')){attemptedLogin++;return r.fulfill({status:400,headers:{'content-type':'application/json','access-control-allow-origin':'*'},body:'{"code":"invalid_credentials","message":"Invalid login credentials"}'});}
   if(!['GET','HEAD','OPTIONS'].includes(q.method()))mutations++;
   return r.fulfill({status:403,headers:{'content-type':'application/json','access-control-allow-origin':'*'},body:'{"message":"Fixture only"}'});
  });
  await c.route('**/rest/v1/**',r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/login?returnTo=%2Fmessages',{waitUntil:'networkidle',timeout:90000});
  await p.locator('#login-email').waitFor();await p.locator('#login-email').fill('fixture@example.invalid');await p.locator('#login-password').fill('SyntheticPass123!');
  const show=p.getByRole('button',{name:locale==='en'?'Show password':'Şifreyi göster',exact:true});await show.click();assert.equal(await p.locator('#login-password').getAttribute('type'),'text');await p.getByRole('button',{name:locale==='en'?'Hide password':'Şifreyi gizle',exact:true}).click();assert.equal(await p.locator('#login-password').getAttribute('type'),'password');passed+=2;
  const submit=p.locator('main button[type=submit]');await submit.click();await p.locator('#login-error').waitFor();assert.equal(attemptedLogin,1);passed++;
  for(const w of [320,390,768,1366]){await p.setViewportSize({width:w,height:800});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));passed++;}
  await p.getByRole('link',{name:locale==='en'?'Sign up now':'Hemen Kayıt Olun',exact:true}).click();await p.locator('#reg-username').waitFor();assert(new URL(p.url()).searchParams.get('returnTo')==='/messages');passed++;
  await p.locator('#reg-username').fill('fixture_member');await p.locator('#reg-email').fill('fixture@example.invalid');await p.locator('#reg-password').fill('SyntheticPass123!');await p.locator('#terms').check();assert(await p.locator('main button[type=submit]').isDisabled());assert.equal(await p.locator('#registration-rules [data-met=true]').count(),2);passed+=2;
  for(const w of [320,390,768,1366]){await p.setViewportSize({width:w,height:800});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));passed++;}
  await p.goto(base+'/auth/forgot-password?error=fixture',{waitUntil:'networkidle'});await p.locator('#reset-email').fill('fixture@example.invalid');assert(await p.locator('main button[type=submit]').isDisabled());assert(await p.getByRole('alert').count()>0);passed+=2;
  await p.goto(base+'/auth/reset-password',{waitUntil:'networkidle'});assert.equal(await p.locator('main input[type=password]').count(),0);passed++;
  for(const w of [320,390,768,1366]){await p.setViewportSize({width:w,height:800});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));passed++;}
  assert.equal(mutations,0);assert.deepEqual(errors,[]);await c.close();
 }}finally{await browser.close();}
 console.log(JSON.stringify({passed}));
})().catch(e=>{console.error(e);process.exit(1)});
