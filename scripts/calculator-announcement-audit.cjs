/** Synthetic-local tests for persistent, debounced and localized calculator status. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3083';
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error('Local fixture only');
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
if(!line||!line.includes('synthetic.supabase.invalid'))throw Error('Synthetic fixture required');
const cases=[
 ['balthazard','input[type=number]','25','30','100',false],
 ['otv','#calc-otv-form-priceLabel','1450001','1550000','-1',true],
 ['erken-emeklilik','#calc-erken-emeklilik-form-startDate-label','2007-08-20','2010-04-15','2099-01-01',false],
 ['vergi-indirimi','#calc-vergi-indirimi-form-grossLabel','45001','60000','1000001',true],
 ['engelli-ayligi','#calc-engelli-ayligi-form-householdSize','5','6','21',true],
 ['evde-bakim','#calc-evde-bakim-form-householdSize','6','7','0',true],
 ['kidem-ihbar','#calc-service-months','8','9','12',true]
];
const rows=[],issues=[];
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of (process.env.AUDIT_LANGS||'tr,en').split(','))for(const theme of (process.env.AUDIT_THEMES||'dark,light,sepia').split(',')){
const c=await browser.newContext({viewport:{width:390,height:850},locale:locale==='tr'?'tr-TR':'en-US'});
await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
await c.addInitScript(t=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:t}));},theme);
await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,body:'{}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});return r.continue()});
for(const [slug,selector,first,last,invalid,currency] of cases.filter(([s])=>!process.env.AUDIT_SLUGS||process.env.AUDIT_SLUGS.split(',').includes(s))){
const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
try{await p.goto(base+'/hesaplama/'+slug,{waitUntil:'domcontentloaded'});await p.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);await p.waitForFunction(()=>window.WebMCP?.getRegisteredTools?.().length===31);
const detail=p.locator('.ef-calc-detail:visible'),field=detail.locator('.ef-calc-fields '+selector+':visible').first(),summary=detail.locator('[data-calculation-summary]'),status=detail.locator('[data-calculation-announcement]');
await status.waitFor();assert.equal(await status.count(),1);assert.equal(await status.getAttribute('role'),'status');assert.equal(await status.getAttribute('aria-live'),'polite');assert.equal(await status.getAttribute('aria-atomic'),'true');assert.equal(await status.textContent(),'');
const initial=await summary.textContent(),initialValue=await field.inputValue();
await status.evaluate(el=>{window.__calcStatus=el;window.__calcEvents=[];new MutationObserver(()=>{if(el.textContent)window.__calcEvents.push({text:el.textContent,at:performance.now()})}).observe(el,{childList:true,subtree:true,characterData:true});});
await field.evaluate(el=>{window.__calcInputs=[];el.addEventListener('input',()=>window.__calcInputs.push(performance.now()));});await field.fill(first);await field.fill(last);
    const edits=await p.evaluate(()=>window.__calcInputs);assert(edits.length>=2,'Actual input events missing');assert(edits.at(-1)-edits[0]<650,'Rapid edit harness exceeded debounce window: '+JSON.stringify(edits));
const latest=await summary.textContent();assert(latest.trim());assert.equal(await status.textContent(),'');
if(currency){assert.match(latest,locale==='tr'?/Türk lirası/:/Turkish lira/);assert(!latest.includes('₺'));}
await p.waitForFunction(()=>Boolean(document.querySelector('[data-calculation-announcement]')?.textContent));
assert((await status.textContent()).includes(latest));assert.equal(await p.evaluate(()=>window.__calcEvents.length),1,JSON.stringify({edits,events:await p.evaluate(()=>window.__calcEvents)}));
await field.fill(invalid);await detail.locator('[data-result-kind="invalid"]').waitFor();assert.equal(await summary.count(),0);assert.equal(await status.textContent(),'');
await p.waitForTimeout(780);assert.equal(await status.textContent(),'');assert.equal(await status.count(),1);
await detail.locator('.ef-calc-reset').click();await summary.waitFor();assert.equal(await field.inputValue(),initialValue);assert.equal(await summary.textContent(),initial);
await p.waitForFunction(()=>Boolean(document.querySelector('[data-calculation-announcement]')?.textContent));
assert((await status.textContent()).includes(initial));assert(await status.evaluate(el=>el===window.__calcStatus));assert.equal(await p.evaluate(()=>window.__calcEvents.length),2);
for(const width of [320,390,768,1366,1920]){await p.setViewportSize({width,height:850});const overflow=await detail.evaluate(el=>Math.max(el.scrollWidth-el.clientWidth,document.documentElement.scrollWidth-document.documentElement.clientWidth));assert(overflow<=2,slug+' overflow '+overflow);rows.push({locale,theme,slug,width,overflow,persistent:true,debounced:true,invalidCleared:true,reset:true});}
assert.deepEqual(errors,[]);
}catch(e){issues.push({locale,theme,slug,error:e.message,errors});}finally{await p.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-calculation-announcement.json',JSON.stringify({rows,issues},null,2));}
}
await c.close();
}}finally{await browser.close();}
console.log(JSON.stringify({checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
