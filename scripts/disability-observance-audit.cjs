/** Synthetic local browser audit, with no data mutation and no date-override parameter in production. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright'),ts=require('typescript');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',output=process.env.AUDIT_OUTPUT||'/tmp/ef-awareness-audit.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const m={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync('lib/disability-observances.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m,m.exports);
const {DISABILITY_OBSERVANCES:events,todaysDisabilityObservances}=m.exports;
const rows=[],issues=[];let writes=0;
const dates=Array.from({length:365},(_,i)=>new Date(Date.UTC(2027,0,i+1,12))).filter(d=>todaysDisabilityObservances(d).length);
const firstById=events.map(e=>dates.find(d=>todaysDisabilityObservances(d).some(o=>o.id===e.id)));
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en']))for(const theme of (process.env.AUDIT_THEME?[process.env.AUDIT_THEME]:['dark','light','sepia']))for(const fontSize of (process.env.AUDIT_FONT?[process.env.AUDIT_FONT]:['md','xl'])){
  const c=await b.newContext({viewport:{width:390,height:850},locale:locale==='en'?'en-US':'tr-TR',timezoneId:'America/Los_Angeles'}),prefs={theme,fontSize,highContrast:fontSize==='xl'};
  await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));},prefs);
  await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD'].includes(req.method()))writes++;return r.fulfill({status:401,body:'{}'})}if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  const wrap=p.locator('[data-disability-observance]'),rec=(name,extra={})=>rows.push({locale,theme,fontSize,name,...extra});
  const check=async(date)=>{await p.clock.setSystemTime(date);await p.evaluate(()=>window.dispatchEvent(new Event('focus')));const expected=todaysDisabilityObservances(date);if(expected.length){await p.waitForFunction(ids=>[...document.querySelectorAll('[data-observance-id]')].map(e=>e.dataset.observanceId).join(',')===ids.join(','),expected.map(o=>o.id));for(const o of expected){const card=wrap.locator('[data-observance-id="'+o.id+'"]');assert.equal(await card.locator('h2').innerText(),o.title[locale]);assert((await card.innerText()).includes(o.message[locale]));const values=card.locator('.ef-observance-figure dd strong');assert.equal(await values.count(),2);for(const [i,s] of [o.worldwide,o.turkey].entries())assert.equal(await values.nth(i).innerText(),s?.value[locale]||(locale==='tr'?'Doğrulanmış sayı yok':'No verified count'));for(const s of [o.worldwide,o.turkey,o.turkeySurvey])if(s){assert(await card.locator('a').evaluateAll((links,url)=>links.some(a=>a.getAttribute('href')===url),s.source.url));}assert(await card.locator('a').evaluateAll((links,url)=>links.some(a=>a.getAttribute('href')===url),o.dateSource.url));}}else await wrap.waitFor({state:'detached'});return expected};
  try{
   await p.clock.install({time:new Date('2027-01-01T12:00:00Z')});
   await p.goto(base+'/',{waitUntil:'domcontentloaded'});await p.waitForFunction(prefs=>document.documentElement.dataset.fontSize===prefs.fontSize&&document.documentElement.dataset.theme===prefs.theme,prefs);
   await check(new Date('2027-01-01T12:00:00Z'));rec('ordinary day absent');
   if(process.env.AUDIT_BOUNDARY_ONLY!=='1'){
   for (const date of firstById) {const expected=await check(date);rec('calendar source and localized content',{date:date.toISOString(),ids:expected.map(o=>o.id)});}
   // A real collision: World Sight Day and Mental Health Day coincide in 2030.
   await check(new Date('2030-10-10T12:00:00Z'));rec('same-day observances');
   for(const date of [...new Map([...firstById,new Date('2030-10-10T12:00:00Z')].map(d=>[d.toISOString(),d])).values()]){
    await check(date);
    for(const width of [320,390,768,960,1024,1250,1366,1920]){
     await p.setViewportSize({width,height:850});
     const geo=await wrap.evaluate(el=>{const r=el.getBoundingClientRect(),bad=[];for(const e of el.querySelectorAll('section,dl,dt,dd,a,strong,p,h2')){const b=e.getBoundingClientRect();if(b.left<r.left-1||b.right>r.right+1||e.scrollWidth-e.clientWidth>2&&e.clientWidth>0)bad.push({tag:e.tagName,text:e.textContent?.slice(0,80),w:b.width,x:b.left,overflow:e.scrollWidth-e.clientWidth})}return{rootOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,bad}});
     assert.equal(geo.rootOverflow,0,JSON.stringify(geo));assert.deepEqual(geo.bad,[],JSON.stringify(geo));rec('reflow',{date:date.toISOString(),width});
     if(process.env.AUDIT_SCREENSHOTS && date.toISOString().startsWith('2027-01-04') && locale==='tr' && theme==='dark' && [390,1366].includes(width)) {if(width===1366){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:process.env.AUDIT_SCREENSHOTS+'-'+fontSize+'-'+width+'.png'});}else await wrap.screenshot({path:process.env.AUDIT_SCREENSHOTS+'-'+fontSize+'-'+width+'.png'});}
    }
    await p.setViewportSize({width:390,height:850});if(!await p.evaluate(()=>!!window.axe))await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const full=date.toISOString().startsWith('2027-01-04');const ax=await p.evaluate(async full=>{const r=await window.axe.run(full?document:document.querySelector('[data-disability-observance]'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}))},full);assert.deepEqual(ax,[]);rec('axe',{date:date.toISOString(),scope:full?'document':'announcement'});
   }
   }
   await check(new Date('2027-01-03T20:59:55.000Z'));await p.clock.runFor(6000);await wrap.waitFor();rec('automatic midnight start');
   await check(new Date('2027-01-04T20:59:55.000Z'));await p.clock.runFor(6000);await wrap.waitFor({state:'detached'});rec('automatic midnight end');
   if(theme==='dark'){
    await p.clock.setSystemTime(new Date('2027-01-04T12:00:00Z'));
    for(const route of ['/discussions','/hesaplama','/about','/accessibility-settings','/developers','/webmcp','/messages','/login']){
     await p.goto(base+route,{waitUntil:'domcontentloaded'});await check(new Date('2027-01-04T12:00:00Z'));
     assert.equal(await wrap.locator('[data-observance-id="braille"]').count(),1);rec('sitewide layout',{route,actualPath:new URL(p.url()).pathname});
    }
   }
   if(errors.length)issues.push({locale,theme,fontSize,errors});
  }catch(e){issues.push({locale,theme,fontSize,error:String(e).slice(0,1200),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
 }
}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
