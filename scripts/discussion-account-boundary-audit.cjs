/** Local synthetic role and draft boundary in forum pages; never publishes or writes. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3116',baseline=process.env.BASELINE==='1',output=process.env.AUDIT_OUTPUT||'/tmp/ef-discussion-account-boundary.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let writes=0;const draft='Fictional draft from first synthetic account',reply='Fictional reply before account switch';
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const theme of (baseline?['dark']:['dark','light','sepia']))for(const fontSize of ['md','xl']){
 const en=locale==='en',c=await browser.newContext({viewport:{width:390,height:850},locale:en?'en-US':'tr-TR'}),prefs={theme,fontSize,highContrast:fontSize==='xl'};
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p))}catch{}},prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}const data=u.pathname.endsWith('/categories')?[{id:'20000000-0000-4000-8000-000000000001',name:'Fixture category',slug:'fixture-category'}]:[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)})}if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 const set=async mode=>{await p.evaluate(m=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:m})),mode);await p.waitForFunction(m=>window.__efFixtureMode===m,mode);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.waitForTimeout(150)};
 const go=async route=>{await p.goto(base+route,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await p.waitForFunction(p=>document.documentElement.dataset.fontSize===p.fontSize&&document.documentElement.dataset.theme===p.theme,prefs);await set('a')};
 const record=(name,extra={})=>rows.push({locale,theme,fontSize,name,...extra});
 const task=async(label,fn)=>{try{await fn()}catch(e){issues.push({locale,theme,fontSize,label,error:String(e).slice(0,800),errors:[...errors]})}finally{fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}};
 try{
 await task('new discussion',async()=>{
   await go('/discussions/new');const form=p.locator('.ef-topic-compose'),staff=form.locator('.ef-topic-staff'),title=form.locator('#title'),content=form.locator('#topic-content');await staff.waitFor();await title.fill(draft);await content.fill(draft+' body');await staff.locator('input').first().check();assert(await form.locator('button[type=submit]').isDisabled());
   await set('loading');await form.waitFor({state:'hidden'});await set('a');await staff.waitFor();assert.equal(await title.inputValue(),draft);assert.equal(await content.inputValue(),draft+' body');assert(await staff.locator('input').first().isChecked());record('same-account loading preserves draft');
   await set('transition');await form.waitFor();
   if(baseline){record('new topic mismatch evidence',{oldTitle:await title.inputValue()===draft,oldBody:await content.inputValue()===draft+' body',oldStaffOptions:await staff.count()});return}
   assert.equal(await title.inputValue(),'');assert.equal(await content.inputValue(),'');assert.equal(await staff.count(),0);assert(await form.locator('button[type=submit]').isDisabled());record('new account starts without old draft or staff flags');
   await set('b');await title.fill('Second synthetic draft');await set('out');await form.waitFor({state:'hidden'});await set('b');await title.waitFor();assert.equal(await title.inputValue(),'');record('sign-out does not retain prior draft');
   await set('a');await staff.waitFor();await staff.locator('input').first().check();await set('member');assert.equal(await staff.count(),0);await set('a');await staff.waitFor();assert.equal(await staff.locator('input').first().isChecked(),false);record('staff option resets on role removal');
 });
 await task('discussion detail',async()=>{
  await go('/discussions/fixture-topic');const section=p.locator('.ef-discussion-detail'),solution=section.getByRole('button',{name:en?'Mark as Solution':'Çözüm Olarak İşaretle',exact:true}),input=section.locator('#discussion-reply-text');await solution.waitFor();assert(await solution.isDisabled());await input.fill(reply);
  await set('loading');if(baseline)record('discussion loading evidence',{oldStaff:await solution.count(),inputDisabled:await input.isDisabled()});else{assert.equal(await solution.count(),0);assert(await input.isDisabled());record('pending session disables reply and hides staff action')};
  await set('a');await solution.waitFor();assert.equal(await input.inputValue(),reply);record('same session retains discussion reply');
  await set('transition');
  if(baseline){record('discussion mismatched role evidence',{oldStaff:await solution.count(),oldReply:await input.inputValue()===reply});return}
  assert.equal(await solution.count(),0);assert.equal(await input.inputValue(),'');assert(await section.locator('#discussion-reply button[type=submit]').isDisabled());record('new identity has no prior reply or staff action');
  await set('moderator');await solution.waitFor();assert(await solution.isDisabled());record('verified moderator option restored');
 });
 await task('public profile',async()=>{
  await go('/profile/fixture-author');const main=p.locator('#main-content'),notice=main.getByRole('heading',{name:en?'Moderation':'Moderasyon',exact:true});await notice.waitFor();
  await set('transition');if(baseline){record('public profile mismatched role evidence',{oldModeration:await notice.count()});return}assert.equal(await notice.count(),0);record('unverified staff notice hidden');
  await set('loading');assert.equal(await notice.count(),0);record('loading role hidden');await set('moderator');await notice.waitFor();assert.equal(await main.getByRole('link',{name:en?'Open staff workspace':'Yönetimi aç',exact:true}).getAttribute('href'),'/admin/content');record('moderator has proper workspace link');
 });
 if(errors.length)issues.push({locale,theme,fontSize,errors});
 }finally{await c.close()}
}}finally{await browser.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
