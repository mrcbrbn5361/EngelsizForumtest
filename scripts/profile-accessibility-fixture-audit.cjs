const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const dbUrl=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='))?.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'');if(!dbUrl||new URL(dbUrl).hostname!=='synthetic.supabase.invalid')throw Error('Synthetic environment required');
const base=process.env.BASE_URL||'http://127.0.0.1:3012';if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local fixture required');
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let passed=0;const findings=[];
try{for(const locale of ['tr','en'])for(const theme of ['dark','light','sepia']){
 const c=await b.newContext({viewport:{width:390,height:850}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(theme=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme,fontSize:'xl',highContrast:true,reducedMotion:true}));},theme);
 await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await c.route('**/rest/v1/**',r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));await c.route('**/auth/v1/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));
 const p=await c.newPage();for(const path of ['/profile','/fixture-profile']){
  await p.goto(base+path,{waitUntil:'domcontentloaded',timeout:90000});await p.locator('.ef-profile-hero h1').waitFor();
  await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const violations=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(x=>({id:x.id,nodes:x.nodes.slice(0,4).map(n=>n.target)}));});
  if(violations.length)findings.push({locale,theme,path,violations});else passed++;
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 }await c.close();
}}finally{await b.close();}
 console.log(JSON.stringify({passed,findings}));if(findings.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
