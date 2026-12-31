const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3017',axe=require.resolve('axe-core/axe.min.js');
if(!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base))throw Error('Local preview required');
const routes=process.argv.slice(2).length?process.argv.slice(2):['/','/discussions','/hesaplama','/accessibility-settings','/webmcp','/developers','/help','/login','/register'];
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let checks=0;const findings=[];
try{for(const locale of ['tr','en'])for(const theme of ['dark','light','sepia']){
 const c=await browser.newContext({viewport:{width:1366,height:900}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(t=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:t}));},theme);
 const p=await c.newPage();for(const path of routes){
  await p.goto(base+path,{waitUntil:'domcontentloaded',timeout:50000});await p.waitForSelector('html[data-theme="'+theme+'"]');await p.addScriptTag({path:axe});await p.waitForTimeout(300);
  for(const width of [390,1366]){
   await p.setViewportSize({width,height:900});const result=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'rule',values:['color-contrast']},exclude:[['nextjs-portal']]});return r.violations.flatMap(v=>v.nodes.map(n=>({target:n.target,summary:n.failureSummary})))});
   checks++;if(result.length)findings.push({path,locale,theme,width,result});
  }
 }
 await c.close();
}}finally{await browser.close()}console.log(JSON.stringify({checks,findings},null,2));if(findings.length)process.exit(1)})().catch(e=>{console.error(e);process.exit(1)});
