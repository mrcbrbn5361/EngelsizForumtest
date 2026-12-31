/** Local synthetic preferences only. Modes: preview (no cloud access) or cloud (mock REST). */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3012',mode=process.env.RUN_MODE||'preview';
if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local fixture required');
const user='00000000-0000-4000-8000-000000000001';
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let passed=0;
try{for(const locale of ['tr','en']){
 const c=await b.newContext({viewport:{width:390,height:850}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await c.addInitScript(()=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'sepia',showReadingPresence:false,fontSize:'md'}));Object.defineProperty(window,'speechSynthesis',{value:{speak(){},cancel(){},getVoices(){return[]}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};});
 let reads=0,writes=[],failNext=false,released=false;let release;const gate=new Promise(resolve=>release=resolve);
 await c.route('**/rest/v1/**',async r=>{
  const req=r.request(),url=new URL(req.url()),p=url.pathname,headers={'content-type':'application/json','access-control-allow-origin':'*'};
  if(p.endsWith('/profiles')&&req.method()==='GET'&&url.searchParams.get('select')==='accessibility_prefs'){reads++;if(mode==='cloud'&&!released){await gate;}return r.fulfill({status:200,headers,body:JSON.stringify([{accessibility_prefs:{theme:'light',fontSize:'lg',showReadingPresence:true}}])});}
  if(p.endsWith('/profiles')&&req.method()==='PATCH'){writes.push(req.postDataJSON());const fail=failNext;failNext=false;return r.fulfill({status:200,headers,body:JSON.stringify(fail?[]:[{id:user}])});}
  return r.fulfill({status:200,headers,body:'[]'});
 });
 await c.route('**/auth/v1/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(base+'/accessibility-settings',{waitUntil:'domcontentloaded',timeout:90000});
 const sync=p.locator('main .ef-a11y-sync').first(),main=p.locator('main'),quick=main.locator('.ef-quick-bar-panel');
 await sync.waitFor({timeout:30000});
 const themeButtons=main.locator('.ef-a11y-options').first().getByRole('button');
 if(mode==='cloud'){
  await sync.getByText(locale==='en'?'Loading account preferences…':'Hesap tercihleri yükleniyor…').waitFor();
  await themeButtons.first().click();assert.equal(writes.length,0);released=true;release();
  await sync.getByText(locale==='en'?'Synced with your account.':'Hesapla eşitlendi.').waitFor({timeout:30000});
  await p.waitForFunction(()=>document.documentElement.dataset.theme==='dark');assert.equal(writes.length,1);assert.equal(writes[0].accessibility_prefs.theme,'dark');assert.equal(writes[0].accessibility_prefs.showReadingPresence,false);passed+=3;
  failNext=true;await main.getByRole('switch',{name:locale==='en'?'High Contrast':'Yüksek Kontrast',exact:true}).click();
  await sync.getByText(locale==='en'?'Preferences are applied here, but account sync could not finish.':'Tercihler cihazda uygulanıyor; hesap eşitlemesi tamamlanamadı.').waitFor({timeout:30000});
  assert(await p.evaluate(()=>document.documentElement.classList.contains('high-contrast')));await sync.getByRole('button',{name:locale==='en'?'Retry sync':'Eşitlemeyi tekrar dene'}).click();
  await sync.getByText(locale==='en'?'Synced with your account.':'Hesapla eşitlendi.').waitFor({timeout:30000});assert(writes.length>=3);assert.equal(writes.at(-1).accessibility_prefs.highContrast,true);passed+=3;
 }else{
  await sync.getByText(locale==='en'?'Saved on this device.':'Bu cihazda saklanır.').waitFor();
  await p.waitForFunction(()=>document.documentElement.dataset.theme==='sepia'&&document.querySelector('main .ef-a11y-options button:nth-child(3)')?.getAttribute('aria-pressed')==='true');
  await quick.getByRole('button',{name:locale==='en'?'Vision Support':'Görme Desteği',exact:true}).click();
  await p.waitForFunction(()=>document.documentElement.dataset.fontSize==='xl'&&document.documentElement.classList.contains('high-contrast')).catch(async e=>{console.log(await p.evaluate(()=>({font:document.documentElement.dataset.fontSize,classes:document.documentElement.className,stored:localStorage.getItem('engelsiz_a11y_prefs')})),errs);throw e});passed++;
  await quick.getByRole('button',{name:locale==='en'?'Hearing Support':'İşitme Desteği',exact:true}).click();
  assert.equal(await quick.getByRole('button',{name:locale==='en'?'Vision Support':'Görme Desteği',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await quick.getByRole('button',{name:locale==='en'?'Hearing Support':'İşitme Desteği',exact:true}).getAttribute('aria-pressed'),'true');passed++;
  await quick.getByRole('button',{name:locale==='en'?'Standard':'Standart',exact:true}).click();await p.waitForFunction(()=>document.documentElement.dataset.fontSize==='md');
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),'sepia');assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('engelsiz_a11y_prefs')).showReadingPresence),false);passed+=2;
  assert.equal(reads,0);assert.equal(writes.length,0);passed++;
 }
 for(const w of [320,390,768,1366]){await p.setViewportSize({width:w,height:850});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));passed++;}
 assert.deepEqual(errs,[]);await c.close();
}}finally{await b.close();}console.log(JSON.stringify({mode,passed}));})().catch(e=>{console.error(e);process.exit(1)});
