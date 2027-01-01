/** Local synthetic UI checks: example vs estimate, validation, reset, and responsive accessibility. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3083';
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error('Local preview only');
const cases=[
 ['balthazard','input[type=number]','25','100'],
 ['otv','#calc-otv-form-priceLabel','1450001','-1'],
 ['erken-emeklilik','#calc-erken-emeklilik-form-startDate-label','2007-08-20','2099-01-01'],
 ['vergi-indirimi','#calc-vergi-indirimi-form-grossLabel','45001','1000001'],
 ['engelli-ayligi','#calc-engelli-ayligi-form-householdSize','5','21'],
 ['evde-bakim','#calc-evde-bakim-form-householdSize','6','0'],
 ['kidem-ihbar','#calc-service-months','8','12']
];
const widthList=[320,390,768,960,1024,1250,1366,1920],rows=[],issues=[];
const states=['dark','light','sepia'].flatMap(theme=>[{theme,fontSize:'md',highContrast:false},{theme,fontSize:'xl',highContrast:true}]).filter(p=>!process.env.AUDIT_THEME||p.theme===process.env.AUDIT_THEME);
async function network(route){
 const req=route.request(),u=new URL(req.url());
 if(u.hostname==='synthetic.supabase.invalid')return route.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic anonymous session"}'});
 if(u.origin!==base)return route.abort();
 if(u.pathname==='/api/visitor-stats')return route.fulfill({status:200,contentType:'application/json',body:'{"total_visitors":37,"active_visitors":3,"available":true}'});
 if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return route.fulfill({status:403,contentType:'application/json',body:'{"error":"fixture_read_only"}'});
 return route.continue();
}
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of (process.env.AUDIT_LANGS||'tr,en').split(','))for(const prefs of states){
 const c=await b.newContext({viewport:{width:390,height:850},locale:locale==='tr'?'tr-TR':'en-US'});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));},prefs);
 await c.route('**/*',network);
 for(const [slug,selector,edit,invalid] of cases.filter(([slug])=>!process.env.AUDIT_SLUGS||process.env.AUDIT_SLUGS.split(',').includes(slug))){
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 const row={locale,...prefs,slug};
 try{await p.goto(base+'/hesaplama/'+slug,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(p=>document.documentElement.dataset.fontSize===p.fontSize&&document.documentElement.dataset.theme===p.theme,prefs);
 const a=p.locator('.ef-calc-detail:visible'),field=a.locator('.ef-calc-fields '+selector+':visible').first(),kind=a.locator('[data-result-kind]'),summary=a.locator('[data-calculation-summary]'),note=a.locator('.ef-calc-result-note');
 await field.waitFor();const original=await field.inputValue();assert.notEqual(original,edit);
 const review=slug==='erken-emeklilik';await a.locator('[data-result-kind="'+(review?'review':'example')+'"]').waitFor();
 assert.match(await kind.innerText(),review?(locale==='tr'?/Doğrulama gerekli/:/Verification required/):(locale==='tr'?/Örnek sonuç/:/Example result/));assert.match(await note.innerText(),review?(locale==='tr'?/doğrulanmadan/i:/withheld/i):(locale==='tr'?/resmî/i:/official/i));
 const raw=await summary.textContent();assert(raw.trim());
 const expectedHints={'erken-emeklilik':4,'evde-bakim':2,'kidem-ihbar':2,'vergi-indirimi':3}[slug]||0;
 const hintBindings=await a.evaluate(el=>[...el.querySelectorAll('.ef-calc-fields [id$="-hint"]')].map(h=>({id:h.id,text:h.textContent,linked:[...el.querySelectorAll('input,select')].some(f=>(f.getAttribute('aria-describedby')||'').split(' ').includes(h.id))})));
 assert.equal(hintBindings.length,expectedHints);assert(hintBindings.every(h=>h.linked&&h.text.trim()));
 if(slug==='erken-emeklilik')assert.match(hintBindings[0].text,locale==='tr'?/tarayıcı ayarına/:/browser settings/);
 if(slug==='otv'&&locale==='tr')assert((await a.locator('.ef-calc-fields').innerText()).toLocaleLowerCase('tr-TR').includes('hazır tutarlar:'));
 assert.match(await summary.locator('..').textContent(),locale==='tr'?/Resmî hak sahipliği kararı değildir/:/Not an official eligibility decision/);
 await field.fill(edit);await a.locator('[data-result-kind="'+(review?'review':'estimate')+'"]').waitFor();if(review)await p.waitForFunction(e=>document.querySelector('[data-calculation-summary]')?.textContent.includes(e),edit);
 assert.match(await kind.innerText(),review?(locale==='tr'?/Doğrulama gerekli/:/Verification required/):(locale==='tr'?/Tahmini sonuç/:/Estimated result/));assert(await summary.isVisible());assert.match(await a.locator('.ef-calc-hint').innerText(),locale==='tr'?/Sıfırlama/:/Reset/);
 await field.fill(invalid);await a.locator('[data-result-kind="invalid"]').waitFor();
 assert.match(await kind.innerText(),locale==='tr'?/Değerleri düzeltin/:/Correct inputs/);assert.equal(await summary.count(),0);assert(await a.locator('.ef-calc-pending').isVisible());
 await a.locator('.ef-calc-reset').click();await a.locator('[data-result-kind="'+(review?'review':'example')+'"]').waitFor();assert.equal(await field.inputValue(),original);assert.equal(await summary.textContent(),raw);rows.push({...row,transition:true});
 for(const width of widthList){await p.setViewportSize({width,height:850});await p.waitForTimeout(45);
 const m=await p.evaluate(()=>{const root=document.querySelector('.ef-calc-detail'),chip=root.querySelector('[data-result-kind]'),note=root.querySelector('.ef-calc-result-note');return {overflow:Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,root.scrollWidth-root.clientWidth),chipOverflow:chip.scrollWidth-chip.clientWidth,noteOverflow:note.scrollWidth-note.clientWidth};});
 const service=slug==='kidem-ihbar'?await a.evaluate(el=>[...el.querySelectorAll('.ef-service-field')].map(f=>{const l=f.querySelector('label'),i=f.querySelector('input'),r=document.createRange();r.selectNodeContents(l);const lines=[...r.getClientRects()].filter(x=>x.width>0),lr=l.getBoundingClientRect(),ir=i.getBoundingClientRect();return {lines:lines.length,word:l.textContent,width:ir.width,below:ir.top>=lr.bottom-1,overflow:l.scrollWidth-l.clientWidth};})):null;
 const tables=await a.locator('.ef-calc-table-scroll').evaluateAll(es=>es.map(t=>({overflow:t.scrollWidth>t.clientWidth+2,hint:!!t.parentElement.querySelector('.ef-calc-table-hint'),description:t.getAttribute('aria-describedby'),tab:t.getAttribute('tabindex')})));
 const inconsistent=tables.some(t=>t.hint!==t.overflow||Boolean(t.description)!==t.overflow||(t.overflow?t.tab!=='0':t.tab!==null));
 if(m.overflow>2||m.chipOverflow>2||m.noteOverflow>2||service&&(service.length!==3||service.some(v=>v.lines!==1||v.width<43.5||!v.below||v.overflow>2))||inconsistent)issues.push({...row,width,m,service,tables});else rows.push({...row,width});
 if(width===320&&tables.some(t=>t.overflow)){const table=a.locator('.ef-calc-table-scroll').first();await table.scrollIntoViewIfNeeded();await table.focus();await p.keyboard.press('ArrowRight');await p.waitForFunction(()=>document.activeElement?.scrollLeft>0);assert(await table.evaluate(t=>document.activeElement===t));}
 }
 await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const violations=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}));});if(violations.length)issues.push({...row,violations});else rows.push({...row,axe:true});
 if(errors.length)issues.push({...row,errors});
 }catch(e){issues.push({...row,error:e.message,errors});}finally{await p.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v32-example.json',JSON.stringify({rows,issues},null,2));}
 }
 await c.close();
}}finally{await b.close();}
console.log(JSON.stringify({checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
