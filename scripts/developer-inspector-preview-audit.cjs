/** Local synthetic-only axe and performance audit; no live Google requests. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3049',mode=process.env.RUN_MODE||'preview';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let remoteCalls=0;
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en']){
 const en=locale==='en',ctx=await browser.newContext({viewport:{width:390,height:850}});
 await ctx.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await ctx.addInitScript(()=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));if(!localStorage.getItem('engelsiz_a11y_prefs'))localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark',fontSize:'xl',highContrast:true}));});
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:200,contentType:'application/json',body:'[]'});return u.origin===base?r.continue():r.abort()});
 await ctx.route('**/api/visitor-stats',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
 let fail=true;
 await ctx.route('**/api/pagespeed',r=>{remoteCalls++;if(fail){fail=false;return r.fulfill({status:500,contentType:'application/json',body:'{"error":"synthetic"}'});}return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({lighthouseResult:{audits:{'largest-contentful-paint':{displayValue:'2.1 s'},'total-blocking-time':{displayValue:'120 ms'}},categories:{performance:{score:.91}}}})});});
 const p=await ctx.newPage();p.setDefaultTimeout(30000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const record=(name,detail={})=>rows.push({locale,name,...detail});
 const trigger=p.locator('.ef-inspector-trigger'),panel=p.locator('#ef-inspector-panel');
 try{
 await p.goto(base+'/',{waitUntil:'domcontentloaded'});assert.equal(await trigger.count(),0);record('debug opt-in hidden');
 await p.goto(base+'/?a11y-debug',{waitUntil:'domcontentloaded'});await trigger.waitFor();await trigger.click();await panel.waitFor();
 assert(await panel.getByText(en?'No scan has been run yet.':'Henüz tarama yapılmadı.',{exact:true}).isVisible());record('no false clean result before scan');
 // Deliberate local DOM defects; no source or live record is changed.
 await p.evaluate(()=>{const root=document.getElementById('main-content'),section=document.createElement('section');section.id='fixture-deliberate-a11y-defect';const button=document.createElement('button');button.id='fixture-unnamed-button';button.style.cssText='display:block;width:48px;height:48px';section.append(button);const image=document.createElement('img');image.id='fixture-missing-alt';image.width=24;image.height=24;image.src='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"></svg>';section.append(image);root.prepend(section);});
 await panel.getByRole('button',{name:en?'Scan accessibility':'Erişilebilirliği tara',exact:true}).click();
 await panel.getByText(en?'Automated violations found.':'Otomatik ihlaller bulundu.',{exact:true}).waitFor();
 assert(await panel.getByRole('heading',{name:/button-name/}).count());assert(await panel.getByRole('heading',{name:/image-alt/}).count());
 assert(await panel.locator('code').filter({hasText:'#fixture-unnamed-button'}).count());assert(await panel.locator('code').filter({hasText:'#fixture-missing-alt'}).count());record('real axe finds deliberate defects');
 await p.evaluate(()=>document.getElementById('fixture-deliberate-a11y-defect')?.remove());
 await panel.getByRole('button',{name:en?'Scan accessibility':'Erişilebilirliği tara',exact:true}).click();
 await p.waitForFunction(()=>document.querySelector('#ef-inspector-panel .ef-inspector-result')&&!document.querySelector('#ef-inspector-panel').innerText.includes('#fixture-unnamed-button'));
 assert.equal(await panel.locator('code').filter({hasText:'#fixture-unnamed-button'}).count(),0);record('rescan clears stale node');
 await panel.getByRole('button',{name:en?'Measure local performance':'Yerel performansı ölç',exact:true}).click();
 const local=panel.getByRole('term').filter({hasText:'FCP'});assert.equal(await local.count(),1);assert.equal(await panel.getByRole('term').filter({hasText:'TBT'}).count(),0);record('local performance without invented Lighthouse');
 if(mode==='preview'){assert.equal(await panel.getByRole('button',{name:en?'Analyse public homepage':'Genel ana sayfayı analiz et'}).count(),0);assert.equal(remoteCalls,0);record('preview remote locked');}
 else {
  const analyse=panel.getByRole('button',{name:en?'Analyse public homepage':'Genel ana sayfayı analiz et'});
  await analyse.click();await panel.getByRole('alert').filter({hasText:en?'The PageSpeed report could not be retrieved.':'PageSpeed raporu alınamadı.'}).waitFor();
  await analyse.click();await panel.getByText('2.1 s',{exact:true}).waitFor();assert(await panel.getByText('120 ms',{exact:true}).count());assert(await panel.getByText('91',{exact:true}).count());record('intercepted remote failure and retry');
 }
 for(const [w,h] of [[320,640],[390,850],[768,900],[1366,768],[1920,1080],[667,375]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(50);
  const g=await panel.evaluate(el=>{const r=el.getBoundingClientRect(),body=el.querySelector('.ef-inspector-body');return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,scroll:body.scrollWidth,width:body.clientWidth,height:body.clientHeight}});
  if(g.x<-.5||g.y<-.5||g.right>w+1||g.bottom>h+1||g.scroll>g.width+2||g.height<48)issues.push({locale,w,h,g});else record('responsive XL panel',{w,h});
 }
 await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const findings=await p.evaluate(async()=>{const r=await window.axe.run('#ef-inspector-panel',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));});
 if(findings.length)issues.push({locale,findings});else record('inspector own axe scan');
 await panel.locator('.ef-inspector-header button').focus();await p.keyboard.press('Escape');await panel.waitFor({state:'hidden'});assert(await trigger.evaluate(el=>el===document.activeElement));record('keyboard close restores focus');
 await trigger.click();await panel.waitFor();await p.evaluate(()=>history.pushState(null,'','/'));await trigger.waitFor({state:'hidden'});record('query navigation hides debugger');
 assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,error:e.stack,errors});}finally{await ctx.close();}
 }}finally{await browser.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v282-inspector.json',JSON.stringify({rows,issues,remoteCalls},null,2));}
 console.log(JSON.stringify({checks:rows.length,issues,remoteCalls}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
