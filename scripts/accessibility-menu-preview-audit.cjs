/** Local synthetic preview audit only; no live account, database or service calls. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3048';
const dbUrl=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='))?.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'');
assert.equal(new URL(dbUrl).hostname,'synthetic.supabase.invalid');
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):/);
const widths=[[320,640],[390,850],[768,900],[1366,768],[1920,1080],[667,375]];
const rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en']){
 const en=locale==='en',c=await b.newContext({viewport:{width:390,height:850},colorScheme:'light'});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await c.addInitScript(()=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})); if(!localStorage.getItem('engelsiz_a11y_prefs'))localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark',fontSize:'md',showReadingPresence:false}));}catch{};Object.defineProperty(window,'speechSynthesis',{value:{speak(){},cancel(){},getVoices(){return[]}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:200,contentType:'application/json',body:'[]'});return u.origin===base?r.continue():r.abort()});
 const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(20000);
 const trigger=p.locator('[aria-controls="accessibility-menu-panel"]'),dialog=p.locator('#accessibility-menu-panel');
 const record=(name,details={})=>rows.push({locale,name,...details});
 const getBtn=(label)=>dialog.getByRole('button',{name:label,exact:true});
 const getSwitch=(label)=>dialog.getByRole('switch',{name:label,exact:true});
 const stored=key=>p.evaluate(k=>JSON.parse(localStorage.getItem('engelsiz_a11y_prefs'))[k],key);
 const waitPref=(key,value)=>p.waitForFunction(([k,v])=>JSON.parse(localStorage.getItem('engelsiz_a11y_prefs')||'{}')[k]===v,[key,value]);
 try{
 await p.goto(base+'/accessibility-settings',{waitUntil:'domcontentloaded'});await trigger.waitFor();await p.waitForFunction(()=>document.querySelector('main .ef-a11y-sync')?.textContent.includes(document.documentElement.lang==='en'?'Saved on this device':'Bu cihazda saklanır'));
 await trigger.focus();await p.keyboard.press('Alt+a');await dialog.waitFor();assert.equal(await trigger.getAttribute('aria-expanded'),'true');record('Alt+A opens modal');
 await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const groups=dialog.locator('.ef-a11y-options');
 const themes=groups.nth(0),sizes=groups.nth(1),filters=groups.nth(2),fonts=groups.nth(3);
 assert.equal(await groups.count(),4);assert.equal(await themes.getByRole('button').count(),4);assert.equal(await sizes.getByRole('button').count(),4);assert.equal(await filters.getByRole('button').count(),5);assert.equal(await fonts.getByRole('button').count(),3);assert.equal(await dialog.getByRole('switch').count(),9);
 assert.equal(await dialog.locator('.ef-a11y-font-sample').count(),3);record('all controls and font samples');
 const hc=getSwitch(en?'High Contrast':'Yüksek Kontrast');
 for(const [i,theme] of ['dark','light','sepia'].entries()){
  await themes.getByRole('button').nth(i).click();await waitPref('theme',theme);
  for(const contrast of [false,true]){
   if((await hc.getAttribute('aria-checked'))!==String(contrast))await hc.click();
   await waitPref('highContrast',contrast);
   await sizes.getByRole('button').nth(3).click();await waitPref('fontSize','xl');
   for(const [w,h] of widths){
    await p.setViewportSize({width:w,height:h});await p.waitForTimeout(50);
    const geometry=await p.evaluate(()=>{const dlg=document.querySelector('#accessibility-menu-panel'),r=dlg.getBoundingClientRect(),body=dlg.querySelector('.ef-a11y-body'),footer=dlg.querySelector('.ef-a11y-menu-footer').getBoundingClientRect();const small=[...dlg.querySelectorAll('button:not(:disabled),a[href]')].filter(el=>el.getClientRects().length).map(el=>({name:el.getAttribute('aria-label')||el.textContent.trim(),w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height})).filter(x=>x.h<43.5||x.w<43.5);return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,bodyWidth:body.clientWidth,bodyScroll:body.scrollWidth,bodyHeight:body.clientHeight,footerBottom:footer.bottom,small,viewport:{w:innerWidth,h:innerHeight}}});
    const bad=geometry.x<-.5||geometry.y<-.5||geometry.right>w+1||geometry.bottom>h+1||geometry.footerBottom>h+1||geometry.bodyScroll>geometry.bodyWidth+2||geometry.bodyHeight<48||geometry.small.length;
    if(bad)issues.push({locale,theme,contrast,w,h,geometry});else record('responsive XL control layout',{theme,contrast,w,h});
   }
   await p.setViewportSize({width:390,height:850});
   const axe=await p.evaluate(async()=>{const report=await window.axe.run('#accessibility-menu-panel',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return report.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
   if(axe.length)issues.push({locale,theme,contrast,axe});else record('modal axe scan',{theme,contrast});
  }
 }
 await p.setViewportSize({width:390,height:850});
 await hc.click();await waitPref('highContrast',false);
 await themes.getByRole('button').nth(3).click();await waitPref('theme','system');await p.waitForFunction(()=>document.documentElement.dataset.theme==='light');await p.emulateMedia({colorScheme:'dark'});await p.waitForFunction(()=>document.documentElement.dataset.theme==='dark');record('system theme follows OS');
 for(const [i,size] of ['sm','md','lg','xl'].entries()){await sizes.getByRole('button').nth(i).click();await waitPref('fontSize',size);assert.equal(await p.locator('html').getAttribute('data-font-size'),size);record('text size',{size});}
 for(const [i,font] of ['default','lexend','opendyslexic'].entries()){await fonts.getByRole('button').nth(i).click();await waitPref('readingFont',font);assert.equal(await p.locator('html').getAttribute('data-reading-font'),font);record('reading font',{font});}
 for(const [i,filter] of ['none','protanopia','deuteranopia','tritanopia','achromatopsia'].entries()){await filters.getByRole('button').nth(i).click();await waitPref('colorBlindness',filter);if(filter!=='none')await p.waitForSelector('html.'+filter);record('colour filter',{filter});}
 await filters.getByRole('button').first().click();await waitPref('colorBlindness','none');
 const toggleKeys=['highContrast','audioGuide','largeCursor','dyslexicFont','readingRuler','bionicReading','focusMode','visualAlerts','reducedMotion'];
 const toggles=dialog.getByRole('switch');for(const [i,key] of toggleKeys.entries()){
  const btn=toggles.nth(i);if((await btn.getAttribute('aria-checked'))==='true'){await btn.click();await waitPref(key,false);}
  await btn.click();await waitPref(key,true);assert.equal(await btn.getAttribute('aria-checked'),'true');
  if(key==='visualAlerts'){await dialog.getByRole('button',{name:en?'Try a visual notification':'Görsel bildirimi dene',exact:true}).click();assert.equal(await dialog.locator('.ef-accessibility-panel').getAttribute('data-notification-demo'),'true');await dialog.locator('.ef-a11y-demo-status').getByText(en?'Sample notification: the border is highlighted.':'Örnek bildirim: çerçeve vurgulandı.').waitFor();await p.waitForFunction(()=>document.querySelector('.ef-accessibility-panel').dataset.notificationDemo==='false');record('visible opt-in demo');}
  await btn.click();await waitPref(key,false);record('switch on/off',{key});
 }
 const quick=dialog.locator('.ef-quick-bar-panel');
 const profileNames=en?['Vision Support','Hearing Support','Cognitive Support','Motor Support']:['Görme Desteği','İşitme Desteği','Bilişsel Destek','Motor Desteği'];
 const profileChoices=quick.locator('.ef-profile-choice');assert.equal(await profileChoices.count(),5);
 for(let i=1;i<5;i++){await profileChoices.nth(i).click();await p.waitForFunction(i=>document.querySelectorAll('#accessibility-menu-panel .ef-profile-choice')[i]?.getAttribute('aria-pressed')==='true',i);record('quick profile',{i});}
 assert.equal(await profileChoices.nth(1).getAttribute('aria-pressed'),'true');assert.equal(await profileChoices.nth(2).getAttribute('aria-pressed'),'true');record('combined profiles');
 await profileChoices.first().click();await waitPref('fontSize','md');assert.equal(await stored('theme'),'system');assert.equal(await stored('showReadingPresence'),false);record('standard preserves privacy and theme');
 const reset=dialog.locator('.ef-a11y-menu-actions button').first(),close=dialog.locator('.ef-a11y-menu-actions button').last(),footer=dialog.locator('.ef-a11y-menu-footer a');
 await reset.click();await waitPref('theme','dark');assert.equal(await stored('showReadingPresence'),false);record('reset preserves privacy');
 await reset.focus();await p.keyboard.press('Shift+Tab');assert(await footer.evaluate(e=>e===document.activeElement));await p.keyboard.press('Tab');assert(await reset.evaluate(e=>e===document.activeElement));record('keyboard focus containment');
 await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>e===document.activeElement));record('Escape restores focus');
 await p.keyboard.press('Control+Alt+a');assert.equal(await dialog.isVisible(),false);record('unrelated modifier ignored');
 await trigger.click();await dialog.waitFor();await close.click();await dialog.waitFor({state:'hidden'});record('close button');
 await trigger.click();await dialog.waitFor();await footer.click();await dialog.waitFor({state:'hidden'});assert.equal(new URL(p.url()).pathname,'/accessibility-settings');record('settings link closes modal');
 await trigger.click();await dialog.waitFor();await p.keyboard.press('Alt+h');await p.waitForURL(u=>u.pathname==='/');await dialog.waitFor({state:'hidden'});record('navigation shortcut closes modal');
 assert.deepEqual(errs,[]);
 }catch(e){issues.push({locale,error:e.stack,errors:errs});}finally{await c.close();}
 }}finally{await b.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v28-menu.json',JSON.stringify({rows,issues},null,2));}
 console.log(JSON.stringify({checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
