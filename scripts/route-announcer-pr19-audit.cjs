/** Synthetic-only route title and announcement baseline; records actual DOM/AX evidence. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',out=process.env.AUDIT_OUTPUT||'/tmp/ef-pr19-announcer-baseline.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert(line&&line.includes('synthetic.supabase.invalid'));
const titles={
 '/login':['Giriş yap','Sign in'],'/register':['Kayıt ol','Register'],'/search':['Forumda ara','Search the forum'],
 '/profile':['Hesabım','My account'],'/messages':['Özel mesajlar','Private messages'],'/discussions/new':['Yeni konu','New discussion']
},rows=[],issues=[];let writes=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const locale of (process.env.AUDIT_LANGS||'tr,en').split(',')){
const c=await b.newContext({viewport:{width:1366,height:850},locale:locale==='tr'?'tr-TR':'en-US'});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(()=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark',reducedMotion:true}));window.__docMarker=performance.timeOrigin;});
await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD','OPTIONS'].includes(req.method()))writes++;return r.fulfill({status:200,contentType:'application/json',body:'[]'})}if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
try{await p.goto(base+'/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);
const cdp=await c.newCDPSession(p);await cdp.send('Accessibility.enable');
async function account(mode){await p.evaluate(m=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:m})),mode);await p.waitForFunction(m=>window.__efFixtureMode===m,mode)}
await account('out');await p.locator('.ef-global-nav a[href="/login"]').waitFor();
async function observe(){
 await p.evaluate(()=>{window.__routeAnnouncements=[];window.__routeObserver?.disconnect();window.__routeObserver=new MutationObserver(()=>{});window.__routeObserver.disconnect();
 const watch=[document.querySelector('[data-route-status="announcement"]:not([aria-hidden=true])'),document.querySelector('next-route-announcer')?.shadowRoot?.querySelector('[role=alert]')];
 for(let i=0;i<watch.length;i++){const el=watch[i];if(!el)continue;const observer=new MutationObserver(()=>{if(el.textContent?.trim())window.__routeAnnouncements.push({source:i===0?'custom':'next',text:el.textContent.trim(),time:performance.now()})});observer.observe(el,{childList:true,subtree:true,characterData:true});window.__routeObserverList=window.__routeObserverList||[];window.__routeObserverList.push(observer);}
 });
}
async function record(path,action,label){
 const marker=await p.evaluate(()=>window.__docMarker);await observe();await action();await p.waitForURL(u=>u.pathname===path);await p.locator('#main-content h1:visible').first().waitFor();await p.waitForTimeout(1200);
 const dom=await p.evaluate(()=>({marker:window.__docMarker,title:document.title,headings:[...document.querySelectorAll('#main-content h1')].filter(h=>h.getClientRects().length).map(h=>h.textContent.trim()),events:window.__routeAnnouncements||[],custom:document.querySelector('[data-route-status="announcement"]')?.textContent||'',native:document.querySelector('next-route-announcer')?.shadowRoot?.querySelector('[role=alert]')?.textContent||'',titles:[...document.querySelectorAll('title')].map(x=>x.textContent)}));
 await p.evaluate(()=>{for(const x of window.__routeObserverList||[])x.disconnect();window.__routeObserverList=[]});
 const {nodes}=await cdp.send('Accessibility.getFullAXTree');const byId=new Map(nodes.map(n=>[n.nodeId,n]));const live=nodes.filter(n=>!n.ignored&&['status','alert'].includes(n.role?.value)).map(n=>({role:n.role.value,text:[n.name?.value||'',...(n.childIds||[]).map(id=>byId.get(id)?.name?.value||'')].join(' ').trim(),live:n.properties?.find(p=>p.name==='live')?.value?.value}));
 const title=titles[path]?.[locale==='en'?1:0]+' | EngelsizForum';const eventSources=[...new Set(dom.events.map(e=>e.source))];const row={locale,path,label,expected:title,actual:dom.title,clientNavigation:dom.marker===marker,headings:dom.headings,titles:dom.titles,events:dom.events,custom:dom.custom,native:dom.native,live,duplicate:label!=='query'&&eventSources.length>1};rows.push(row);
 if(dom.title!==title||dom.titles.length!==1)issues.push({locale,path,label,kind:'title',actual:dom.title,expected:title,titles:dom.titles});if(label==='query'&&dom.events.length)issues.push({locale,path,label,kind:'query_reannouncement',events:dom.events});if(label!=='query'&&(dom.events.length!==1||dom.events[0].source!=='next'||dom.events[0].text!==title))issues.push({locale,path,label,kind:'route_announcement',events:dom.events,expected:title});if(live.some(v=>v.role==='status'&&v.text.includes(locale==='en'?' page loaded':' sayfası yüklendi')))issues.push({locale,path,label,kind:'custom_announce_accessible'});if(row.duplicate)issues.push({locale,path,label,kind:'multiple_route_announce_sources',events:dom.events});if(dom.marker!==marker)issues.push({locale,path,label,kind:'not_client_navigation'});
}
await record('/login',()=>p.locator('.ef-global-nav a[href="/login"]').click(),'login');
await record('/register',()=>p.locator('.ef-global-nav a[href="/register"]').click(),'register');
await record('/search',async()=>{const input=p.locator('.ef-nav-search input[type=search]');await input.fill('fixture query');await input.press('Enter')},'search');
await record('/search',async()=>{await p.locator('#forum-search-query').fill('fixture second query');await p.locator('#main-content form[role=search] button[type=submit]').click();await p.waitForURL(u=>u.searchParams.get('q')==='fixture second query')},'query');
await account('a');await p.locator('.ef-nav-account-trigger').waitFor();
await record('/profile',async()=>{await p.locator('.ef-nav-account-trigger').click();await p.locator('.ef-global-nav a[href="/profile"]').click()},'profile');
await record('/messages',async()=>{await p.locator('.ef-nav-account-trigger').click();await p.locator('.ef-global-nav a[href="/messages"]').click()},'messages');
await p.goto(base+'/discussions',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await account('a');
await record('/discussions/new',()=>p.locator('#main-content a[href="/discussions/new"]').first().click(),'new discussion');
if(errors.length)issues.push({locale,errors});
}catch(e){issues.push({locale,error:e.message,errors})}finally{await c.close();fs.writeFileSync(out,JSON.stringify({rows,issues,writes},null,2));}
}
}finally{await b.close();fs.writeFileSync(out,JSON.stringify({rows,issues,writes},null,2));}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
