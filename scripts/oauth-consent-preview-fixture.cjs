/** Actual consent UI with isolated synthetic registry/account, never a live OAuth flow. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3063';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const appName='Fictional OAuth application '+ 'long descriptive name '.repeat(6);
const redirect='https://example.invalid/'+ 'long-callback-segment/'.repeat(12)+'?mode=fixture';
const valid={client_id:'fixture-oauth-client',redirect_uri:redirect,response_type:'code',scope:'read',state:'fixture-state'};
const url=params=>base+'/oauth/authorize?'+new URLSearchParams(params).toString();
const rows=[],issues=[];let attemptedExternal=0,oauthWrites=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en']))for(const theme of (process.env.AUDIT_THEME?[process.env.AUDIT_THEME]:['dark','light','sepia']))for(const high of process.env.AUDIT_HIGH!==undefined?[process.env.AUDIT_HIGH==='1']:[false,true]){
 const en=locale==='en',c=await b.newContext({viewport:{width:390,height:850}});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base},{name:'ef-oauth-fixture',value:'member',url:base}]);
 await c.addInitScript(prefs=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(prefs));},{theme,highContrast:high,fontSize:high?'xl':'md'});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{}'});if(u.origin!==base){if(u.hostname==='example.invalid')attemptedExternal++;return r.abort();}if(u.pathname.startsWith('/api/oauth')&&!['GET','HEAD'].includes(r.request().method())){oauthWrites++;return r.fulfill({status:403,body:'{}'});}return r.continue();});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push({url:new URL(p.url()).pathname+new URL(p.url()).search,message:e.message}));p.setDefaultTimeout(15000);
 const card=p.locator('.ef-oauth-card'),record=(name,extra={})=>rows.push({locale,theme,high,name,...extra});
 try{
 await p.goto(url(valid),{waitUntil:'domcontentloaded'});await card.getByRole('heading',{name:en?'Grant application access':'Uygulamaya erişim izni',exact:true}).waitFor();
 assert(await card.getByText(appName.trim(),{exact:true}).count());assert(await card.getByText(redirect,{exact:true}).count());assert(await card.getByText('fictional-oauth-account@example.invalid',{exact:true}).count());assert.equal(await card.locator('form').count(),0);assert(await card.getByText(en?'This design preview does not issue authorization codes.':'Bu tasarım önizlemesinde yetki kodu oluşturulmaz.',{exact:false}).count());record('valid consent data / no preview authorization form');
 await p.waitForFunction(v=>document.documentElement.dataset.fontSize===v,high?'xl':'md');
 const geometry=async kind=>{for(const [width,height] of [[320,640],[390,850],[667,375],[768,850],[960,850],[1024,850],[1250,850],[1366,900],[1920,1080]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(35);
  const m=await card.evaluate(el=>{const root=document.getElementById('main-content'),r=el.getBoundingClientRect(),d=document.documentElement,footer=document.querySelector('#site-footer');const words=[];for(const e of el.querySelectorAll('h1,h2,dt,.ef-resource-action,.ef-resource-notice>.ef-text-link')){const walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);const rect=e.getBoundingClientRect();for(let n=walk.nextNode();n;n=walk.nextNode())for(const w of n.textContent.matchAll(/\S+/g)){const range=document.createRange();range.setStart(n,w.index);range.setEnd(n,w.index+w[0].length);const boxes=[...range.getClientRects()].filter(b=>b.width>0&&b.height>0);if(boxes.some(b=>b.left<rect.left-2||b.right>rect.right+2)||new Set(boxes.map(b=>Math.round(b.top))).size>1)words.push({label:e.textContent.trim(),word:w[0]})}}return {words,overflow:Math.max(d.scrollWidth-d.clientWidth,root.scrollWidth-root.clientWidth),cardScroll:el.scrollWidth-el.clientWidth,left:r.left,right:r.right,footerGap:footer?Math.max(0,d.scrollHeight-(footer.getBoundingClientRect().bottom+scrollY)):0,small:[...el.querySelectorAll('.ef-resource-action,.ef-resource-notice>.ef-text-link')].filter(e=>e.getBoundingClientRect().height<43.5).map(e=>e.textContent.trim())};});
  if(m.overflow>2||m.cardScroll>2||m.left<0||m.right>width+1||m.footerGap>3||m.small.length||m.words.length)issues.push({locale,theme,high,width,height,kind,m});else record('consent/error responsive',{kind,width,height});if(process.env.AUDIT_SCREENSHOTS&&high&&width===320&&['valid','Unsupported response type','Authorization could not be completed'].includes(kind)){await card.scrollIntoViewIfNeeded();await card.screenshot({path:process.env.AUDIT_SCREENSHOTS+'-'+locale+'-'+kind.replace(/[^a-zA-Z0-9]+/g,'-')+'.png'})}
 }};await geometry('valid');
 await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const ax=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}));});if(ax.length)issues.push({locale,theme,high,axe:ax});else record('valid consent axe');
 for(const [params,tr,english] of [
  [{},'Eksik OAuth parametreleri','Missing OAuth parameters'],
  [{...valid,response_type:'token'},'Desteklenmeyen yanıt türü','Unsupported response type'],
  [{...valid,scope:'write'},'Desteklenmeyen izin','Unsupported permission'],
  [{...valid,client_id:'unknown-preview-client'},'Kayıtlı uygulama bulunamadı','Registered app not found'],
  [{...valid,redirect_uri:'https://unregistered.invalid/callback'},'Geçersiz yönlendirme adresi','Invalid redirect address'],
  [{oob:'1'},'Kod kullanılamıyor','Code unavailable'],
  [{error:'authorization_failed'},'Yetkilendirme tamamlanamadı','Authorization could not be completed']
 ]){
  await p.goto(url(params),{waitUntil:'domcontentloaded'});await card.getByRole('heading',{name:en?english:tr,exact:true}).waitFor();assert.equal(await card.locator('form').count(),0);assert.equal(new URL(p.url()).origin,base);assert.equal(await card.getByRole('link',{name:en?'Back to developer portal':'Geliştirici portalına dön'}).count(),1);record('error state',{kind:english});await geometry(english);
 }
 await c.addCookies([{name:'ef-oauth-fixture',value:'out',url:base}]);await p.goto(url(valid),{waitUntil:'domcontentloaded'});await p.waitForURL(u=>u.pathname==='/login');const returnTo=new URL(p.url()).searchParams.get('returnTo');const target=new URL(returnTo,base);assert.equal(target.pathname,'/oauth/authorize');for(const [k,v] of Object.entries(valid))assert.equal(target.searchParams.get(k),v);record('anonymous sign-in return destination');
 assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,theme,high,error:e.stack,errors});}finally{await c.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-oauth-preview.json',JSON.stringify({rows,issues,attemptedExternal,oauthWrites},null,2));}
 }}finally{await b.close();}
 console.log(JSON.stringify({checks:rows.length,issues,attemptedExternal,oauthWrites}));if(issues.length||attemptedExternal||oauthWrites)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
