/** Synthetic local staff read failures. Verify stale UI locks and recovery without submitting a mutation. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3090';assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const config=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));assert.equal(new URL(config.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const topic={id:'00000000-0000-4000-8000-000000000123',title:'Synthetic moderation topic',is_pinned:false,is_locked:false,views_count:1,comments_count:2,created_at:'2026-12-31',author:{username:'fixture-author'},category:{name:'Fictional category',slug:'fictional-category'}};
const rows=[],issues=[];let writes=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const fontSize of ['md','xl']){
 const en=locale==='en',c=await b.newContext({viewport:{width:390,height:850},locale:en?'en-US':'tr-TR'});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(f=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark',fontSize:f,highContrast:f==='xl'}));},fontSize);
 let topicFailure=false;
 await c.route('**/*',async r=>{const req=r.request(),u=new URL(req.url()),method=req.method();
  if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD','OPTIONS'].includes(method)){writes++;return r.fulfill({status:403,body:'{}'});}if(u.pathname.endsWith('/topics')){if(topicFailure){await new Promise(r=>setTimeout(r,550));return r.fulfill({status:503,contentType:'application/json',body:'{"message":"Synthetic read failure"}'});}return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([topic])});}return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic session"}'});}
  if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method)){writes++;return r.fulfill({status:403,body:'{}'});}return r.continue();
 });
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 const variants=[
  {path:'/admin/users',kind:'members',scope:'.ef-staff-workspace',sample:'@synthetic_member_1',action:en?'Define badge':'Rozet tanımla',actionLeaves:false},
  {path:'/admin/categories',kind:'categories',scope:'.ef-staff-workspace',sample:'Synthetic root category',action:en?'New category':'Yeni kategori',actionLeaves:false},
  {path:'/admin/content',kind:'reports',scope:'section[aria-labelledby="reports-title"]',sample:'Synthetic report for fixture',action:en?'Resolve':'Çöz',actionLeaves:true},
  {path:'/admin/content',kind:'topics',scope:'section[aria-labelledby="moderation-heading"]',sample:'Synthetic moderation topic',action:(en?'Change pinned status':'Sabitleme durumunu değiştir')+' Synthetic moderation topic',actionLeaves:true}
 ];
 try{for(const v of variants){
  const row={locale,fontSize,kind:v.kind};
  await c.addCookies([{name:'ef_fixture_fail',value:'',url:base}]);topicFailure=false;
  await p.goto(base+v.path,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await p.waitForFunction(f=>document.documentElement.dataset.fontSize===f,fontSize);
  const region=p.locator(v.scope),sample=region.getByText(v.sample,{exact:true}).first();
  const action=()=>region.getByRole('button',{name:v.action,exact:true}).first();
  await sample.waitFor();await action().waitFor();assert(await action().isEnabled());rows.push({...row,initialReady:true});
  if(v.kind==='topics')topicFailure=true;else await c.addCookies([{name:'ef_fixture_fail',value:v.kind,url:base}]);
  await region.getByRole('button',{name:en?'Refresh':'Yenile',exact:true}).first().click();await p.waitForFunction(({scope,name})=>[...document.querySelectorAll(scope+' button')].some(b=>((b.getAttribute('aria-label')||b.textContent||'').trim()===name)&&b.disabled),{scope:v.scope,name:v.action});
  rows.push({...row,refreshLocked:true});
  await region.getByRole('alert').filter({hasText:en?/could not be verified/i:/doğrulanamadı/i}).waitFor();assert.equal(await sample.count(),0);
  if(v.actionLeaves)assert.equal(await action().count(),0);else assert(await action().isDisabled());
  assert.equal(await p.locator('.ef-admin-modal[open]').count(),0);rows.push({...row,failedSafe:true});
  topicFailure=false;await c.addCookies([{name:'ef_fixture_fail',value:'',url:base}]);await region.getByRole('button',{name:en?/Retry|Try again/:/Tekrar dene/}).first().click();await sample.waitFor();assert(await action().isEnabled());rows.push({...row,recovered:true});
 }
 assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,fontSize,error:e.message,errors});}finally{await c.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v39-freshness.json',JSON.stringify({rows,issues,writes},null,2));}
 }}finally{await b.close();}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
