/** Local fixture only; tests nested dialogs, safe default, and no mutation. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3012';
if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local fixture required');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let checks=0;
 try{
 for(const locale of ['tr','en']){
   const c=await b.newContext({viewport:{width:320,height:480}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
   await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
   await c.route('**/synthetic.supabase.invalid/**',r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
   const p=await c.newPage();await p.goto(base+'/fixture-confirm',{waitUntil:'networkidle',timeout:90000});
   await p.getByRole('button',{name:'Open outer dialog'}).click();await p.locator('.ef-admin-modal[open]').waitFor({timeout:15000});const trigger=p.getByRole('button',{name:'Open confirmation'});
   for(const method of ['Escape','Enter','explicit']){
     await trigger.click();const d=p.getByRole('dialog',{name:'Synthetic irreversible action'});await d.waitFor();
     assert(await d.getByRole('button',{name:locale==='en'?'Cancel':'İptal'}).evaluate(e=>document.activeElement===e),'Cancel not focused by default');
     if(method==='explicit')await d.getByRole('button',{name:'Confirm test'}).click();else await p.keyboard.press(method);
     await d.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>document.activeElement===e),'Focus not restored to parent dialog');
     assert.equal(await p.locator('p[role=status]').filter({hasText:method==='explicit'?'accepted':'cancelled'}).count(),1);
     checks++;
   }
   await p.keyboard.press('Escape');assert.equal(await p.locator('dialog[open]').count(),0);
   await c.close();
 }
 }finally{await b.close();}
 console.log(JSON.stringify({passed:checks}));
})().catch(e=>{console.error(e);process.exit(1)});
