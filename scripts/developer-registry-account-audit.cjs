/** Synthetic-only developer registry, stale states, account transitions and responsive workspace audit. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3062';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):/);
const l=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(l.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const app=(letter)=>({client_id:'fixture-'+letter+'-'+('abc123').repeat(14),client_name:'Synthetic '+letter+' application',description:'Fictional long description. '.repeat(6),redirect_uris:['https://example.invalid/'+('callback-').repeat(19),'https://example.invalid/second'],logo_url:null,created_at:'2026-12-31T12:00:00Z'});
const a=app('Alpha'),bApp=app('Beta'),rows=[],issues=[];let mutations=0;
const matrix=process.env.RUN_MATRIX==='1';
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const prefs of matrix?['dark','light','sepia'].flatMap(theme=>[{theme,highContrast:false,fontSize:'md'},{theme,highContrast:true,fontSize:'xl'}]):[{theme:'dark',highContrast:false,fontSize:'md'}]){
 const en=locale==='en',ctx=await browser.newContext({viewport:{width:390,height:850},permissions:['clipboard-read','clipboard-write'],locale:en?'en-US':'tr-TR'});
 await ctx.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await ctx.addInitScript(p=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));}catch{}},prefs);
 let mode=matrix?'ok':'error',owner='a',reads=0,releaseOld,oldRequest=false;
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:200,contentType:'application/json',body:'[]'});if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(r.request().method())){mutations++;return r.fulfill({status:403,body:'{}'});}return r.continue()});
 await ctx.route('**/api/developer/apps',async r=>{
  if(r.request().method()!=='GET'){mutations++;return r.fulfill({status:403,body:'{}'});}
  reads++;const currentOwner=owner,requestMode=mode,expectedActor=r.request().headers()['x-ef-expected-actor'];
  if(requestMode==='delayed'){oldRequest=true;await new Promise(resolve=>{releaseOld=resolve;});}
  const payload=requestMode==='error'?{error:'Fixture unavailable',details:'SYNTHETIC_INTERNAL_DETAIL',hint:'SYNTHETIC_SQL_HINT'}:requestMode==='access'?{error:'Fixture access'}:requestMode==='invalid'?{actorId:expectedActor,apps:[{client_id:'malformed',redirect_uris:null}]}:{actorId:expectedActor,apps:requestMode==='empty'?[]:[currentOwner==='a'?a:bApp]};
  try{await r.fulfill({status:requestMode==='error'?503:requestMode==='access'?403:200,contentType:'application/json',body:JSON.stringify(payload)});}catch(e){if(requestMode!=='delayed')throw e;}
 });
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
 const root=p.locator('.ef-developer-portal'),registry=p.locator('.ef-dev-app-registry'),btn=(tr,english)=>root.getByRole('button',{name:en?english:tr,exact:true});
 const record=(name,extra={})=>rows.push({locale,...prefs,name,...extra});
 const waitApps=async name=>{await root.getByRole('heading',{name,exact:true}).waitFor();};
 const account=async m=>{owner=m;await p.evaluate(m=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:m})),m);await p.waitForFunction(m=>window.__efFixtureMode===m,m);};
 try{
 await p.goto(base+'/developers',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await p.waitForFunction(p=>document.documentElement.dataset.fontSize===p.fontSize,prefs);
 if(!matrix){
  const alert=root.getByRole('alert');await alert.getByText(en?'Applications could not be loaded right now.':'Uygulamalar şu anda yüklenemedi.',{exact:true}).waitFor();assert.equal(await root.getByText(/SYNTHETIC_INTERNAL_DETAIL|SYNTHETIC_SQL_HINT/).count(),0);assert(await btn('Yeni Uygulama Kaydet','Register app').isDisabled());record('localized initial error without raw server details');
  mode='ok';await alert.getByRole('button',{name:en?'Try again':'Tekrar dene'}).click();await waitApps(a.client_name);record('retry loads current app');
  assert.equal(await registry.locator('dd').filter({hasText:a.client_id}).count(),1);assert(await registry.getByText(new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(a.created_at)),{exact:true}).count());await registry.getByRole('button',{name:en?'Copy client ID':"Client ID'yi kopyala"}).click();await registry.getByRole('status').waitFor();assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),a.client_id);record('full ID copy and localized date');
  mode='error';await registry.getByRole('button',{name:en?'Refresh':'Yenile',exact:true}).click();await alert.waitFor();assert(await root.getByRole('heading',{name:a.client_name,exact:true}).count());assert(await registry.getByRole('button',{name:en?'Edit':'Düzenle',exact:true}).isDisabled());record('stale list shown, actions locked');
  mode='invalid';await alert.getByRole('button',{name:en?'Try again':'Tekrar dene'}).click();await alert.getByText(en?'The application list was not returned in the expected format.':'Uygulama listesi beklenen biçimde alınamadı.',{exact:true}).waitFor();assert(await root.getByRole('heading',{name:a.client_name,exact:true}).count());record('invalid response distinct from empty');
  mode='access';await alert.getByRole('button',{name:en?'Try again':'Tekrar dene'}).click();await alert.getByText(en?'Access to this application list could not be verified.':'Bu uygulama listesine erişim doğrulanamadı.',{exact:true}).waitFor();assert.equal(await root.getByText(a.client_id,{exact:true}).count(),0);record('access refusal clears old app');
  mode='empty';await alert.getByRole('button',{name:en?'Try again':'Tekrar dene'}).click();await btn('İlk Uygulamanızı Oluşturun','Create your first application').waitFor();record('valid empty list');
  mode='ok';await account('b');await waitApps(bApp.client_name);await account('a');await waitApps(a.client_name);
  mode='delayed';await registry.getByRole('button',{name:en?'Refresh':'Yenile',exact:true}).click();for(let i=0;i<30&&!oldRequest;i++)await new Promise(r=>setTimeout(r,50));assert(oldRequest);mode='ok';await account('b');await waitApps(bApp.client_name);releaseOld?.();await p.waitForTimeout(400);assert.equal(await root.getByText(a.client_id,{exact:true}).count(),0);record('delayed previous account result not shown');
  await registry.getByRole('button',{name:en?'Edit':'Düzenle',exact:true}).click();const dialog=p.locator('dialog[open]');await dialog.waitFor();assert(await dialog.getByRole('button',{name:en?'Save changes':'Değişiklikleri kaydet',exact:true}).count()||await dialog.locator('button[type=submit]').isDisabled());assert(await dialog.locator('button[type=submit]').isDisabled());await account('a');await waitApps(a.client_name);await dialog.waitFor({state:'hidden'});record('account change closes preview edit dialog');
  await btn('Yeni Uygulama Kaydet','Register app').click();await dialog.waitFor();assert(await dialog.locator('button[type=submit]').isDisabled());await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});record('preview create inspect, cannot save');
 }else{
  await waitApps(a.client_name);
  await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  for(const tab of ['apps','docs','button','widget','rest','console','webmcp']){
   await root.locator('#dev-tab-'+tab).click();await root.locator('#dev-panel-'+tab).waitFor();
   for(const width of [320,390,768,960,1024,1250,1366,1920]){
    await p.setViewportSize({width,height:850});await p.waitForTimeout(40);
    const m=await root.evaluate(el=>{const main=document.querySelector('#main-content'),nav=el.querySelector('.ef-dev-tabs');return {overflow:Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,main.scrollWidth-main.clientWidth),nav:nav.scrollWidth-nav.clientWidth,tabs:[...nav.querySelectorAll('button')].filter(b=>b.scrollWidth>b.clientWidth+2).map(b=>b.textContent)}});
    if(m.overflow>2||m.nav>2||m.tabs.length)issues.push({locale,...prefs,tab,width,m});else record('workspace reflow',{tab,width});
   }
   await p.setViewportSize({width:390,height:850});const findings=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}));});if(findings.length)issues.push({locale,...prefs,tab,findings});else record('workspace axe',{tab});
  }
 }
 assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,...prefs,error:e.stack,errors});}finally{releaseOld?.();await ctx.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v30-registry.json',JSON.stringify({rows,issues,mutations},null,2));}
 }}finally{await browser.close();}
 console.log(JSON.stringify({checks:rows.length,issues,mutations}));if(issues.length||mutations)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
