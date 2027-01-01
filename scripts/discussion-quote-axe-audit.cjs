/** Local-only quote route: accessibility scan and visual reflow sample. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',out=process.env.AUDIT_OUTPUT||'/tmp/ef-v57-quote-axe.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const env=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert(env&&env.includes('synthetic.supabase.invalid'));
let writes=0;const rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const theme of ['dark','light','sepia'])for(const fontSize of ['md','xl']){
 const c=await b.newContext({viewport:{width:390,height:850},reducedMotion:'reduce'});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p))},{theme,fontSize,highContrast:fontSize==='xl',reducedMotion:true});
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD','OPTIONS'].includes(req.method()))writes++;return r.fulfill({status:200,contentType:'application/json',body:'[]'})}if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 try{await p.goto(base+'/discussions/fixture-nested-quote',{waitUntil:'domcontentloaded'});const outer=p.locator('blockquote.ef-discussion-quote').first();await outer.waitFor();await p.waitForFunction(p=>document.documentElement.dataset.theme===p.theme&&document.documentElement.dataset.fontSize===p.fontSize,{theme,fontSize});
 await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const failures=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))});
 if(failures.length||errors.length)issues.push({locale,theme,fontSize,failures,errors});rows.push({locale,theme,fontSize,axe:failures.length===0});
 if(process.env.AUDIT_SCREENSHOTS&&theme==='dark'&&locale==='tr'){
  for(const width of [390,1366]){await p.setViewportSize({width,height:850});await outer.scrollIntoViewIfNeeded();await p.waitForTimeout(100);await p.screenshot({path:process.env.AUDIT_SCREENSHOTS+'/v57-quote-'+fontSize+'-'+width+'.png'});}
 }
 }catch(e){issues.push({locale,theme,fontSize,error:e.message,errors});}finally{await c.close();fs.writeFileSync(out,JSON.stringify({rows,issues,writes},null,2))}
}}finally{await b.close();fs.writeFileSync(out,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
