const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3010';
const results=[];
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 try{
  for(const locale of ['tr','en']){
   for(const theme of ['dark','light','sepia']){
    const context=await browser.newContext({viewport:{width:960,height:900}});
    await context.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
    await context.addInitScript(theme=>{
     localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));
     localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme,fontSize:'xl',highContrast:true,reducedMotion:true}));
    },theme);
    const page=await context.newPage();
    for(const path of ['/','/accessibility-settings','/hesaplama','/developers','/communities']){
     await page.goto(base+path,{waitUntil:'domcontentloaded'});await page.waitForSelector('html[data-font-size="xl"]',{timeout:15000});
     for(const width of [320,390,768,960,1366,1920]){
      await page.setViewportSize({width,height:900});await page.waitForTimeout(80);
      const dims=await page.evaluate(()=>{
       const q=document.querySelector('.ef-quick-options'),n=document.querySelector('.ef-nav-brand'),a=document.querySelector('.ef-nav-actions'),m=document.querySelector('#main-content');
       return {theme:document.documentElement.dataset.theme,contrast:document.documentElement.classList.contains('high-contrast'),overflow:Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,m.scrollWidth-m.clientWidth),quick:q.scrollWidth-q.clientWidth,brand:n.scrollWidth-n.clientWidth,actions:a.scrollWidth-a.clientWidth};
      });
      results.push({locale,theme,path,width,...dims});
     }
    }
    await page.close();await context.close();
   }
  }
 }finally{await browser.close();}
 const findings=results.filter(x=>x.overflow>2||x.quick>2||x.brand>2||x.actions>2||!x.contrast||x.theme==='system');
 console.log(JSON.stringify({checks:results.length,findings},null,2));
 if(findings.length)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exit(1)});
