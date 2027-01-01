/** Synthetic route-link audit. Click only same-origin rendered page links; no forms or live services. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3056',axe=require.resolve('axe-core/axe.min.js');
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
function pages(dir,rel=''){const result=[];for(const item of fs.readdirSync(dir,{withFileTypes:true})){if(item.isDirectory()&&!item.name.startsWith('_'))result.push(...pages(path.join(dir,item.name),rel+'/'+item.name));else if(item.name==='page.tsx')result.push(rel||'/')}return result}
assert(fs.readFileSync('lib/supabase/server.ts','utf8').includes('Synthetic read-only server DB in test environment only.'));
const templates=pages(path.join(process.cwd(),'app')).filter(r=>!r.startsWith('/fixture-')).sort(),staticRoutes=templates.filter(r=>!r.includes('['));
const fixtureRoutes=['/category/fixture-category','/communities/fixture-community','/discussions/fixture-topic','/profile/fixture-author'];
const routes=process.env.DYNAMIC_ONLY==='1'?fixtureRoutes:process.argv.length>2?staticRoutes.filter(r=>process.argv.slice(2).includes(r)):staticRoutes;
const publicAuthor={id:'10000000-0000-4000-8000-000000000001',username:'fixture-author',full_name:'Fixture Author',avatar_url:null,role:'user',level:4,is_verified:true,created_at:'2026-12-22T08:00:00Z'};
const category={id:'20000000-0000-4000-8000-000000000001',slug:'fixture-category',name:'Fixture category',description:'Synthetic public category used only for UI layout. '+ 'Sample text. '.repeat(8),parent_id:null,topic_count:2,is_private:false,sort_order:1};
const child={...category,id:'20000000-0000-4000-8000-000000000002',slug:'fixture-child',name:'Fixture child category',parent_id:category.id,topic_count:0};
const topic={id:'40000000-0000-4000-8000-000000000001',slug:'fixture-topic',title:'Fixture public discussion',content:'Synthetic example discussion with content. '+ 'Sample text. '.repeat(12),author_id:publicAuthor.id,category_id:category.id,community_id:'30000000-0000-4000-8000-000000000001',author:publicAuthor,category,comments_count:1,views_count:22,likes_count:3,is_pinned:true,is_locked:false,is_solved:false,created_at:'2026-12-30T11:30:00Z',updated_at:'2026-12-30T11:30:00Z'};
const longTopic={...topic,id:'40000000-0000-4000-8000-000000000010',slug:'fixture-long-topic',title:'Sample long discussion title: '+ 'a long synthetic phrase '.repeat(12),content:'Synthetic long word '+ 'sample'.repeat(40),is_pinned:false};
const browserData={categories:[category,child],topics:[topic,longTopic],profiles:[publicAuthor],comments:[],communities:[{id:topic.community_id,slug:'fixture-community',name:'Fixture community',description:'Synthetic public group',category_id:category.id,is_private:false}],community_members:[]};
async function localNetwork(route){
 const req=route.request(),u=new URL(req.url()),method=req.method();
 if(u.hostname==='synthetic.supabase.invalid'){
  if(u.pathname.startsWith('/auth/'))return route.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic anonymous session"}'});
  if(!['GET','HEAD'].includes(method))return route.fulfill({status:403,contentType:'application/json',body:'{"error":"fixture_read_only"}'});
  const table=u.pathname.split('/').at(-1);let rows=[...(browserData[table]||[])];
  for(const [key,value] of u.searchParams){if(value.startsWith('eq.'))rows=rows.filter(row=>String(row[key])===value.slice(3));}
  const count=rows.length,limit=Number(u.searchParams.get('limit'))||1000;rows=rows.slice(0,limit);
  const object=(req.headers().accept||'').includes('application/vnd.pgrst.object+json');
  return route.fulfill({status:200,contentType:'application/json',headers:{'content-range':count?`0-${count-1}/${count}`:'*/0'},body:method==='HEAD'?'':JSON.stringify(object?(rows[0]||null):rows)});
 }
 if(u.origin!==base)return route.abort();
 if(u.pathname==='/api/visitor-stats')return route.fulfill({status:method==='GET'?200:403,contentType:'application/json',body:JSON.stringify({total_visitors:37,active_visitors:3,available:true})});
 if(u.pathname==='/api/mcp-directory')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({status:'success',categories:[],servers:[]})});
 if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method))return route.fulfill({status:403,contentType:'application/json',body:'{"error":"fixture_read_only"}'});
 return route.continue();
}
const locales=(process.env.AUDIT_LANGS||'tr,en').split(',');
const theme=(process.env.AUDIT_THEME||'dark'),high=process.env.AUDIT_HIGH==='1';
const expectedColors={dark:'rgb(18, 22, 28)',light:'rgb(243, 245, 247)',sepia:'rgb(243, 234, 215)',darkHC:'rgb(0, 0, 0)',lightHC:'rgb(255, 255, 255)',sepiaHC:'rgb(255, 248, 231)'};
const color=expectedColors[theme+(high?'HC':'')],hex='#'+color.match(/\d+/g).map(n=>Number(n).toString(16).padStart(2,'0')).join('');
const expectedRedirects={'/auth':'/login','/auth/callback':'/login','/developer':'/developers'};
const allowed=new Set([...staticRoutes,...fixtureRoutes,'/category/fixture-child','/discussions/40000000-0000-4000-8000-000000000001','/profile/10000000-0000-4000-8000-000000000001']);
const output=process.env.AUDIT_OUTPUT||'/tmp/ef-link-transitions.json';
const results=[],omitted=[],issues=[];
const routeSources=process.env.DYNAMIC_ONLY==='1'?fixtureRoutes:process.argv.length>2?routes:[...routes,...fixtureRoutes];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of locales){
 const c=await b.newContext({viewport:{width:390,height:850},locale:locale==='en'?'en-US':'tr-TR'});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await c.addInitScript(prefs=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(prefs));}catch{}
  window.__efTransitionFrames=[];window.__efTransitionColorCounts={};window.__efDocumentMarker=performance.timeOrigin;
  const sample=()=>{const body=document.body,root=document.documentElement;if(body){const bg=getComputedStyle(body).backgroundColor;const color=bg==='rgba(0, 0, 0, 0)'?getComputedStyle(root).backgroundColor:bg;window.__efTransitionFrames.push(color);window.__efTransitionColorCounts[color]=(window.__efTransitionColorCounts[color]||0)+1;if(window.__efTransitionFrames.length>240)window.__efTransitionFrames.shift();}requestAnimationFrame(sample);};requestAnimationFrame(sample);
 },{theme,highContrast:high,fontSize:high?'xl':'md',reducedMotion:true});
 await c.route('**/*',localNetwork);
 const sharedSeen=new Set();
 for(const [sourceIndex,source] of routeSources.entries()){
  const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
  const openSource=async()=>{await page.goto(base+source,{waitUntil:'domcontentloaded',timeout:35000});if(expectedRedirects[source])await page.waitForURL(u=>u.pathname===expectedRedirects[source]);await page.waitForFunction(()=>window.__efFixtureReady===true);await page.evaluate(()=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:'out'})));await page.waitForFunction(()=>window.__efFixtureMode==='out');await page.waitForFunction(()=>window.WebMCP?.getRegisteredTools?.().length===31);await page.waitForTimeout(120);};
  try{
   await openSource();
   const descriptors=await page.evaluate(()=>{
    const root=document.getElementById('main-content');
    const visible=e=>e.getClientRects().length>0&&!e.closest('[hidden],[aria-hidden=true],dialog:not([open]),[inert],.sr-only')&&getComputedStyle(e).visibility!=='hidden';
    return [...document.querySelectorAll('a[href]')].filter(visible).map(e=>({href:e.getAttribute('href'),absolute:e.href,label:(e.getAttribute('aria-label')||e.textContent||e.getAttribute('title')||'').trim().slice(0,100),scope:root.contains(e)?'main':e.closest('#site-footer,footer')?'footer':'shared',target:e.target,download:e.hasAttribute('download')}));
   });
   const localSeen=new Set(),links=[];
   for(const link of descriptors){
    let dest;try{dest=new URL(link.absolute)}catch{continue;}
    if(dest.origin!==base||link.download||link.target==='_blank'||!allowed.has(dest.pathname)){if(link.scope==='main')omitted.push({locale,source,label:link.label,destination:dest.origin===base?dest.pathname:'external/other',reason:'not a same-tab in-scope page link'});continue;}
    if(process.env.AUDIT_HREF&&link.href!==process.env.AUDIT_HREF)continue;const key=link.scope+'|'+dest.pathname+dest.search+dest.hash;
    if(localSeen.has(key)||link.scope!=='main'&&sharedSeen.has(key))continue;localSeen.add(key);if(link.scope!=='main')sharedSeen.add(key);links.push({...link,destination:dest.pathname+dest.search+dest.hash});
   }
   for(const [i,link] of links.entries()){
    const width=[390,1366,320,768][(sourceIndex+i)%4];
    const dest=new URL(link.absolute),final=expectedRedirects[dest.pathname]||dest.pathname;
    const row={locale,theme,high,source,scope:link.scope,label:link.label,destination:link.destination,width};
    try{
     await openSource();await page.setViewportSize({width,height:850});
     const selector='a[href='+JSON.stringify(link.href)+']:visible';
     let element=page.locator(selector).first();
     if(link.scope==='main')element=page.locator('#main-content').locator(selector).first();
     else if(link.scope==='footer')element=page.locator('#site-footer').locator(selector).first();
     if(await element.count()===0){await page.setViewportSize({width:390,height:850});row.width=390;if(await element.count()===0){omitted.push({...row,reason:'link no longer visible at chosen or original width'});continue;}}
     errors.length=0;
     const marker=await page.evaluate(()=>{window.__efTransitionFrames=[];window.__efTransitionColorCounts={};return window.__efDocumentMarker;});
     if(link.href==='#main-content'){await element.focus();await element.press('Enter');}else await element.click({timeout:10000});
     await page.waitForURL(u=>u.pathname===final&&(expectedRedirects[dest.pathname]||u.search===dest.search)&&(link.href==='#main-content'||!dest.hash||u.hash===dest.hash),{timeout:15000});
     await page.waitForFunction(()=>window.WebMCP?.getRegisteredTools?.().length===31);
     if(dest.hash){await page.waitForFunction(hash=>{const el=document.getElementById(decodeURIComponent(hash.slice(1)));return !!el&&el.getClientRects().length>0;},dest.hash,{timeout:15000});await page.waitForTimeout(160);row.anchor=await page.evaluate(hash=>{const el=document.getElementById(decodeURIComponent(hash.slice(1))),r=el.getBoundingClientRect(),header=document.querySelector('header.ef-nav-header')||document.querySelector('header');const h=header&&['sticky','fixed'].includes(getComputedStyle(header).position)?header.getBoundingClientRect().bottom:0;return {top:r.top,bottom:r.bottom,viewport:innerHeight,headerBottom:h,focused:el===document.activeElement||el.contains(document.activeElement)};},dest.hash);if(dest.hash==='#main-content'&&!row.anchor.focused)throw Error('Skip link did not focus main content');if(dest.hash!=='#main-content'&&(row.anchor.top<row.anchor.headerBottom-2||row.anchor.top>=row.anchor.viewport))throw Error('Anchor heading outside visible area');}
     else{
      await page.waitForFunction(({final,locale})=>{const status=document.querySelector('[data-route-status="announcement"]'),heading=[...document.querySelectorAll('#main-content h1')].find(el=>el.getClientRects().length&&!el.closest('[hidden],[aria-hidden=true]'));return status?.getAttribute('data-route-path')===final&&heading&&status.textContent===heading.textContent.replace(/\s+/g,' ').trim()+(locale==='en'?' page loaded':' sayfası yüklendi');},{final,locale},{timeout:15000});
     }
     await page.waitForFunction(hex=>document.querySelector('meta[name="theme-color"]')?.content===hex,hex);
     const obs=await page.evaluate(marker=>({sameDocument:window.__efDocumentMarker===marker,frames:window.__efTransitionFrames||[],colorCounts:window.__efTransitionColorCounts||{},overflow:Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,document.getElementById('main-content').scrollWidth-document.getElementById('main-content').clientWidth),heading:document.querySelector('#main-content h1')?.textContent?.trim()}),marker);
     row.sameDocument=obs.sameDocument;row.frames=Object.values(obs.colorCounts).reduce((a,b)=>a+b,0);row.overflow=obs.overflow;row.heading=obs.heading;row.paletteMismatch=Object.entries(obs.colorCounts).filter(([c])=>c!==color).map(([c,count])=>({color:c,count}));row.errors=[...errors];
     if(row.paletteMismatch.length||row.overflow>2||row.errors.length)issues.push(row);else results.push(row);
    }catch(e){issues.push({...row,error:e.message.slice(0,300),errors:[...errors]});}
    fs.writeFileSync(output,JSON.stringify({results,issues,omitted},null,2));
   }
   console.log(JSON.stringify({locale,source,links:links.length,success:results.length,issues:issues.length,omitted:omitted.length}));
  }catch(e){issues.push({locale,source,error:e.message.slice(0,300),errors:[...errors]});}
  finally{await page.close();fs.writeFileSync(output,JSON.stringify({results,issues,omitted},null,2));}
 }
 await c.close();
}}finally{await b.close();}
console.log(JSON.stringify({passed:results.length,issues:issues.length,omitted:omitted.length,sameDocument:results.filter(r=>r.sameDocument).length,fullNavigation:results.filter(r=>!r.sameDocument).length}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
