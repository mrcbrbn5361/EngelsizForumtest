/** Local design preview only: checks the global entry, modal and local sample replies. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3010';
if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local preview required');
const dbLine=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));assert.equal(new URL(dbLine.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let passed=0;
 try{for(const locale of ['tr','en'])for(const theme of ['dark','light','sepia']){
   const c=await b.newContext({viewport:{width:1366,height:900}});
   await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
   await c.addInitScript(theme=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme,fontSize:'xl',highContrast:true,reducedMotion:true}));},theme);
   await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic session"}'});return u.origin===base?r.continue():r.abort();});
   let external=0;await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,body:'{}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});return r.continue()});await c.route('**/api/copilot',r=>{external++;return r.fulfill({status:403,body:'{"error":"No external AI calls in fixture"}'});});await c.route('**/api/yeterly/tts',r=>{external++;return r.fulfill({status:403,body:'{}'});});
   const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'/help',{waitUntil:'networkidle',timeout:90000});
   await p.waitForSelector('html[data-font-size="xl"]',{timeout:15000});
   const desktop=p.getByRole('button',{name:locale==='en'?'AI assistant':'AI Asistan',exact:true});
   const hamburger=p.getByRole('button',{name:locale==='en'?'Navigation menu':'Gezinme menüsü',exact:true});
   const panel=p.getByRole('dialog',{name:locale==='en'?'EngelsizAI chat assistant':'EngelsizAI sohbet asistanı',exact:true});
   await desktop.click();await panel.waitFor();assert(await panel.getByRole('log').count());assert(await p.evaluate(()=>document.activeElement?.closest('dialog[open]')!==null));
   await panel.getByRole('button',{name:locale==='en'?'How do I start a discussion?':'Forumda nasıl konu açarım?',exact:true}).click();
   assert(await panel.getByText(locale==='en'?'This sample reply demonstrates the interface only.':'Bu, yalnızca arayüzü denemeniz için örnek yanıttır.',{exact:false}).count()>0);
   await p.keyboard.press('Escape');await panel.waitFor({state:'hidden'});assert(await desktop.evaluate(e=>document.activeElement===e));passed+=3;
   for(const size of [[320,480],[390,720],[768,768],[960,740]]){
    await p.setViewportSize({width:size[0],height:size[1]});
    if(size[0]<=900){assert(!(await desktop.isVisible()));await hamburger.click();await p.getByRole('button',{name:locale==='en'?'Open EngelsizAI assistant':'EngelsizAI asistanını aç'}).click();}
    else await desktop.click();
    await panel.waitFor();if(size[0]===320){await panel.getByRole('button',{name:locale==='en'?'Clear chat':'Sohbeti temizle',exact:true}).click();}const rect=await panel.boundingBox();assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=size[0]+1&&rect.y+rect.height<=size[1]+1);
    const box=panel.locator('input');assert(await box.isVisible());const inputRect=await box.boundingBox();assert(inputRect.y+inputRect.height<=size[1]+1&&inputRect.y>=0);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+2));passed++;
    if(size[0]===390){await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const violations=await p.evaluate(async()=>{const r=await window.axe.run(document.querySelector('#engelsiz-ai-dialog'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)}));});assert.deepEqual(violations,[]);passed++;}
    for(let i=0;i<12;i++){await p.keyboard.press('Tab');const focus=await p.evaluate(()=>({inside:document.activeElement?.closest('dialog[open]')!==null,active:document.activeElement?.outerHTML.slice(0,200)}));assert(focus.inside,JSON.stringify({locale,theme,size,i,focus}));}
    await panel.getByRole('button',{name:locale==='en'?'Close assistant':'Asistanı kapat',exact:true}).click();await panel.waitFor({state:'hidden'});passed++;
   }
   assert.equal(external,0);assert.deepEqual(errors,[]);await c.close();
 }}finally{await b.close();}
 console.log(JSON.stringify({passed}));
})().catch(e=>{console.error(e);process.exit(1)});
