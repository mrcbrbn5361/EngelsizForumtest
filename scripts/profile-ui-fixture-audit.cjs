/** Local synthetic own/public profile; all writes disabled; no real credentials. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3012';
if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local fixture required');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let passed=0;
try{for(const locale of ['tr','en'])for(const theme of ['dark','light']){
 const c=await b.newContext({viewport:{width:390,height:850}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(theme=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme,fontSize:'xl',reducedMotion:true}));},theme);
 let mutations=0;await c.route('**/rest/v1/**',r=>{if(!['GET','HEAD','OPTIONS'].includes(r.request().method()))mutations++;return r.fulfill({status:200,contentType:'application/json',body:'[]'});});await c.route('**/auth/v1/**',r=>{if(!['GET','HEAD','OPTIONS'].includes(r.request().method()))mutations++;return r.fulfill({status:403,contentType:'application/json',body:'{}'});});
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/profile',{waitUntil:'networkidle',timeout:90000});
 await p.getByRole('heading',{name:'Synthetic Fixture Member',exact:true}).waitFor({timeout:30000});assert.equal(await p.getByLabel(locale==='en'?'Username':'Kullanıcı adı',{exact:true}).inputValue(),'fixture.member');assert.equal(await p.locator('.ef-profile-hero').getByText(locale==='en'?'Administrator':'Yönetici',{exact:true}).count(),1);passed+=2;
 const bio=p.getByLabel(locale==='en'?'Biography':'Biyografi',{exact:true});await bio.fill('Synthetic unsaved draft');
 assert(await p.getByRole('button',{name:locale==='en'?'Save changes':'Değişiklikleri kaydet',exact:true}).isDisabled());
 assert(await p.getByText(locale==='en'?'Unsaved draft':'Kaydedilmemiş taslak',{exact:true}).count());passed+=2;
 const publicLink=p.getByRole('link',{name:locale==='en'?'Public profile':'Herkese açık profil'});await publicLink.click();await p.getByRole('dialog',{name:locale==='en'?'Unsaved changes':'Kaydedilmemiş değişiklikler'}).waitFor();await p.keyboard.press('Escape');assert.equal(await bio.inputValue(),'Synthetic unsaved draft');passed++;
 const discard=p.getByRole('button',{name:locale==='en'?'Discard edits':'Değişiklikleri geri al',exact:true});await discard.click();const dlg=p.getByRole('dialog',{name:locale==='en'?'Discard changes?':'Değişiklikleri geri al?'});await dlg.getByRole('button',{name:locale==='en'?'Discard changes':'Değişiklikleri geri al',exact:true}).click();assert.equal(await bio.inputValue(),'Synthetic biography');passed++;
 assert(await p.getByRole('button',{name:locale==='en'?'Upload picture':'Fotoğraf yükle',exact:true}).isDisabled());passed++;
 const current=p.getByLabel(locale==='en'?'Current password':'Mevcut şifre',{exact:true});await current.fill('FixturePassword123');await p.getByRole('button',{name:locale==='en'?'Show password':'Şifreyi göster',exact:true}).first().click();assert.equal(await current.getAttribute('type'),'text');await p.getByRole('button',{name:locale==='en'?'Hide password':'Şifreyi gizle',exact:true}).first().click();assert.equal(await current.getAttribute('type'),'password');assert(await p.getByRole('button',{name:locale==='en'?'Change password':'Şifreyi Değiştir',exact:true}).isDisabled());passed+=3;
 for(const width of [320,390,768,1366]){await p.setViewportSize({width,height:850});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));passed++;}
 await p.goto(base+'/fixture-profile',{waitUntil:'networkidle'});await p.getByRole('heading',{name:'Synthetic public profile'}).waitFor();assert(await p.getByRole('button',{name:locale==='en'?'Follow':'Takip et',exact:true}).isDisabled());assert(await p.getByText('Synthetic badge',{exact:true}).count());passed+=2;
 for(const width of [320,390,768,1366]){await p.setViewportSize({width,height:800});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));passed++;}
 assert.equal(mutations,0);assert.deepEqual(errors,[]);await c.close();
}}finally{await b.close();}console.log(JSON.stringify({passed}));})().catch(e=>{console.error(e);process.exit(1);});
