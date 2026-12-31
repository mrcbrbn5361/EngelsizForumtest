/** Client-only calculator draft, boundary, reset and reflow tests. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3026';if(!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base))throw Error('Local preview only');
const cases=[
 ['balthazard','input[type=number]','100','0','25'],
 ['otv','#calc-otv-form-priceLabel','-1','1','1450001'],
 ['erken-emeklilik','#calc-erken-emeklilik-form-startDate-label','2099-01-01','1985-04-15','2007-08-20'],
 ['vergi-indirimi','#calc-vergi-indirimi-form-grossLabel','1000001','1','45001'],
 ['engelli-ayligi','#calc-engelli-ayligi-form-householdSize','21','1','5'],
 ['evde-bakim','#calc-evde-bakim-form-householdSize','0','1','6'],
 ['kidem-ihbar','#calc-service-months','12','0','8']
];
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});const rows=[],issues=[];
try{for(const locale of ['tr','en'])for(const theme of (process.env.AUDIT_THEMES||'dark,light,sepia').split(',')){const c=await browser.newContext({viewport:{width:390,height:900}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(t=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:t}))},theme);const p=await c.newPage();p.setDefaultTimeout(10000);
for(const [slug,selector,invalid,zero,edit] of cases.filter(c=>!process.env.AUDIT_SLUGS||process.env.AUDIT_SLUGS.split(',').includes(c[0]))){try{await p.goto(base+'/hesaplama/'+slug,{waitUntil:'domcontentloaded'});await p.waitForSelector('html[data-theme="'+theme+'"]',{timeout:15000});const field=p.locator('.ef-calc-detail:visible .ef-calc-fields '+selector+':visible').first();await field.waitFor();const initial=await field.inputValue();
await field.fill('');await p.locator('.ef-calc-detail:visible .ef-calc-field-issues').waitFor();assert.equal(await field.getAttribute('aria-invalid'),'true');assert(await p.locator('.ef-calc-detail:visible .ef-calc-pending').isVisible());assert.equal(await p.locator('.ef-calc-detail:visible [aria-live="polite"].sr-only').count(),0);
await field.fill(invalid);await p.locator('.ef-calc-detail:visible .ef-calc-field-issues').waitFor();assert.equal(await field.inputValue(),invalid);assert.equal(await field.getAttribute('aria-invalid'),'true');
await field.fill(zero);await p.locator('.ef-calc-detail:visible .ef-calc-pending').waitFor({state:'hidden'});assert.equal(await field.inputValue(),zero);assert.equal(await field.getAttribute('aria-invalid'),null);
await field.fill(edit);await p.locator('.ef-calc-detail:visible .ef-calc-pending').waitFor({state:'hidden'});assert.equal(await field.inputValue(),edit);
await field.fill(invalid);await p.locator('.ef-calc-detail:visible .ef-calc-pending').waitFor();await p.locator('.ef-calc-detail:visible .ef-calc-reset').first().click();await p.locator('.ef-calc-detail:visible .ef-calc-pending').waitFor({state:'hidden'});await p.waitForTimeout(150);assert.equal(await field.inputValue(),initial);
if(slug==='balthazard'){await field.fill('100');await p.locator('.ef-calc-detail:visible .ef-calc-pending').waitFor();await p.locator('.ef-calc-detail:visible .ef-calc-fields button').filter({has:p.locator('svg.lucide-trash-2')}).first().click();await p.locator('.ef-calc-detail:visible .ef-calc-pending').waitFor({state:'hidden'});assert.equal(await p.locator('.ef-calc-detail:visible .ef-calc-fields input[type=number]').count(),1)}
if(slug==='vergi-indirimi'){const custom=p.locator('.ef-calc-detail:visible #calc-custom-discount');await custom.fill('1234.75');await p.locator('.ef-calc-detail:visible .ef-calc-pending').waitFor({state:'hidden'});await custom.fill('-1');await p.locator('.ef-calc-detail:visible .ef-calc-pending').waitFor();await custom.fill('');await p.locator('.ef-calc-detail:visible .ef-calc-pending').waitFor({state:'hidden'});}
for(const w of [320,390,768,1366,1920]){await p.setViewportSize({width:w,height:900});await p.waitForTimeout(70);const over=await p.evaluate(()=>{const r=document.querySelector('.ef-calc-detail');return Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,r.scrollWidth-r.clientWidth)});rows.push({locale,theme,slug,w,over});assert(over<=2,slug+' overflow '+over)}
await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const violations=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,targets:v.nodes.map(n=>n.target)}))});if(violations.length)issues.push({locale,theme,slug,violations});
}catch(e){issues.push({locale,theme,slug,error:e.message})}finally{fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-calc-validation.json',JSON.stringify({rows,issues},null,2));console.log(JSON.stringify({locale,theme,slug,rows:rows.length,issues:issues.length}))}}
await c.close();
}}finally{await browser.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-calc-validation.json',JSON.stringify({rows,issues},null,2))}
console.log(JSON.stringify({passed:rows.filter(r=>r.over<=2).length,issues},null,2));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
