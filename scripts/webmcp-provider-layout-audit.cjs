/** Real local-only browser connection modal and footer boundary across all WebMCP tabs. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',output=process.env.AUDIT_OUTPUT||'/tmp/ef-webmcp-provider-layout.json',baseline=process.env.BASELINE==='1';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const env=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(env.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let writes=0,remoteCalls=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const locale of process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en'])for(const theme of process.env.AUDIT_THEME?[process.env.AUDIT_THEME]:['dark','light','sepia'])for(const fontSize of process.env.AUDIT_FONT?[process.env.AUDIT_FONT]:['md','xl']){
  const en=locale==='en',prefs={theme,fontSize,highContrast:fontSize==='xl'},c=await b.newContext({viewport:{width:390,height:850}});
  await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p))},prefs);
  await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url()),method=req.method();if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD','OPTIONS'].includes(method))writes++;return r.fulfill({status:200,contentType:'application/json',body:'[]'})}if(u.origin!==base)return r.abort();if(u.pathname==='/api/mcp'&&method==='POST'){remoteCalls++;return r.fulfill({status:403,body:'{}'})}if(u.pathname==='/api/mcp-directory')return r.fulfill({status:200,contentType:'application/json',body:'{"status":"success","categories":[],"servers":[]}'});if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method)){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push({url:p.url(),message:e.message}));p.setDefaultTimeout(20000);
  const row=(name,extra={})=>rows.push({locale,theme,fontSize,name,...extra});
  const trigger=p.getByRole('button',{name:en?'WebMCP connection information':'WebMCP bağlantı bilgisi',exact:true});
  const dims=[[320,640],[390,850],[667,375],[768,900],[960,850],[1024,850],[1366,900],[1920,1080]];
  try{
   await p.goto(base+'/webmcp',{waitUntil:'domcontentloaded'});await trigger.waitFor();await p.waitForFunction(()=>window.WebMCP?.getRegisteredTools?.().length===31);await p.waitForFunction(p=>document.documentElement.dataset.theme===p.theme&&document.documentElement.dataset.fontSize===p.fontSize,prefs);
   assert.equal(await trigger.count(),1);
   const tabs=p.locator('.ef-mcp-tabs button');assert.equal(await tabs.count(),6);
   for(let i=0;i<6;i++){const label=await tabs.nth(i).innerText();await tabs.nth(i).click();for(const [width,height] of dims){await p.setViewportSize({width,height});await p.waitForTimeout(45);const g=await trigger.evaluate(e=>{const r=e.getBoundingClientRect(),d=document.documentElement,f=document.querySelector('#site-footer'),y=scrollY;return {width:r.width,height:r.height,inMain:!!e.closest('#main-content'),beforeFooter:!!(e.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING),footerGap:d.scrollHeight-(f.getBoundingClientRect().bottom+y),overflow:d.scrollWidth-d.clientWidth,footerBottom:f.getBoundingClientRect().bottom+y,triggerBottom:r.bottom+y}});if(baseline){row('baseline footer and trigger location',{label,width,height,g});continue}assert(g.inMain&&g.beforeFooter&&g.footerGap<=3&&g.overflow<=2&&g.height>=43.5&&g.width>=43.5,JSON.stringify(g));row('trigger inside page; footer end and target geometry',{label,width,height});if(process.env.AUDIT_SCREENSHOTS&&i===0&&[390,1366].includes(width)){await p.locator('.ef-mcp-header').scrollIntoViewIfNeeded();await p.locator('.ef-mcp-header').screenshot({path:process.env.AUDIT_SCREENSHOTS+'-header-'+locale+'-'+width+'.png'})}}}
   if(!baseline){
    await p.setViewportSize({width:390,height:850});await trigger.focus();await p.keyboard.press('Enter');const dialog=p.getByRole('dialog',{name:en?'Browser tools':'Tarayıcı araçları',exact:true});await dialog.waitFor();await dialog.getByRole('button',{name:en?'Local combined-rate test':'Yerel Balthazard testi',exact:true}).click();const result=dialog.getByRole('region',{name:en?'Actual local test result':'Gerçek yerel test sonucu',exact:true});await result.waitFor();assert.match(await result.innerText(),/"balthazardScore": 57/);row('real local combined-rate calculation, no server invocation');
    for(const [width,height] of dims){await p.setViewportSize({width,height});await p.waitForTimeout(45);const g=await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:innerWidth,h:innerHeight}});assert(g.left>=-1&&g.top>=-1&&g.right<=g.w+1&&g.bottom<=g.h+1,JSON.stringify(g));row('dialog responsive',{width,height});if(process.env.AUDIT_SCREENSHOTS&&[390,1366].includes(width))await dialog.screenshot({path:process.env.AUDIT_SCREENSHOTS+'-dialog-'+locale+'-'+width+'.png'})}
    await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>document.activeElement===e));row('keyboard Escape and restored focus');
    await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const axe=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))});assert.deepEqual(axe,[]);row('axe main workspace');
    await p.goto(base+'/help',{waitUntil:'domcontentloaded'});await trigger.waitFor({state:'hidden'});row('connection action only on correct route');
   }
   assert.deepEqual(errors,[]);
  }catch(e){issues.push({locale,theme,fontSize,error:String(e).slice(0,1500),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes,remoteCalls},null,2))}
 }
}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes,remoteCalls},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes,remoteCalls}));if(issues.length||writes||remoteCalls)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
