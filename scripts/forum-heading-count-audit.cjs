/** Local fixture: directory heading semantics and desktop/mobile count names. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',output=process.env.AUDIT_OUTPUT||'/tmp/ef-forum-heading-count.json';assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const env=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(env.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const root={id:'20000000-0000-4000-8000-000000000001',slug:'fixture-category',name:'Synthetic root category',description:'Synthetic root',sort_order:1,topic_count:2,parent_id:null,is_private:false};
const child={...root,id:'20000000-0000-4000-8000-000000000002',slug:'fixture-child',name:'Synthetic child category',parent_id:root.id,topic_count:1};
const topic={id:'40000000-0000-4000-8000-000000000001',slug:'fixture-topic',title:'Synthetic count topic',content:'Synthetic content',author_id:'10000000-0000-4000-8000-000000000001',category_id:child.id,category:child,author:{id:'10000000-0000-4000-8000-000000000001',username:'fixture',avatar_url:null},created_at:'2026-12-31T10:00:00Z',updated_at:'2026-12-31T10:00:00Z',is_pinned:false,is_solved:false,is_locked:false,comments_count:7,views_count:42};
const rows=[],issues=[];let writes=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const locale of process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en'])for(const theme of process.env.AUDIT_THEME?[process.env.AUDIT_THEME]:['dark','light','sepia'])for(const fontSize of process.env.AUDIT_FONT?[process.env.AUDIT_FONT]:['md','xl']){
  const prefs={theme,fontSize,highContrast:fontSize==='xl'},en=locale==='en',c=await b.newContext({viewport:{width:390,height:850}});
  await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p))},prefs);
  await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url()),method=req.method();if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD','OPTIONS'].includes(method))writes++;const table=u.pathname.split('/').at(-1),data=table==='topics'?[topic]:table==='categories'?[root,child]:[];return r.fulfill({status:200,contentType:'application/json',headers:{'content-range':data.length?'0-'+(data.length-1)+'/'+data.length:'*/0'},body:method==='HEAD'?'':JSON.stringify(data)})}if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method)){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);const row=(name,extra={})=>rows.push({locale,theme,fontSize,name,...extra});
  try{
   await p.goto(base+'/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await p.evaluate(()=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:'out'})));
   const heading=p.getByRole('heading',{name:'Synthetic root category',level:3,exact:true});await heading.waitFor();assert.equal(await heading.getByRole('link').getAttribute('href'),'/category/fixture-category');const section=p.locator('.ef-category').filter({has:heading});assert.equal(await section.getAttribute('aria-labelledby'),await heading.getAttribute('id'));
   const toggle=section.locator('.ef-category-header button'),target=p.locator('#'+await toggle.getAttribute('aria-controls'));await toggle.focus();await p.keyboard.press('Enter');await target.waitFor({state:'hidden'});assert.equal(await toggle.getAttribute('aria-expanded'),'false');await p.keyboard.press('Space');await target.waitFor();assert.equal(await toggle.getAttribute('aria-expanded'),'true');row('semantic heading, distinct expand button and keyboard');
   const item=p.locator('.ef-topic-row').filter({hasText:'Synthetic count topic'});await item.waitFor();const counts=item.locator('.ef-topic-count');assert.equal(await counts.count(),2);
   for(const [width,height] of [[320,640],[390,850],[667,375],[768,850],[960,850],[1024,850],[1366,900],[1920,1080]]){await p.setViewportSize({width,height});await p.waitForTimeout(45);const x=await counts.evaluateAll(es=>es.map(e=>({spoken:e.querySelector('.sr-only')?.textContent,visualHidden:e.querySelector('[aria-hidden=true]')?.getAttribute('aria-hidden'),clip:getComputedStyle(e.querySelector('.sr-only')).position})));assert(/7/.test(x[0].spoken||''));assert(/42/.test(x[1].spoken||''));assert(x.every(v=>v.visualHidden==='true'&&v.clip==='absolute'));const a11y=await item.ariaSnapshot();assert.match(a11y,en?/Replies\s+7/i:/Yanıt\s+7/i);assert.match(a11y,en?/Views\s+42/i:/Görüntülenme\s+42/i);assert(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth<=2));row('named count accessibility tree, all viewports',{width,height})}
   await p.setViewportSize({width:390,height:850});await p.waitForTimeout(60);
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const violations=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))});
   assert.deepEqual(violations,[]);row('axe WCAG 2.1 AA');
   assert.deepEqual(errors,[]);
  }catch(e){issues.push({locale,theme,fontSize,error:String(e).slice(0,1200),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
 }
}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
