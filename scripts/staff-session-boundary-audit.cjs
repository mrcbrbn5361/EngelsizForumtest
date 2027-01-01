/** Local synthetic server-authorized identity vs client account state; no real permissions or writes. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3086',role=process.env.RUN_ROLE||'admin';assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);assert(['admin','moderator'].includes(role));
const config=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));assert.equal(new URL(config.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let writes=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const fontSize of ['md','xl']){
 const en=locale==='en',c=await b.newContext({viewport:{width:390,height:850},locale:en?'en-US':'tr-TR'});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(f=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark',fontSize:f,highContrast:f==='xl'}));},fontSize);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic session"}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'});}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);const row={role,locale,fontSize},authorized=role==='admin'?'a':'moderator',path=role==='admin'?'/admin/users':'/admin/content';
 const setMode=async mode=>{await p.evaluate(mode=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:mode})),mode);await p.waitForFunction(mode=>window.__efFixtureMode===mode,mode);};
 const staff=p.locator('.ef-staff-workspace'),gate=p.locator('section[aria-labelledby="staff-access-heading"]');
 try{await p.goto(base+path,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await p.waitForFunction(f=>document.documentElement.dataset.fontSize===f,fontSize);
 await setMode(authorized);await staff.waitFor();
 if(role==='admin'){const btn=staff.getByRole('button',{name:en?'Manage member':'Üyeyi yönet',exact:true});await btn.first().waitFor();await btn.first().click();const dialog=p.locator('.ef-admin-modal[open]');await dialog.waitFor();assert.equal(await dialog.getByRole('combobox',{name:en?'Role':'Rol',exact:true}).count(),0);}else await staff.getByText('Synthetic report for fixture',{exact:true}).waitFor();
 rows.push({...row,serverBound:true});
 for(const mode of ['b','member','loading','out']){
  await setMode(mode);await gate.waitFor();await staff.waitFor({state:'hidden'});assert.equal(await p.locator('.ef-admin-modal[open]').count(),0);
  assert.equal(await p.getByText(/Synthetic report for fixture|Synthetic member 1/).count(),0);
  if(mode==='b'||mode==='member')assert(await gate.getByRole('button',{name:en?'Recheck access':'Erişimi yeniden doğrula',exact:true}).isVisible());
  if(mode==='loading')assert.equal(await gate.getAttribute('aria-busy'),'true');
  if(mode==='out')assert.equal(new URL(await gate.getByRole('link',{name:en?'Sign in':'Giriş yap',exact:true}).getAttribute('href'),base).searchParams.get('redirectTo'),path);
  rows.push({...row,hiddenAfter:mode});
 }
 await setMode(authorized);await staff.waitFor();assert.equal(await gate.count(),0);if(role==='admin')await staff.getByRole('button',{name:en?'Manage member':'Üyeyi yönet',exact:true}).first().waitFor();else await staff.getByText('Synthetic report for fixture',{exact:true}).waitFor();rows.push({...row,restored:true});assert.deepEqual(errors,[]);
 }catch(e){issues.push({...row,error:e.message,errors});}finally{await c.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v35-session.json',JSON.stringify({rows,issues,writes},null,2));}
 }}finally{await b.close();}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
