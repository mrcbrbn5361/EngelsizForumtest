/** Local in-memory presence fixture: verify visible names, hidden counts, reflow and stale event suppression. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3088';assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const config=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));assert.equal(new URL(config.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const prefs of ['dark','light','sepia'].flatMap(theme=>[{theme,fontSize:'md',highContrast:false},{theme,fontSize:'xl',highContrast:true}])){
 const en=locale==='en',c=await b.newContext({viewport:{width:390,height:850},locale:en?'en-US':'tr-TR'});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));},prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic session"}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);const row={locale,...prefs};
 try{await p.goto(base+'/fixture-topic-readers',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__readerFixture?.channels.length===1);await p.waitForFunction(p=>document.documentElement.dataset.fontSize===p.fontSize&&document.documentElement.dataset.theme===p.theme,prefs);
 const region=p.locator('.ef-topic-readers'),old='FictionalPreviousReader',name='SyntheticVeryLongMemberName'.repeat(3);
 const sample={visible:[{kind:'member',userId:'fixture-member',username:name}],hidden:[{kind:'member',hidden:true}],guest:[{kind:'guest'}]};
 await p.evaluate(sample=>{window.__readerFixture.subscribe(0);window.__readerFixture.sync(0,sample)},sample);await region.waitFor();
 assert.match(await region.locator('h2').innerText(),en?/Reading this discussion now \(3\)/:/Bu konuyu şu an okuyanlar \(3\)/);
 assert.equal(await region.getByRole('link',{name,exact:true}).getAttribute('href'),'/profile/fixture-member');
 assert.match(await region.innerText(),en?/1 hidden member/ : /1 gizli üye/);assert.match(await region.innerText(),en?/1 guest/:/1 misafir/);assert.equal(await region.locator('[aria-live]').count(),0);rows.push({...row,localized:true});
 for(const width of [320,390,768,960,1024,1250,1366,1920]){
 await p.setViewportSize({width,height:850});await p.waitForTimeout(40);
 const m=await region.evaluate(e=>({overflow:Math.max(e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-document.documentElement.clientWidth),links:[...e.querySelectorAll('a')].map(a=>({w:a.getBoundingClientRect().width,h:a.getBoundingClientRect().height,over:a.scrollWidth-a.clientWidth}))}));
 if(m.overflow>2||m.links.some(a=>a.w<43.5||a.h<43.5||a.over>2))issues.push({...row,width,m});else rows.push({...row,width});
 }
 await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const findings=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}));});if(findings.length)issues.push({...row,findings});else rows.push({...row,axe:true});
 await p.getByTestId('fixture-hide').click();await p.waitForFunction(()=>window.__readerFixture.channels.length===2);await region.waitFor({state:'hidden'});
 await p.evaluate(old=>{window.__readerFixture.sync(0,{previous:[{kind:'member',userId:'old',username:old}]});window.__readerFixture.subscribe(0);},old);await p.waitForTimeout(120);assert.equal(await region.count(),0);
 const oldTracks=await p.evaluate(()=>window.__readerFixture.channels[0].tracks.length);assert.equal(oldTracks,1);
 await p.evaluate(()=>{window.__readerFixture.subscribe(1);window.__readerFixture.sync(1,{hidden:[{kind:'member',hidden:true}],guest:[{kind:'guest'}]});});await region.waitFor();assert.equal(await region.getByRole('link').count(),0);assert.equal(await p.evaluate(()=>Object.keys(window.__readerFixture.channels[1].tracks[0]).sort().join(',')),'hidden,kind');assert.equal(await p.evaluate(()=>window.__readerFixture.channels[0].removed),true);rows.push({...row,privacyTransition:true});
 await p.getByTestId('fixture-topic').click();await p.waitForFunction(()=>window.__readerFixture.channels.length===3);await region.waitFor({state:'hidden'});await p.evaluate(()=>window.__readerFixture.sync(1,{old:[{kind:'member',userId:'old',username:'Old Reader'}]}));await p.waitForTimeout(120);assert.equal(await region.count(),0);
 await p.evaluate(()=>{window.__readerFixture.subscribe(2);window.__readerFixture.sync(2,{});});await region.waitFor();assert.match(await region.innerText(),en?/No readers are shown right now/:/Şu anda okuyan görünmüyor/);rows.push({...row,topicTransition:true});
 await p.getByTestId('fixture-disable').click();await region.waitFor({state:'hidden'});await p.evaluate(()=>window.__readerFixture.sync(2,{old:[{kind:'member',userId:'old',username:'Old Reader'}]}));await p.waitForTimeout(120);assert.equal(await region.count(),0);rows.push({...row,disabled:true});assert.deepEqual(errors,[]);
 }catch(e){issues.push({...row,error:e.message,errors});}finally{await c.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v37-readers.json',JSON.stringify({rows,issues},null,2));}
 }}finally{await b.close();}
console.log(JSON.stringify({checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
