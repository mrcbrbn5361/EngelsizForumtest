/** Read-only synthetic search fixture, using actual list/search UI and mocked public REST data. */
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3012';
if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local fixture required');
const cat={id:'00000000-0000-4000-8000-000000000002',name:'Engelli Sporları',slug:'engelli-sporlari',is_private:false};
const item=n=>({id:'00000000-0000-4000-8000-'+String(n+100).padStart(12,'0'),title:'Synthetic topic '+n,content:'Fixture public content '+n,author_id:'synthetic-member',category_id:cat.id,category:cat,author:{id:'synthetic-member',username:'long_synthetic_member_name',avatar_url:null},created_at:'2026-01-01T10:00:00Z',is_solved:n%2===0,is_pinned:false,is_locked:false,comments_count:2,views_count:200});
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let passed=0;
try{for(const locale of ['tr','en']){
 const c=await b.newContext({viewport:{width:390,height:760}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic session"}'});return u.origin===base?r.continue():r.abort()});
 let calls=[],searchCalls=[],listCalls=[],failMore=true,failSearch=false;
 await c.route('**/rest/v1/**',async r=>{
  const req=r.request(),url=new URL(req.url()),p=url.pathname;
  if(!['GET','HEAD','OPTIONS'].includes(req.method()))return r.fulfill({status:403,body:'Fixture read-only'});
  const headers={'access-control-allow-origin':'*','content-range':'0-20/27','content-type':'application/json'};
  if(p.endsWith('/categories'))return r.fulfill({status:200,headers,body:JSON.stringify([cat])});
  if(!p.endsWith('/topics'))return r.fulfill({status:200,headers,body:'[]'});
  calls.push(Object.fromEntries(url.searchParams));const offset=Number(url.searchParams.get('offset')||0),logic=url.searchParams.getAll('or').join(' ');
  if((offset>=20&&failMore)||(logic.includes('networkfailure')&&failSearch))return r.fulfill({status:503,headers,body:'{"message":"Synthetic network failure"}'});
  let data=offset>=20?[item(20),item(21),item(22),item(23)]:Array.from({length:21},(_,i)=>item(i+1));
  if(logic.includes('unfindable'))data=[];else if(logic.includes('specialterm'))data=[{...item(27),title:'Synthetic specialterm result'}];
  return r.fulfill({status:200,headers,body:JSON.stringify(data)});
 });
 await c.route('**/api/search?**',async r=>{
  const u=new URL(r.request().url()),params=u.searchParams;
  if(r.request().method()!=='GET')return r.fulfill({status:403,body:'Fixture read-only'});
  if(params.get('mode')==='categories')return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({categories:[{id:cat.id,name:cat.name,slug:cat.slug}]})});
  const listMode=params.get('mode')==='discussions',page=Number(params.get('page')||1);
  (listMode?listCalls:searchCalls).push(Object.fromEntries(params));
  const q=params.get('q')||'';
  if((q.includes('networkfailure')&&failSearch)||(listMode&&page>=2&&failMore))return r.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Search unavailable'})});
  const rows=q.includes('unfindable')?[]:q.includes('specialterm')?[{...item(27),title:'Synthetic specialterm result'}]:listMode&&page>=2?[item(20),item(21),item(22),item(23)]:Array.from({length:21},(_,i)=>item(i+1));
  const results=rows.map(({id,title,created_at,is_pinned,is_locked,is_solved,author,category,comments_count,views_count,content})=>({id,title,created_at,is_pinned,is_locked,is_solved,author,category,replyCount:comments_count,viewCount:views_count,...(listMode?{}:{snippet:content.slice(0,400)})}));
  const body=listMode?{results:results.slice(0,20),hasMore:results.length>20}:{results,truncated:false};
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
 });
 await c.route('**/api/forum-home?**',r=>{
  const mode=new URL(r.request().url()).searchParams.get('mode');
  const body=mode==='sidebar-directory'?{latest:null,team:[],latestFailed:false,teamFailed:false}:{stats:{totalTopics:23,totalComments:46,totalMembers:1,onlineCount:0},categoryTopicCounts:null};
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
 });
 await c.route('**/auth/v1/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/discussions',{waitUntil:'networkidle',timeout:90000});
 await p.getByRole('heading',{name:'Synthetic topic 1',exact:true}).waitFor({timeout:45000});
 assert.equal(await p.locator('.ef-thread-record').count(),20);await p.screenshot({path:(process.env.AUDIT_SCREENSHOT_PREFIX||'/tmp/ef-v10')+'-'+locale+'-forum-390.png'});passed++;
 const more=p.getByRole('button',{name:locale==='en'?'Show More':'Daha Fazla Göster',exact:true});await more.click();
 await p.getByRole('alert').filter({hasText:locale==='en'?'Could not load more':'Daha fazla konu yüklenemedi'}).waitFor();
 assert.equal(await p.locator('.ef-thread-record').count(),20);failMore=false;await more.click();await p.getByRole('heading',{name:'Synthetic topic 23',exact:true}).waitFor();assert.equal(await p.locator('.ef-thread-record').count(),23);passed+=2;
 const catRequest=p.waitForRequest(r=>{const u=new URL(r.url());return u.pathname==='/api/search'&&u.searchParams.get('mode')==='discussions'&&u.searchParams.get('category')===cat.slug});await p.locator('#discussion-category').selectOption(cat.slug);await p.waitForURL('**/discussions?kategori=engelli-sporlari');await catRequest;await p.getByRole('heading',{name:'Synthetic topic 1',exact:true}).waitFor();assert(listCalls.some(x=>x.category===cat.slug));passed++;
 const q=p.locator('.ef-discussion-search input');await q.fill('specialterm');await p.locator('.ef-discussion-search button[type=submit]').click();await p.getByRole('heading',{name:'Synthetic specialterm result'}).waitFor();assert(listCalls.some(x=>x.q==='specialterm'));passed++;
 for(const w of [320,390,768,1366]){await p.setViewportSize({width:w,height:800});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));passed++;}
 await q.fill('unfindable');await p.locator('.ef-discussion-search button[type=submit]').click();await p.getByRole('button',{name:locale==='en'?'Clear filters':'Filtreleri temizle'}).last().waitFor();await p.waitForFunction(()=>document.querySelectorAll('.ef-thread-record').length===0);passed++;
 await p.goto(base+'/search?q=specialterm&category='+cat.slug,{waitUntil:'networkidle'});await p.getByRole('heading',{name:'Synthetic specialterm result'}).waitFor();await p.setViewportSize({width:390,height:820});await p.screenshot({path:(process.env.AUDIT_SCREENSHOT_PREFIX||'/tmp/ef-v10')+'-'+locale+'-search-390.png'});assert(searchCalls.some(x=>x.category===cat.slug&&x.q==='specialterm'));passed++;
 failSearch=true;await p.locator('#forum-search-query').fill('networkfailure');await p.locator('.ef-discussion-search button[type=submit]').click();await p.getByRole('alert').filter({hasText:locale==='en'?'The search could not be completed':'Arama şu anda tamamlanamadı'}).waitFor();failSearch=false;await p.getByRole('alert').filter({hasText:locale==='en'?'The search could not be completed':'Arama şu anda tamamlanamadı'}).getByRole('button',{name:locale==='en'?'Try again':'Tekrar dene',exact:true}).click();await p.getByRole('heading',{name:'Synthetic topic 1',exact:true}).waitFor();passed+=2;
 assert.deepEqual(errors,[]);await c.close();
}}finally{await b.close();}console.log(JSON.stringify({passed}));})().catch(e=>{console.error(e);process.exit(1);});
