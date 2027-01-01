/** Local, synthetic anchor-navigation geometry. Reports actual heading visibility, not just ID existence. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3065';assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const e=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));assert.equal(new URL(e.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const routes=['/privacy','/terms','/hesaplama/balthazard','/hesaplama/otv','/hesaplama/erken-emeklilik','/hesaplama/vergi-indirimi','/hesaplama/engelli-ayligi','/hesaplama/evde-bakim','/hesaplama/kidem-ihbar'];
const rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const fontSize of ['md','xl']){
 const c=await b.newContext({viewport:{width:390,height:850}});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(f=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark',fontSize:f,highContrast:f==='xl',reducedMotion:true}));},fontSize);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic anonymous session"}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{"total_visitors":37,"active_visitors":3,"available":true}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});return r.continue()});
 for(const route of routes){
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 try{await p.goto(base+route,{waitUntil:'domcontentloaded'});await p.waitForFunction(f=>document.documentElement.dataset.fontSize===f,fontSize);
 await p.locator('#main-content a[href^="#"]:visible').first().waitFor();
 const links=await p.locator('#main-content a[href^="#"]').evaluateAll(es=>es.filter(e=>e.getClientRects().length).map(e=>e.getAttribute('href')));assert(links.length);
 for(const width of [320,390,768,960,1024,1366,1920]){
 await p.setViewportSize({width,height:850});
 for(const hash of links){const row={locale,fontSize,route,width,hash};
 try{await p.evaluate(()=>{history.replaceState(history.state,'',location.pathname);window.scrollTo(0,0)});await p.locator('#main-content a[href='+JSON.stringify(hash)+']:visible').first().click();await p.waitForURL(u=>u.hash===hash);await p.waitForTimeout(90);
 const m=await p.evaluate(hash=>{const target=document.getElementById(decodeURIComponent(hash.slice(1)));if(!target)return {missing:true};const heading=target.querySelector('h2,h3')||target;const rect=heading.getBoundingClientRect(),header=document.querySelector('.ef-global-nav'),h=header.getBoundingClientRect(),pos=getComputedStyle(header).position;const covering=(pos==='fixed'||pos==='sticky')&&h.bottom>0&&h.top<=rect.top+1?h.bottom:0;const focused=document.activeElement;return {headingTop:rect.top,bottom:rect.bottom,headerBottom:covering,viewport:innerHeight,scrollY,active:focused?.id||focused?.tagName,focusWithin:target.contains(focused),targetTop:target.getBoundingClientRect().top,position:pos};},hash);
 const hidden=m.missing||m.headingTop<m.headerBottom-1||m.bottom>m.viewport+1||m.bottom<=0;
 if(hidden||!m.focusWithin)issues.push({...row,m});else rows.push({...row,m});
 }catch(e){issues.push({...row,error:e.message.slice(0,300)});}
 }
 }
 for(const height of [480,850]){
  await p.setViewportSize({width:1366,height});await p.evaluate(()=>window.scrollTo(0,0));const skip=p.locator('a.skip-link');await skip.focus();await p.keyboard.press('Enter');await p.waitForTimeout(90);
  const m=await p.evaluate(()=>{const main=document.getElementById('main-content'),h=main.querySelector('h1').getBoundingClientRect(),header=document.querySelector('.ef-global-nav'),r=header.getBoundingClientRect(),position=getComputedStyle(header).position;return {focusWithin:document.activeElement===main,headingTop:h.top,headingBottom:h.bottom,headerBottom:position==='sticky'||position==='fixed'?r.bottom:0,position,viewport:innerHeight};});
  if(!m.focusWithin||m.headingTop<m.headerBottom-1||m.headingBottom>height+1||height===480&&m.position==='sticky')issues.push({locale,fontSize,route,skip:true,height,m});else rows.push({locale,fontSize,route,skip:true,height,m});
 }
 if(errors.length)issues.push({locale,fontSize,route,errors});
 }catch(e){issues.push({locale,fontSize,route,error:e.message,errors});}finally{await p.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-anchor-visibility.json',JSON.stringify({rows,issues},null,2));}
 }
 await c.close();
}}finally{await b.close();}
console.log(JSON.stringify({passed:rows.length,issues:issues.length,focusWithin:rows.filter(x=>x.m.focusWithin).length}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
