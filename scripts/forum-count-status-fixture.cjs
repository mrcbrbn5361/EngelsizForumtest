/** Synthetic count responses only: unknown is not zero, and retry reports partial data truthfully. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3084';assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const env=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));assert.equal(new URL(env.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let mutations=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en']))for(const prefs of ['dark','light','sepia'].flatMap(theme=>[{theme,fontSize:'md',highContrast:false},{theme,fontSize:'xl',highContrast:true}]).filter(p=>!process.env.AUDIT_THEME||p.theme===process.env.AUDIT_THEME).filter(p=>!process.env.AUDIT_FONT||p.fontSize===process.env.AUDIT_FONT)){
 const en=locale==='en',c=await b.newContext({viewport:{width:390,height:850},locale:en?'en-US':'tr-TR'});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));},prefs);
 let mode='missing',headCalls=0;
 await c.route('**/*',async r=>{
 const req=r.request(),u=new URL(req.url()),method=req.method();
 if(u.hostname==='synthetic.supabase.invalid'){
  if(u.pathname.startsWith('/auth/'))return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic anonymous session"}'});
  if(!['GET','HEAD','OPTIONS'].includes(method)){mutations++;return r.fulfill({status:403,body:'{}'});}
  const headers={'access-control-allow-origin':'*','access-control-expose-headers':'content-range','access-control-allow-headers':'*','access-control-allow-methods':'GET,HEAD,OPTIONS'};
  if(method==='OPTIONS')return r.fulfill({status:204,headers,body:''});
  if(method==='HEAD'){headCalls++;if(mode==='partial'&&u.pathname.endsWith('/comments'))return r.fulfill({status:503,headers,body:''});if(mode!=='missing')headers['content-range']='*/0';return r.fulfill({status:200,headers,body:''});}
  if(mode==='partial'&&u.pathname.endsWith('/profiles')&&u.searchParams.get('role')?.startsWith('in.'))return r.fulfill({status:503,headers,contentType:'application/json',body:'{"message":"Synthetic team unavailable"}'});
  return r.fulfill({status:200,headers,contentType:'application/json',body:'[]'});
 }
 if(u.origin!==base)return r.abort();
 if(u.pathname==='/api/forum-home'){
  const section=u.searchParams.get('mode');
  if(section==='stats')headCalls++;
  const body=section==='topics'?{topics:[]}:section==='categories'?{categories:[]}:section==='sidebar-directory'?{latest:null,team:[],latestFailed:false,teamFailed:mode==='partial'}:{stats:{totalTopics:mode==='missing'?null:0,totalComments:mode==='zero'?0:null,totalMembers:mode==='missing'?null:0,onlineCount:mode==='missing'?null:0},categoryTopicCounts:mode==='missing'?null:{}};
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
 }
 if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{"total_visitors":37,"active_visitors":3,"available":true}'});
 if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method)){mutations++;return r.fulfill({status:403,body:'{}'});}
 return r.continue();
 });
 for(const path of (process.env.AUDIT_ROUTE?[process.env.AUDIT_ROUTE]:['/','/discussions'])){
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 const row={locale,...prefs,path};mode='missing';
 try{
 await p.goto(base+path,{waitUntil:'domcontentloaded'});await p.waitForFunction(p=>document.documentElement.dataset.fontSize===p.fontSize&&document.documentElement.dataset.theme===p.theme,prefs);
 const home=path==='/',region=home?p.locator('.ef-forum-stats'):p.locator('.ef-forum-sidebar section').filter({has:p.locator('.ef-sidebar-stats')}),numbers=region.locator('dd');
 const retry=region.getByRole('button',{name:en?'Try again':'Tekrar dene',exact:true});await retry.waitFor();assert.equal(await region.locator('.ef-sidebar-status').count(),0);assert.equal(await numbers.locator('.sr-only').count(),home?4:3);
 assert.match(await region.getByRole('status').textContent(),en?/unavailable/:/alınamıyor/);rows.push({...row,missing:true});
 mode='zero';const before=headCalls;await retry.click();await retry.waitFor({state:'hidden'});await p.waitForFunction(s=>[...document.querySelectorAll(s+' dd')].every(x=>x.textContent.trim()==='0'),home?'.ef-forum-stats':'.ef-sidebar-stats');assert(headCalls>before);assert.deepEqual(await numbers.allTextContents(),Array(home?4:3).fill('0'));if(!home)assert(await region.locator('.ef-sidebar-status').isVisible());rows.push({...row,zero:true});
 mode='partial';await p.reload({waitUntil:'domcontentloaded'});await retry.waitFor();assert.equal(await numbers.locator('.sr-only').count(),1);assert.equal(await region.locator('.ef-sidebar-status').count(),0);if(!home)assert(await p.locator('.ef-forum-sidebar').getByText(en?'The community team could not be loaded right now.':'Topluluk ekibi şu anda yüklenemedi.',{exact:true}).isVisible());rows.push({...row,partial:true});
 for(const width of [320,390,768,960,1024,1250,1366,1920]){await p.setViewportSize({width,height:850});await p.waitForTimeout(40);const m=await region.evaluate(e=>({overflow:Math.max(e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-document.documentElement.clientWidth),button:e.querySelector('button')?.getBoundingClientRect().height}));if(m.overflow>2||m.button<43.5)issues.push({...row,width,m});else rows.push({...row,width});}
 await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const findings=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}));});if(findings.length)issues.push({...row,findings});else rows.push({...row,axe:true});
 assert.deepEqual(errors,[]);
 }catch(e){issues.push({...row,error:e.message,errors});}finally{await p.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v33-stats.json',JSON.stringify({rows,issues,mutations},null,2));}
 }
 await c.close();
}}finally{await b.close();}
console.log(JSON.stringify({checks:rows.length,issues,mutations}));if(issues.length||mutations)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
