/** Read-only client calculation UI checks; no production writes or external requests. */
const {chromium}=require('playwright');
const fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3010';
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error('Synthetic localhost only');
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));if(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname!=='synthetic.supabase.invalid')throw Error('Synthetic fixture required');
const executable=process.env.BROWSER_EXECUTABLE||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined);
const tools={
 balthazard:{input:'input[type=number]',edit:'25'},
 otv:{input:'input[type=number]',edit:'1450000'},
 'erken-emeklilik':{input:'input[type=date]',edit:'1985-04-15'},
 'vergi-indirimi':{input:'select[id*="degreeLabel"]',edit:'1'},
 'engelli-ayligi':{input:'input[type=number]',edit:'5'},
 'evde-bakim':{input:'input[type=number]',edit:'6'},
 'kidem-ihbar':{input:'input[type=number]',edit:'8'},
};
const rows=[];
(async()=>{
 const browser=await chromium.launch({headless:true,...(executable?{executablePath:executable,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 try{
  for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en'])){
   const ctx=await browser.newContext({locale:locale==='tr'?'tr-TR':'en-US'});
   await ctx.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
   await ctx.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
   await ctx.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic session"}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});return r.continue()});
   const page=await ctx.newPage();
   const errors=[];page.on('pageerror',error=>errors.push(page.url()+': '+error.message));
   for(const [slug,sample] of Object.entries(tools).filter(([slug])=>!process.env.AUDIT_SLUG||process.env.AUDIT_SLUG===slug)){
    await page.setViewportSize({width:960,height:900});
    await page.goto(base+'/hesaplama/'+slug,{waitUntil:'domcontentloaded'});
    await page.locator('.ef-calc-detail:visible').first().waitFor();
    await page.waitForFunction(()=>window.WebMCP?.getRegisteredTools?.().length===31);
    const field=page.locator('.ef-calc-detail:visible .ef-calc-fields '+sample.input+':visible').first();
    await field.waitFor();
    const original=await field.inputValue();
    const live=page.locator('.ef-calc-detail:visible [data-calculation-summary]').first();
    const before=await live.textContent();
    if(sample.input.startsWith('select'))await field.selectOption(sample.edit);
    else await field.fill(sample.edit);
    await page.waitForFunction(before=>{const e=document.querySelector('.ef-calc-detail [data-calculation-summary]');return !!e&&e.textContent!==before},before,{timeout:12000});
    const after=await live.textContent();
    if(before===after)throw Error(locale+'/'+slug+' does not update the accessible result');
    await page.locator('.ef-calc-detail:visible .ef-calc-reset').first().click();
    await page.waitForFunction(({selector,original})=>document.querySelector('.ef-calc-fields '+selector)?.value===original,{selector:sample.input,original},{timeout:12000});
    if(await field.inputValue()!==original)throw Error(locale+'/'+slug+' reset failed');
    for(const width of [320,960,1920]){
      await page.setViewportSize({width,height:900});
      const result=await page.evaluate(()=>{
       const root=document.documentElement;
       const bad=Array.from(document.querySelectorAll('.ef-calc-fields input,.ef-calc-fields select')).filter(el=>!el.getAttribute('aria-label')&&!el.labels?.length);
       const region=document.querySelector('.ef-calc-detail');
       return {width:root.clientWidth,scroll:root.scrollWidth,workspaceWidth:region.clientWidth,workspaceScroll:region.scrollWidth,unlabelledInputs:bad.length};
      });
      if(result.scroll>result.width+2||result.workspaceScroll>result.workspaceWidth+2||result.unlabelledInputs)throw Error(locale+'/'+slug+' '+width+': '+JSON.stringify(result));
      rows.push({locale,slug,width,updated:true,reset:true,labels:true});
    }
   }
   if(errors.length)throw Error(errors.join('; '));
   await ctx.close();
  }
 }finally{await browser.close();}
 console.log(JSON.stringify({passed:rows.length,rows},null,2));
})().catch(e=>{console.error(e.message);console.error(JSON.stringify(rows));process.exit(1)});
