/** Strict synthetic, read-only route-by-route audit. No live account or external host requests. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3058',axe=require.resolve('axe-core/axe.min.js');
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
 if(u.pathname==='/api/forum-home'){
  const mode=u.searchParams.get('mode');
  const body=mode==='topics'?{topics:[topic,longTopic].map(({content,updated_at,...row})=>row)}:mode==='categories'?{categories:[category,child].map(({topic_count,...row})=>row)}:mode==='sidebar-directory'?{latest:{id:publicAuthor.id,username:publicAuthor.username},team:[],latestFailed:false,teamFailed:false}:{stats:{totalTopics:2,totalComments:2,totalMembers:1,onlineCount:0},categoryTopicCounts:{[category.id]:2,[child.id]:0}};
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
 }
 if(u.pathname==='/api/search'){
  if(method!=='GET')return route.fulfill({status:403,contentType:'application/json',body:'{"error":"fixture_read_only"}'});
  if(u.searchParams.get('mode')==='categories')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({categories:[category,child].map(({id,name,slug})=>({id,name,slug}))})});
  const results=[topic,longTopic].map(({id,title,created_at,is_pinned,is_locked,is_solved,author,category,comments_count,views_count,content})=>({id,title,created_at,is_pinned,is_locked,is_solved,author:{id:author.id,username:author.username,avatar_url:author.avatar_url},category:{id:category.id,name:category.name,slug:category.slug},replyCount:comments_count,viewCount:views_count,snippet:content.slice(0,400)}));
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(u.searchParams.get('mode')==='discussions'?{results:results.map(({snippet,...row})=>row),hasMore:false}:{results,truncated:false})});
 }
 if(u.pathname==='/api/visitor-stats')return route.fulfill({status:method==='GET'?200:403,contentType:'application/json',body:JSON.stringify({total_visitors:37,active_visitors:3,available:true})});
 if(u.pathname==='/api/mcp-directory')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({status:'success',categories:[],servers:[]})});
 if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method))return route.fulfill({status:403,contentType:'application/json',body:'{"error":"fixture_read_only"}'});
 return route.continue();
}
const cases=['/discussions','/search?q=fixture','/category/fixture-category','/communities/fixture-community','/','/accessibility-settings','/discussions/new'];
const states=['dark','light','sepia'].flatMap(theme=>[{theme,fontSize:'md',highContrast:false},{theme,fontSize:'xl',highContrast:true}]).concat([{theme:'dark',fontSize:'lg',highContrast:false}]);
const rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const prefs of states){
 const c=await b.newContext({viewport:{width:390,height:850},locale:locale==='en'?'en-US':'tr-TR'});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));},prefs);await c.route('**/*',localNetwork);
 for(const route of cases){
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 try{
 const response=await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:35000});assert(response.status()<400);await p.waitForFunction(()=>window.WebMCP?.getRegisteredTools?.().length===31);
 await p.waitForFunction(p=>document.documentElement.dataset.fontSize===p.fontSize&&document.documentElement.dataset.theme===p.theme,prefs);
 if(['/discussions','/search?q=fixture','/category/fixture-category'].includes(route))await p.locator('.ef-thread-record').first().waitFor();else await p.locator('#main-content h1').first().waitFor();
 for(const width of [320,390,768,960,1024,1250,1366,1920]){
  await p.setViewportSize({width,height:850});await p.waitForTimeout(45);
  const m=await p.evaluate(()=>{const root=document.getElementById('main-content');const font=parseFloat(getComputedStyle(document.documentElement).fontSize);const threadRows=[...root.querySelectorAll('.ef-thread-record')].map(el=>{const record=el.getBoundingClientRect(),main=el.querySelector('.ef-thread-main').getBoundingClientRect(),stats=el.querySelector('.ef-thread-stats').getBoundingClientRect();return {row:record.width,main:main.width,stats:stats.width,statFont:parseFloat(getComputedStyle(el.querySelector('.ef-thread-stats dt')).fontSize),stacked:stats.y>=main.bottom-.5,container:el.closest('.ef-feed').clientWidth,title:el.querySelector('h3').textContent.slice(0,50)};});const narrowLayout=[...root.querySelectorAll('.ef-forum-layout')].filter(e=>e.getClientRects().length).map(e=>({w:e.clientWidth,columns:getComputedStyle(e).gridTemplateColumns.split(' ').length}));return {overflow:Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,root.scrollWidth-root.clientWidth),font,threadRows,narrowLayout};});
  const bad=m.threadRows.filter(x=>x.main<x.row*.45||(x.row<500&&x.main<x.row*.55)||x.statFont<Math.max(12,m.font*.80)-.2||((width<=760||x.container<=34*m.font)&&!x.stacked));
  const layoutBad=(prefs.fontSize==='xl'&&width<=1000||prefs.fontSize==='lg'&&width<=900)&&m.narrowLayout.some(x=>x.columns>1);
  if(m.overflow>2||bad.length||layoutBad)issues.push({locale,...prefs,route,width,m,bad,layoutBad});else rows.push({locale,...prefs,route,width,threads:m.threadRows.length});
 }
 await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:axe});const a=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}));});if(a.length)issues.push({locale,...prefs,route,axe:a});else rows.push({locale,...prefs,route,axe:true});
 if(route==='/discussions'&&locale==='tr'&&prefs.theme==='dark'&&prefs.fontSize==='xl'){await p.setViewportSize({width:768,height:900});await p.locator('.ef-thread-record').first().scrollIntoViewIfNeeded();await p.screenshot({path:'/tmp/ef-discussions-hc-768-after.png'});}
 if(errors.length)issues.push({locale,...prefs,route,errors});
 }catch(e){issues.push({locale,...prefs,route,error:e.message,errors});}finally{await p.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v29c-reflow.json',JSON.stringify({rows,issues},null,2));}
 }
 await c.close();
}}finally{await b.close();}
console.log(JSON.stringify({checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
