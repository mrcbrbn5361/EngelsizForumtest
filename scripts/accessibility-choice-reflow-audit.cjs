/** Actual page and navbar accessibility choices, synthetic local preview only. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',output=process.env.AUDIT_OUTPUT||'/tmp/ef-a11y-choice-reflow.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let writes=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en']))for(const theme of (process.env.AUDIT_THEME?[process.env.AUDIT_THEME]:['dark','light','sepia']))for(const fontSize of (process.env.AUDIT_FONT?[process.env.AUDIT_FONT]:['md','xl'])){
 const c=await b.newContext({viewport:{width:390,height:850},locale:locale==='en'?'en-US':'tr-TR'}),prefs={theme,fontSize,highContrast:fontSize==='xl'};
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));Object.defineProperty(window,'speechSynthesis',{value:{speak(){},cancel(){},getVoices(){return[]}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}},prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD'].includes(req.method()))writes++;return r.fulfill({status:401,body:'{}'})}if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 const rec=(name,extra={})=>rows.push({locale,theme,fontSize,name,...extra});
 const inspect=async(scope,label)=>{
  const groups=scope.locator('.ef-a11y-options');await groups.nth(3).waitFor({state:'visible'});assert(await groups.count()>=4);
  for(const width of [320,390,420,480,768,960,1366,1920]){
   await p.setViewportSize({width,height:850});
   const invalid=await groups.locator('button').evaluateAll(es=>{const issues=[];for(const e of es){const r=e.getBoundingClientRect();if(r.width<43.5||r.height<43.5)issues.push({name:e.getAttribute('aria-label'),reason:'target size'});const label=e.querySelector(':scope>span');if(!label)continue;const walker=document.createTreeWalker(label,NodeFilter.SHOW_TEXT);for(let n=walker.nextNode();n;n=walker.nextNode()){for(const w of n.textContent.matchAll(/\S+/g)){const range=document.createRange();range.setStart(n,w.index);range.setEnd(n,w.index+w[0].length);const rr=[...range.getClientRects()].filter(x=>x.width>0&&x.height>0);if(rr.some(x=>x.left<r.left-2||x.right>r.right+2)||new Set(rr.map(x=>Math.round(x.top))).size>1)issues.push({name:e.getAttribute('aria-label'),word:w[0]})}}}return issues});
   if(invalid.length)issues.push({locale,theme,fontSize,label,width,invalid});else rec('readable choice labels',{label,width});
  }
  // Selected control adds an icon; verify both long labels remain readable and state is applied locally.
  await p.setViewportSize({width:320,height:850});const filters=groups.nth(2);
  for(const i of [2,4,0]){const btn=filters.getByRole('button').nth(i);await btn.click();await p.waitForFunction(([name,index])=>{const root=document.querySelector(name),g=root?.querySelectorAll('.ef-a11y-options')[2];return g?.querySelectorAll('button')[index]?.getAttribute('aria-pressed')==='true'},[label==='modal'?'#accessibility-menu-panel':'#main-content',i]);assert.equal(await btn.getAttribute('aria-pressed'),'true');assert(await btn.evaluate(e=>{const r=e.getBoundingClientRect(),n=e.querySelector(':scope>span')?.firstChild;if(!n||n.nodeType!==Node.TEXT_NODE)return false;for(const w of n.textContent.matchAll(/\S+/g)){const range=document.createRange();range.setStart(n,w.index);range.setEnd(n,w.index+w[0].length);const rr=[...range.getClientRects()].filter(x=>x.width>0);if(new Set(rr.map(x=>Math.round(x.top))).size>1||rr.some(x=>x.left<r.left-2||x.right>r.right+2))return false;}return true}),'selected label split');rec('local selection',{label,index:i});}
 };
 try{await p.goto(base+'/accessibility-settings',{waitUntil:'domcontentloaded'});await p.waitForFunction(prefs=>document.documentElement.dataset.fontSize===prefs.fontSize&&document.documentElement.dataset.theme===prefs.theme,prefs);
 await inspect(p.locator('#main-content'),'page');
 const trigger=p.locator('[aria-controls="accessibility-menu-panel"]');await trigger.click();const dlg=p.locator('#accessibility-menu-panel');await dlg.waitFor();await inspect(dlg,'modal');
 await p.keyboard.press('Escape');await dlg.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>document.activeElement===e));rec('keyboard focus return');
 assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,theme,fontSize,error:String(e).slice(0,1000),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
}
}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
