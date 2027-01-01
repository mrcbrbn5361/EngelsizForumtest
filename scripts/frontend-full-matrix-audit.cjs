/** Strict synthetic, read-only route-by-route audit. No live account or external host requests. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3051',axe=require.resolve('axe-core/axe.min.js');
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
function pages(dir,rel=''){const result=[];for(const item of fs.readdirSync(dir,{withFileTypes:true})){if(item.isDirectory()&&!item.name.startsWith('_'))result.push(...pages(path.join(dir,item.name),rel+'/'+item.name));else if(item.name==='page.tsx')result.push(rel||'/')}return result}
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
const locales=(process.env.AUDIT_LANGS||'tr,en').split(','),themes=(process.env.AUDIT_THEMES||'dark,light,sepia').split(',');
const contrastModes=(process.env.AUDIT_CONTRAST||'normal,high').split(','),widths=(process.env.AUDIT_WIDTHS||'320,390,768,960,1024,1250,1366,1920').split(',').map(Number);
const output=process.env.AUDIT_OUTPUT||'/tmp/ef-frontend-full-matrix.json';
const rows=[],redirects={'/auth':'/login','/auth/callback':'/login','/developer':'/developers'};
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of locales)for(const theme of themes)for(const contrast of contrastModes){
 const prefs={theme,highContrast:contrast==='high',fontSize:contrast==='high'?'xl':'md',showReadingPresence:false};
 const ctx=await browser.newContext({viewport:{width:1366,height:900},locale:locale==='en'?'en-US':'tr-TR'});
 await ctx.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await ctx.addInitScript(p=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));}catch{}},prefs);
 await ctx.route('**/*',localNetwork);
 const run=async route=>{
  const p=await ctx.newPage(),errors=[],row={route,locale,theme,contrast,checks:[],errors};p.on('pageerror',e=>errors.push(e.message));
  try{
   const resp=await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:45000});row.http=resp?.status();
   if(redirects[route])await p.waitForURL(u=>u.pathname===redirects[route],{timeout:10000}).catch(()=>{});
   await p.waitForFunction(({theme,highContrast,fontSize,locale})=>document.documentElement.dataset.theme===theme&&document.documentElement.classList.contains('high-contrast')===highContrast&&document.documentElement.dataset.fontSize===fontSize&&document.documentElement.lang===locale,{...prefs,locale},{timeout:15000});
   await p.waitForSelector('#main-content',{timeout:15000});await p.waitForFunction(()=>window.WebMCP?.getRegisteredTools?.().length===31,null,{timeout:15000});await p.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});
   row.finalPath=new URL(p.url()).pathname;row.expectedPath=redirects[route]||route;
   for(const width of widths){
    await p.setViewportSize({width,height:width<=390?850:900});await p.waitForTimeout(45);
    const check=await p.evaluate(()=>{
     const root=document.getElementById('main-content'),vw=document.documentElement.clientWidth;
     if(!root)throw Error('No main content');
     const visible=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&!el.closest('[hidden],[aria-hidden="true"],[inert],.sr-only,dialog:not([open])')};
     const name=el=>String(el.getAttribute('aria-label')||el.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>document.getElementById(id)?.textContent).join(' ')||Array.from(el.labels||[]).map(label=>label.textContent).join(' ')||el.getAttribute('title')||el.textContent||el.getAttribute('placeholder')||'').replace(/\s+/g,' ').trim().slice(0,100);
     const desc=el=>({tag:el.tagName,name:name(el),class:typeof el.className==='string'?el.className.slice(0,100):''});
     const controls=[...root.querySelectorAll('button:not([disabled]),input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),[role=button]')].filter(visible);
     const links=[...root.querySelectorAll('a[href]')].filter(visible);
     const short=controls.filter(el=>!el.matches('input[type=checkbox],input[type=radio]')&&(el.getBoundingClientRect().height<43.5||el.getBoundingClientRect().width<43.5));
     const brokenHash=links.filter(el=>{const h=el.getAttribute('href');if(!h?.startsWith('#')||h.length<2)return false;try{return !document.getElementById(decodeURIComponent(h.slice(1)))}catch{return true}});
     const isClipped=el=>{const r=el.getBoundingClientRect();if(r.left>=-2&&r.right<=vw+2)return false;for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){const style=getComputedStyle(a);if(['scroll','auto'].includes(style.overflowX)&&a.scrollWidth>a.clientWidth)return false;}return true;};
     const clipped=controls.concat(links).filter(isClipped);
     const global=[...document.querySelectorAll('header button,header a[href],footer button,footer a[href]')].filter(el=>!root.contains(el)&&visible(el));
     const globalClipped=global.filter(isClipped);
     const globalShort=global.filter(el=>el.matches('button,[role=button]')&&(el.getBoundingClientRect().height<43.5||el.getBoundingClientRect().width<43.5));
     const shortActionLinks=links.filter(el=>el.matches('.ef-primary,.ef-secondary,.ef-resource-action,.ef-profile-secondary')&&(el.getBoundingClientRect().height<43.5||el.getBoundingClientRect().width<43.5));
     const unnamed=controls.concat(links).filter(el=>!name(el));
     const tiny=[];const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const node=walker.currentNode,el=node.parentElement;if(el&&node.textContent.trim().length>3&&visible(el)&&parseFloat(getComputedStyle(el).fontSize)<12)tiny.push({name:node.textContent.trim().slice(0,80),font:getComputedStyle(el).fontSize});}
     return {overflow:Math.max(document.documentElement.scrollWidth-vw,root.scrollWidth-root.clientWidth),h1:[...root.querySelectorAll('h1')].filter(visible).map(x=>x.textContent.trim().slice(0,90)),controls:controls.length,links:links.length,unnamedCount:unnamed.length,unnamed:unnamed.slice(0,15).map(desc),globalClippedCount:globalClipped.length,globalClipped:globalClipped.slice(0,12).map(desc),globalShortCount:globalShort.length,globalShort:globalShort.slice(0,12).map(desc),shortActionLinkCount:shortActionLinks.length,shortActionLinks:shortActionLinks.slice(0,15).map(desc),shortCount:short.length,short:short.slice(0,20).map(el=>({...desc(el),w:Math.round(el.getBoundingClientRect().width),h:Math.round(el.getBoundingClientRect().height)})),clippedCount:clipped.length,clipped:clipped.slice(0,15).map(desc),brokenHash:brokenHash.slice(0,15).map(desc),tinyCount:tiny.length,tiny:tiny.slice(0,12)};
    });row.checks.push({width,...check});
   }
   await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:axe});
   row.axe=await p.evaluate(async()=>{const a=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return {violations:a.violations.map(v=>({rule:v.id,impact:v.impact,count:v.nodes.length,targets:v.nodes.slice(0,8).map(n=>n.target)})),incomplete:a.incomplete.length,passed:a.passes.length};});
  }catch(e){row.failure=String(e.message).slice(0,350)}finally{await p.close();rows.push(row);fs.writeFileSync(output,JSON.stringify({templates:templates.length,staticRoutes:staticRoutes.length,rows},null,2));console.log(JSON.stringify({locale,theme,contrast,route,finalPath:row.finalPath,http:row.http,checks:row.checks.length,over:row.checks.filter(x=>x.overflow>2).map(x=>x.width),clipped:row.checks.filter(x=>x.clippedCount||x.globalClippedCount).map(x=>x.width),axe:row.axe?.violations?.map(x=>x.rule),failure:row.failure,errors:row.errors.length}));}
 };
 for(let i=0;i<routes.length;i+=2)await Promise.all(routes.slice(i,i+2).map(run));await ctx.close();
}}finally{await browser.close();}
const hard=rows.filter(r=>r.failure||r.errors.length||r.http>=400||r.checks.some(c=>c.overflow>2||c.clippedCount||c.globalClippedCount||c.unnamedCount||c.brokenHash.length)||r.axe?.violations?.length);
console.log(JSON.stringify({routeStates:rows.length,breakpointChecks:rows.reduce((n,r)=>n+r.checks.length,0),failedRouteStates:hard.length,axeObservations:rows.filter(r=>r.axe).length,redirectReview:rows.filter(r=>r.finalPath!==r.expectedPath).length,shortControlReview:rows.filter(r=>r.checks.some(c=>c.shortCount)).length,tinyTextReview:rows.filter(r=>r.checks.some(c=>c.tinyCount)).length}));
})().catch(e=>{console.error(e);process.exit(1)});
