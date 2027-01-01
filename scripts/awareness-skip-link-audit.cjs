/** On an awareness day, mouse and keyboard users can bypass the card without dismissing it. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',output=process.env.AUDIT_OUTPUT||'/tmp/ef-awareness-skip.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let writes=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en']))for(const theme of (process.env.AUDIT_THEME?[process.env.AUDIT_THEME]:['dark','light','sepia']))for(const fontSize of (process.env.AUDIT_FONT?[process.env.AUDIT_FONT]:['md','xl'])){
 const c=await b.newContext({viewport:{width:390,height:850},locale:locale==='en'?'en-US':'tr-TR'}),prefs={theme,fontSize,highContrast:fontSize==='xl'};
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p))},prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD'].includes(req.method()))writes++;return r.fulfill({status:401,body:'{}'})}if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 try{await p.clock.install({time:new Date('2027-01-04T12:00:00Z')});await p.goto(base+'/',{waitUntil:'domcontentloaded'});await p.waitForFunction(prefs=>document.documentElement.dataset.fontSize===prefs.fontSize&&document.documentElement.dataset.theme===prefs.theme,prefs);
 const skip=p.getByRole('link',{name:locale==='tr'?'Sayfa içeriğine geç':'Skip to page content',exact:true});
 await skip.waitFor();assert.equal(await skip.count(),1);
 for(const width of [320,390,768,960,1366,1920]){
  await p.setViewportSize({width,height:850});await p.evaluate(()=>window.scrollTo(0,0));await skip.focus();await skip.press('Enter');
  await p.waitForFunction(()=>document.activeElement?.id==='main-content');const g=await p.evaluate(()=>{const main=document.getElementById('main-content'),header=document.querySelector('.ef-global-nav'),m=main.getBoundingClientRect(),h=header?.getBoundingClientRect();return{mainY:m.top,headerBottom:h?.bottom??0,scrollY,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}});assert(g.scrollY>0);assert(g.mainY>=Math.max(0,g.headerBottom)-2,JSON.stringify(g));assert.equal(g.overflow,0);assert.equal(await p.locator('[data-observance-id=braille]').count(),1);rows.push({locale,theme,fontSize,width,name:'skip to content',...g});
 }
 // Only one skip link for simultaneous cards, ordinary days contain no awareness skip.
 await p.clock.setSystemTime(new Date('2027-05-16T12:00:00Z'));await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await p.waitForFunction(()=>document.querySelectorAll('[data-observance-id]').length===2);assert.equal(await skip.count(),1);
 await p.clock.setSystemTime(new Date('2027-01-01T12:00:00Z'));await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await skip.waitFor({state:'detached'});rows.push({locale,theme,fontSize,name:'overlap and ordinary day'});assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,theme,fontSize,error:String(e).slice(0,1000),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
}
}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
