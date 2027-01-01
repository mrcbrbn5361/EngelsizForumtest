/** Local synthetic read-only audit of all MCP workspace tabs at eight widths. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3054';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const directory={status:'success',categories:[{id:'accessibility',name:'Erişilebilirlik'}],servers:[{id:'fixture-long',name:'Synthetic server with a long label '+ 'sample '.repeat(8),description:'Synthetic capability '+ 'sample '.repeat(20),category:'accessibility',agentTypes:['ide'],protocol:'sse',endpointUrl:'https://example.invalid/mcp/'+'sample'.repeat(20),tools:[{name:'fixture_tool_long_name_'+ 'sample'.repeat(12),description:'Mock only'}]}]};
const rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let liveCalls=0;
try{for(const locale of ['tr','en'])for(const theme of ['dark','light','sepia'])for(const high of [false,true]){
 const c=await b.newContext({viewport:{width:390,height:850}});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));},{theme,highContrast:high,fontSize:high?'xl':'md'});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:200,contentType:'application/json',body:'[]'});return u.origin===base?r.continue():r.abort()});await c.route('**/api/mcp-directory?**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(directory)}));await c.route('**/api/mcp',r=>{liveCalls++;return r.fulfill({status:403,body:'{}'})});
 const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(15000);
 try{
 await p.goto(base+'/webmcp',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.WebMCP?.getRegisteredTools?.().length===31);await p.waitForFunction(p=>document.documentElement.dataset.fontSize===p,high?'xl':'md');await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const tabs=p.locator('.ef-mcp-tabs button');assert.equal(await tabs.count(),6);
 for(let i=0;i<6;i++){
  await tabs.nth(i).click();const tab=await tabs.nth(i).innerText();assert.equal(await tabs.nth(i).getAttribute('aria-pressed'),'true');if(i===1)await p.locator('.ef-mcp-directory>li').first().waitFor();
  for(const width of [320,390,768,960,1024,1250,1366,1920]){
   await p.setViewportSize({width,height:850});await p.waitForTimeout(40);
   const m=await p.evaluate(()=>{const main=document.getElementById('main-content'),nav=document.querySelector('.ef-mcp-tabs'),vw=document.documentElement.clientWidth;const bad=[...nav.querySelectorAll('button')].filter(el=>el.scrollWidth>el.clientWidth+2||el.getBoundingClientRect().height<43.5||el.getBoundingClientRect().width<43.5).map(el=>({label:el.textContent.trim(),scroll:el.scrollWidth,w:el.clientWidth}));return {overflow:Math.max(document.documentElement.scrollWidth-vw,main.scrollWidth-main.clientWidth),navOverflow:nav.scrollWidth-nav.clientWidth,bad};});
   if(m.overflow>2||m.navOverflow>2||m.bad.length)issues.push({locale,theme,high,tab,width,m});else rows.push({locale,theme,high,tab,width});
  }
  await p.setViewportSize({width:390,height:850});const axe=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}));});
  if(axe.length)issues.push({locale,theme,high,tab,axe});else rows.push({locale,theme,high,tab,axe:true});
 }
 assert.deepEqual(errs,[]);
 }catch(e){issues.push({locale,theme,high,error:e.message,errors:errs});}finally{await c.close();}
 }}finally{await b.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v29b-tabs.json',JSON.stringify({rows,issues,liveCalls},null,2));}
 console.log(JSON.stringify({checks:rows.length,issues,liveCalls}));if(issues.length||liveCalls)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
