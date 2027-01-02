/** Synthetic local fixture only. It mocks all developer records and never tests live data writes. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3012';
if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local fixture required');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const results=[];
 try{
 for(const locale of ['tr','en']){
  const c=await browser.newContext({viewport:{width:390,height:670}});
  await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
  await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
  let writes=0;
  await c.route('**/api/developer/apps',r=>{
    if(r.request().method()!=='GET')writes++;
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({actorId:r.request().headers()['x-ef-expected-actor'],apps:[{client_id:'fixture-client-id',client_name:'Synthetic development app',description:'Fixture',redirect_uris:['https://example.invalid/callback'],logo_url:'https://example.invalid/logo.png',created_at:'2026-01-01'}]})});
  });
  await c.route('**/api/developer/apps/**',r=>{writes++;return r.fulfill({status:403,body:'Read-only fixture'})});
  await c.route('**/synthetic.supabase.invalid/**',r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/developers',{waitUntil:'domcontentloaded',timeout:90000});
  const start=p.getByRole('button',{name:locale==='en'?'Register app':'Yeni Uygulama Kaydet',exact:true});
  await start.waitFor({timeout:90000});
  const edit=p.getByRole('button',{name:locale==='en'?'Edit':'Düzenle',exact:true});
  await edit.waitFor({timeout:45000});
  for(const size of [[320,480],[390,670],[768,768],[1366,900]]){
   await p.setViewportSize({width:size[0],height:size[1]});
   for(const kind of ['create','edit']){
    const trigger=kind==='create'?start:edit;await trigger.click();
    const dialog=p.locator('.ef-developer-modal[open]');await dialog.waitFor();
    const bounds=await dialog.boundingBox();assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=size[0]+1&&bounds.y+bounds.height<=size[1]+1,'Modal off-screen');
    const label=locale==='en'?'Application name *':'Uygulama Adı *';
    const field=dialog.getByLabel(label,{exact:true});assert.equal(await field.count(),1);
    await field.fill('Synthetic draft');
    assert(await dialog.locator('button[type="submit"]').isDisabled(),'Preview write button enabled');
    assert.equal(await dialog.getByLabel(locale==='en'?'Logo URL (optional)':'Logo URL (İsteğe bağlı)',{exact:true}).count(),1);
    await p.keyboard.press('Shift+Tab');assert(await p.evaluate(()=>document.activeElement?.closest('dialog[open]')!==null));
    for(let i=0;i<12;i++){await p.keyboard.press('Tab');assert(await p.evaluate(()=>document.activeElement?.closest('dialog[open]')!==null));}
    await p.keyboard.press('Escape');assert.equal(await dialog.count(),0);
    assert(await trigger.evaluate(e=>e===document.activeElement),'Focus did not return to trigger');
    results.push({locale,size,kind});
   }
  }
  assert.equal(writes,0);assert.deepEqual(errors,[]);
  assert(await p.getByRole('button',{name:locale==='en'?'Rotate secret':'Anahtarı yenile'}).isDisabled());
  await c.close();
 }
 }finally{await browser.close();}
 console.log(JSON.stringify({passed:results.length,results}));
})().catch(e=>{console.error(e);process.exit(1)});
