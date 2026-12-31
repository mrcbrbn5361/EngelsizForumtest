/** Run only against an isolated local copy with synthetic staff access and mocked admin data; never on a shared deployment. */
const {chromium}=require('playwright');
const base='http://127.0.0.1:3012';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const results=[];
 try{
 for(const locale of ['tr','en']){
  const c=await browser.newContext({viewport:{width:960,height:850}});
  await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
  await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
  await c.route('**/synthetic.supabase.invalid/**',r=>{
   const p=new URL(r.request().url()).pathname;
   return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(p.endsWith('/topics')?[{id:'00000000-0000-4000-8000-000000000006',title:'Synthetic test topic',is_pinned:false,is_locked:false,comments_count:0,views_count:0,created_at:'2026-01-01',author:{username:'synthetic'},category:{name:'Fixture'}}]:[])});
  });
  const p=await c.newPage();p.on('pageerror',e=>console.log('PAGEERROR '+e.message));
  for(const route of ['/admin','/admin/content','/admin/users','/admin/categories']){
   await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:120000});await p.locator('.ef-workspace').waitFor({timeout:60000});
   if(route==='/admin/users')await p.getByRole('button',{name:locale==='en'?'Manage member':'Üyeyi yönet'}).first().waitFor({timeout:60000});
   if(route==='/admin/categories')await p.getByRole('button',{name:locale==='en'?'New category':'Yeni kategori'}).waitFor({timeout:60000});
   if(route==='/admin/content')await p.getByText('Synthetic report for fixture').waitFor({timeout:60000});
   for(const width of [320,390,768,960,1366,1920]){
    await p.setViewportSize({width,height:850});await p.waitForTimeout(100);
    const overflow=await p.evaluate(()=>Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,document.querySelector('main').scrollWidth-document.querySelector('main').clientWidth));
    if(overflow>2)throw Error(locale+' '+route+' '+width+' overflow '+overflow);
    results.push({locale,route,width,passed:true});
   }
   if(route==='/admin/users'){
    await p.setViewportSize({width:320,height:850});
    await p.getByRole('button',{name:locale==='en'?'Manage member':'Üyeyi yönet'}).first().click();
    const modal=p.locator('.ef-admin-modal[open]');await modal.waitFor();
    if(await modal.locator('select').isEnabled())throw Error('role mutation enabled in preview');
    await p.keyboard.press('Escape');
    await p.getByRole('button',{name:locale==='en'?'Define badge':'Rozet tanımla'}).click();await p.locator('.ef-admin-modal[open]').waitFor();
    if(await p.locator('.ef-admin-modal[open] button[type=submit]').isEnabled())throw Error('badge mutation enabled in preview');
    await p.keyboard.press('Escape');
   }
   if(route==='/admin/categories'){
    await p.setViewportSize({width:320,height:850});
    await p.getByRole('button',{name:locale==='en'?'New category':'Yeni kategori'}).click();await p.locator('.ef-admin-modal[open]').waitFor();
    if(await p.locator('.ef-admin-modal[open] button[type=submit]').isEnabled())throw Error('category mutation enabled in preview');
    await p.keyboard.press('Escape');
   }
   if(route==='/admin/content'){
    const resolve=p.getByRole('button',{name:locale==='en'?'Resolve':'Çöz'}).first();
    if(await resolve.isEnabled())throw Error('report mutation enabled in preview');
   }
   console.log('PASS',locale,route);
  }
  await c.close();
 }
 }finally{await browser.close();}
 console.log(JSON.stringify({passed:results.length,results}));
})().catch(e=>{console.error(e.message);process.exit(1)});
