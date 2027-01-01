/** Browser-memory related topics: no extra network or persistent storage. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',out=process.env.AUDIT_OUTPUT||'/tmp/ef-related-viewed-topics.json';
assert.match(base,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const env=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert(env&&env.includes('synthetic.supabase.invalid'));
const id=n=>'40000000-0000-4000-8000-000000000'+n;
const category={id:'20000000-0000-4000-8000-000000000001',name:'Fixture category',slug:'fixture-category',is_private:false};
const titles={201:'İstanbul erişilebilir ulaşım hakları',202:'İstanbul ulaşım',203:'İstanbul erişilebilir ulaşım',204:'Erisilebilir ulaşım',205:'İstanbul',208:'PUBLIC GROUP İstanbul erişilebilir ulaşım hakları',210:'Unique astronomy vocabulary'};
const topics=Object.entries(titles).map(([n,title])=>({id:id(n),title,content:'Synthetic test',category_id:category.id,category,created_at:'2026-12-30T11:00:00Z',is_pinned:false,is_locked:false,is_solved:false,views_count:1,comments_count:0,author:{id:'10000000-0000-4000-8000-000000000001',username:'fixture'}}));
const rows=[],issues=[];let writes=0,extraRequests=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of (process.env.AUDIT_LANGS||'tr,en').split(','))for(const theme of (process.env.AUDIT_THEMES||'dark,light,sepia').split(','))for(const fontSize of (process.env.AUDIT_FONTS||'md,xl').split(',')){
 const c=await b.newContext({viewport:{width:390,height:850},reducedMotion:'reduce'}),en=locale==='en';
 const prefs={theme,fontSize,highContrast:fontSize==='xl',reducedMotion:true};await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));window.__docMarker=performance.timeOrigin;},prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url()),method=req.method();if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD','OPTIONS'].includes(method))writes++;const table=u.pathname.split('/').at(-1),s=u.searchParams.get('select')||'';if(s==='id,title,category_id,community_id,category:categories!inner(id,is_private)')extraRequests++;return r.fulfill({status:200,contentType:'application/json',headers:{'content-range':'0-6/7'},body:JSON.stringify(table==='topics'?topics:table==='categories'?[category]:[])})}if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 const region=p.locator('.ef-discussion-related'),row=(name,extra={})=>rows.push({locale,theme,fontSize,name,...extra});
 try{
 await p.goto(base+'/discussions',{waitUntil:'domcontentloaded'});await p.waitForFunction(p=>document.documentElement.dataset.theme===p.theme&&document.documentElement.dataset.fontSize===p.fontSize,prefs);const marker=await p.evaluate(()=>window.__docMarker);
 const visit=async(n)=>{await p.locator('#main-content a[href="/discussions/'+id(n)+'"]').first().click();await p.waitForURL(u=>u.pathname==='/discussions/'+id(n));await p.locator('.ef-discussion-detail h1').waitFor();assert.equal(await p.evaluate(()=>window.__docMarker),marker);await p.waitForTimeout(180);};
 const back=async()=>{await p.locator('.ef-discussion-bottom a[href="/discussions"]').click();await p.waitForURL(u=>u.pathname==='/discussions');await p.locator('#main-content a[href="/discussions/'+id(201)+'"]').first().waitFor();};
 await visit(202);assert.equal(await region.count(),0);row('first visit no panel');await back();
 await visit(203);await region.waitFor();assert.equal(await region.locator('a').count(),1);await back();
 await visit(208);assert.equal(await region.count(),0);row('community excluded');await back();
 await visit(204);await back();await visit(201);
 await region.getByRole('heading',{name:en?'Related viewed discussions':'İlgili okunan tartışmalar',exact:true}).waitFor();
 assert.deepEqual(await region.locator('li a span').allTextContents(),[titles[203],titles[204],titles[202]]);
 assert.equal(await region.locator('a').count(),3);assert(!/PUBLIC GROUP/.test(await region.innerText()));row('rank from previously viewed details only');
 for(const [width,height] of [[320,640],[390,850],[667,375],[768,850],[960,850],[1024,850],[1366,900],[1920,1080]]){await p.setViewportSize({width,height});await p.waitForTimeout(40);const g=await region.evaluate(el=>{const d=document.documentElement,f=document.querySelector('#site-footer'),r=el.getBoundingClientRect();return {overflow:d.scrollWidth-d.clientWidth,local:el.scrollWidth-el.clientWidth,footerGap:d.scrollHeight-(f.getBoundingClientRect().bottom+scrollY),small:[...el.querySelectorAll('a')].map(a=>({h:a.getBoundingClientRect().height,w:a.getBoundingClientRect().width})).filter(x=>x.h<43.5||x.w<43.5),left:r.left,right:r.right}});assert(g.overflow<=2&&g.local<=2&&g.footerGap<=3&&!g.small.length&&g.left>=-1&&g.right<=width+1,JSON.stringify(g));row('related responsive targets',{width,height})}
 await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const axe=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>v.id)});assert.deepEqual(axe,[]);row('axe');
 await region.getByRole('link',{name:titles[203],exact:true}).focus();await p.keyboard.press('Enter');await p.waitForURL(u=>u.pathname==='/discussions/'+id(203));await p.locator('.ef-discussion-detail h1').waitFor();row('related keyboard route');
 await p.evaluate(()=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:'b'})));await p.waitForFunction(()=>window.__efFixtureMode==='b');await region.waitFor({state:'detached'});row('viewer change clears memory');
 await back();await visit(210);assert.equal(await region.count(),0);row('no matching viewed titles omitted');
 await p.reload({waitUntil:'domcontentloaded'});await p.locator('.ef-discussion-detail h1').waitFor();assert.equal(await region.count(),0);row('hard refresh no persisted history');
 assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,theme,fontSize,error:e.message,errors})}finally{await c.close();fs.writeFileSync(out,JSON.stringify({rows,issues,writes,extraRequests},null,2))}
}}finally{await b.close();fs.writeFileSync(out,JSON.stringify({rows,issues,writes,extraRequests},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes,extraRequests}));if(issues.length||writes||extraRequests)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
