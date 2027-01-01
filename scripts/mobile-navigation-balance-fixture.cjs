/** Synthetic role-aware mobile navigation layout; no live service calls. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3065';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const fontSize of ['md','xl']){
 const c=await b.newContext({viewport:{width:390,height:850}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(fontSize=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark',highContrast:fontSize==='xl',fontSize}));},fontSize);await c.route('**/*',r=>{const u=new URL(r.request().url());return u.hostname==='synthetic.supabase.invalid'?r.fulfill({status:200,contentType:'application/json',body:'[]'}):u.origin===base?r.continue():r.abort()});
 const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(20000);
 try{
 await p.goto(base+'/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await p.waitForFunction(f=>document.documentElement.dataset.fontSize===f,fontSize);
 for(const account of ['out','a','b']){
  await p.evaluate(m=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:m})),account);await p.waitForFunction(m=>window.__efFixtureMode===m,account);await p.waitForFunction(m=>document.querySelectorAll('.ef-nav-links a').length===(m==='a'?6:5),account);
  for(const width of [320,360,390,430,480,768]){
   await p.setViewportSize({width,height:850});await p.waitForTimeout(45);
   const m=await p.evaluate(()=>{const nav=document.querySelector('.ef-nav-links');const links=[...nav.querySelectorAll('a')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');const lines=[];for(const a of links){const r=a.getBoundingClientRect();const row=lines.find(v=>Math.abs(v.top-r.top)<2);const item={name:a.textContent.trim(),w:r.width,h:r.height,left:r.left,right:r.right};if(row)row.items.push(item);else lines.push({top:r.top,items:[item]});}const brand=document.querySelector('.ef-nav-brand'),brandLink=brand.querySelector('a'),actions=document.querySelector('.ef-nav-actions');const overlap=brandLink.getBoundingClientRect().right-actions.getBoundingClientRect().left;const actionTargets=[...actions.querySelectorAll('a,button')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {label:e.getAttribute('aria-label')||e.textContent,w:r.width,h:r.height}});return {lines,overflow:Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,nav.scrollWidth-nav.clientWidth),width:innerWidth,overlap,brandOverflow:brand.scrollWidth-brand.clientWidth,actionTargets};});
   const expectLinks=account==='a'?6:5,actual=m.lines.reduce((n,l)=>n+l.items.length,0);const small=m.lines.flatMap(l=>l.items).filter(x=>x.w<43.5||x.h<43.5||x.left<-.5||x.right>width+1);
   const narrowLarge=fontSize==='xl'&&width<=360;const balanced=narrowLarge?m.lines.length===3&&m.lines[0].items.length===2&&m.lines[1].items.length===2&&m.lines[2].items.length===expectLinks-4&&(expectLinks!==5||m.lines[2].items[0].w>=width-32):width>480&&!(fontSize==='xl'&&width<=900)||m.lines.length===2&&m.lines[0].items.length===3&&m.lines[1].items.length===expectLinks-3;
   if(m.overflow>2||m.overlap>1||m.brandOverflow>2||m.actionTargets.some(t=>t.w<43.5||t.h<43.5)||small.length||actual!==expectLinks||!balanced)issues.push({locale,fontSize,account,width,m,expectLinks,small});else rows.push({locale,fontSize,account,width,lineCounts:m.lines.map(x=>x.items.length)});
   if(locale==='tr'&&fontSize==='md'&&account==='out'&&width===390)await p.screenshot({path:'/tmp/ef-mobile-nav-balanced-390.png'});
  }
 }
 assert.deepEqual(errs,[]);
 }catch(e){issues.push({locale,fontSize,error:e.message,errs});}finally{await c.close();}
 }}finally{await b.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v31b-nav.json',JSON.stringify({rows,issues},null,2));}
console.log(JSON.stringify({checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
