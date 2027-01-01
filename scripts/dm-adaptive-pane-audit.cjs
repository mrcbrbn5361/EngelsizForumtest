/** Synthetic local Preview only: read-only conversation list and keyboard pane transitions. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',output=process.env.AUDIT_OUTPUT||'/tmp/ef-dm-adaptive-pane.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let writes=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en']))for(const theme of (process.env.AUDIT_THEME?[process.env.AUDIT_THEME]:['dark','light','sepia']))for(const fontSize of (process.env.AUDIT_FONT?[process.env.AUDIT_FONT]:['md','xl'])){
 const c=await b.newContext({viewport:{width:768,height:850},locale:locale==='en'?'en-US':'tr-TR'}),prefs={theme,fontSize,highContrast:fontSize==='xl'};
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p))},prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD'].includes(req.method()))writes++;return r.fulfill({status:401,body:'{}'})}if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 const main=p.locator('.msp-page'),list=main.locator('.msp-listpane'),chat=main.locator('.msp-chatpane'),alice=main.getByRole('button',{name:/Synthetic Alice/}),back=main.locator('.msp-back'),rec=(name,extra={})=>rows.push({locale,theme,fontSize,name,...extra});
 try{
 await p.goto(base+'/messages',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.__efDmFixture);await p.waitForFunction(prefs=>document.documentElement.dataset.fontSize===prefs.fontSize&&document.documentElement.dataset.theme===prefs.theme,prefs);
 for(const width of [320,390,768,850,899,900,960,1024,1366,1920]){
  await p.setViewportSize({width,height:850});await p.waitForTimeout(80);
  // Return to list via actual back action on compact view before each new selection.
  if(width<900&&await back.isVisible())await back.click();
  await alice.waitFor();const names=await list.locator('.msp-conversation-details strong').evaluateAll(es=>es.map(e=>({text:e.textContent,overflow:e.scrollWidth-e.clientWidth,client:e.clientWidth})));assert(names.length>=2);assert(names.every(n=>n.overflow<=1),JSON.stringify(names));
  const search=list.getByRole('searchbox',{name:locale==='tr'?'Sohbet ara':'Search chats',exact:true});assert.equal(await search.getAttribute('placeholder'),locale==='tr'?'Sohbet ara':'Search chats');const fits=await search.evaluate(e=>{const s=getComputedStyle(e),ctx=document.createElement('canvas').getContext('2d');ctx.font=s.font;return ctx.measureText(e.placeholder).width<=e.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)+1});assert(fits,'search prompt clipped at '+width);
  assert.equal(await list.isVisible(),true);if(width<900)assert.equal(await chat.isVisible(),false);
  if(process.env.AUDIT_SCREENSHOTS&&width===768&&fontSize==='xl'&&theme==='dark'){const footer=await p.evaluate(()=>{const f=document.querySelector('footer'),r=f.getBoundingClientRect();return {mode:'list',root:document.scrollingElement.scrollHeight,footerBottom:r.bottom+scrollY,viewport:innerHeight,gap:document.scrollingElement.scrollHeight-r.bottom-scrollY}});console.log(JSON.stringify({locale,footer}));await p.screenshot({path:process.env.AUDIT_SCREENSHOTS+'-'+locale+'-list.png',fullPage:true});}
  await alice.focus();await alice.press('Enter');await main.locator('.msp-history').getByText(/Synthetic history A 24/).waitFor();
  const chatGap=await p.evaluate(()=>{const footer=document.querySelector('footer');return document.scrollingElement.scrollHeight-footer.getBoundingClientRect().bottom-scrollY});assert(chatGap<=2,'unexpected chat footer gap '+chatGap+' at '+width);rec('chat footer boundary',{width,gap:chatGap});
  if(process.env.AUDIT_SCREENSHOTS&&width===768&&fontSize==='xl'&&theme==='dark'){const footer=await p.evaluate(()=>{const f=document.querySelector('footer'),r=f.getBoundingClientRect();return {mode:'chat',root:document.scrollingElement.scrollHeight,footerBottom:r.bottom+scrollY,viewport:innerHeight,gap:document.scrollingElement.scrollHeight-r.bottom-scrollY}});console.log(JSON.stringify({locale,footer}));await p.screenshot({path:process.env.AUDIT_SCREENSHOTS+'-'+locale+'-chat.png',fullPage:true});}
  if(width<900){assert.equal(await list.isVisible(),false);await p.waitForFunction(()=>document.activeElement?.matches('.msp-chat-header h2'));await back.focus();await back.press('Enter');await list.waitFor();await p.waitForFunction(()=>document.activeElement?.matches('.msp-conversation'));assert.equal(await chat.isVisible(),false);}
  else {assert.equal(await list.isVisible(),true);assert.equal(await chat.isVisible(),true);assert.equal(await back.isVisible(),false);}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
  const gap=await p.evaluate(()=>{const footer=document.querySelector('footer');return document.scrollingElement.scrollHeight-footer.getBoundingClientRect().bottom-scrollY});assert(gap<=2,'unexpected footer gap '+gap+' at '+width);rec('pane visibility, names and keyboard',{width,gap});
 }
 await p.setViewportSize({width:768,height:850});if(await back.isVisible())await back.click();await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const ax=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>v.id)});assert.deepEqual(ax,[]);rec('axe list');assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>window.__efDmFixture.writes),0);
 }catch(e){issues.push({locale,theme,fontSize,error:String(e).slice(0,1000),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
}
}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
