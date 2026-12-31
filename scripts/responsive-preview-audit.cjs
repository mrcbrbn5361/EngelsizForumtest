/**
 * Reflow and accessibility smoke audit, using a running preview and anonymous sessions.
 * BASE_URL=http://localhost:3010 BROWSER_EXECUTABLE=/path/to/chromium node scripts/responsive-preview-audit.cjs
 * BROWSER_EXECUTABLE is optional when Playwright's browser is installed.
 * No form submissions, logged-in mutations or production writes are tested.
 */
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.BASE_URL || 'http://127.0.0.1:3010';
const widths = [320,390,768,960,1024,1250,1366,1920];
const languages = (process.env.AUDIT_LANGS || 'tr,en').split(',');
const axePath = require.resolve('axe-core/axe.min.js');
function pages(dir, rel='') {
  const out=[];
  for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
    if(ent.isDirectory()&&!ent.name.startsWith('[')&&!ent.name.startsWith('_'))out.push(...pages(path.join(dir,ent.name),rel+'/'+ent.name));
    if(ent.isFile()&&ent.name==='page.tsx')out.push(rel||'/');
  }
  return out;
}
(async()=>{
 const browser=await chromium.launch({headless:true, ...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 const audit=[];
 const staticRoutes=pages(path.join(process.cwd(),'app')).sort();
 const expectedGateRoutes=new Set(['/auth','/admin','/admin/users','/admin/content','/admin/categories','/messages','/profile','/discussions/new','/oauth/authorize','/auth/callback','/auth/reset-password']);
 const extraRoutes=(process.env.AUDIT_ROUTES||'').split(',').filter(Boolean);
 for(const locale of languages){
  const context=await browser.newContext({locale:locale==='en'?'en-US':'tr-TR',viewport:{width:1366,height:900}});
  await context.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
  await context.addInitScript(()=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));}catch{}});
  const page=await context.newPage();
  let routeList=[...staticRoutes,...extraRoutes];
  try {
    await page.goto(base+'/',{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForSelector('.ef-category-header a',{timeout:10000}).catch(()=>{});
    const links=await page.locator('.ef-category a[href^="/category/"], .ef-topic-link[href^="/discussions/"]').evaluateAll(els=>els.map(el=>el.getAttribute('href')));
    routeList=[...new Set([...routeList,...links])];
    const profileLinks=await page.locator('a[href^="/profile/"]').evaluateAll(els=>els.map(el=>el.getAttribute('href')));
    if(profileLinks.length)routeList.push(profileLinks[0]);
  }catch{}
  routeList=[...new Set(routeList)];
  if(process.argv.length>2)routeList=routeList.filter(r=>process.argv.slice(2).some(x=>r===x||r.startsWith(x+'/')));
  await page.close();
  const runRoute=async route=>{
   const p=await context.newPage();let errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,180)));
   const result={locale,route,status:null,finalPath:null,anonymousOnly:expectedGateRoutes.has(route),breakpoints:[],axe:[],errors:[]};
   try{
    const res=await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:30000});result.status=res?.status();result.finalPath=new URL(p.url()).pathname;
    await p.waitForTimeout(500);
    if(route==='/auth') await p.waitForURL(base+'/login',{timeout:15000}).catch(()=>{});
    if(route==='/developer') await p.waitForURL(base+'/developers',{timeout:15000}).catch(()=>{});
    result.finalPath=new URL(p.url()).pathname;
    if(route==='/'||route==='/discussions') await p.waitForTimeout(400);
    for(const w of widths) {
      await p.setViewportSize({width:w,height:900});await p.waitForTimeout(100);
      const sizes=await p.evaluate(()=>{
        const vw=document.documentElement.clientWidth;
        const main=document.getElementById('main-content');
        const overflow=Math.max(document.documentElement.scrollWidth-vw,main?main.scrollWidth-main.clientWidth:0);
        const offenders=Array.from(document.querySelectorAll('header *,#main-content *')).filter(el=>{
          if(el.closest('#webmcp-declarative-tools,#webmcp-dom-declarative-container'))return false;
          const r=el.getBoundingClientRect();if(!r.width||!r.height||r.right<=vw+2||r.left<-5||r.width<=0)return false;
          const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.display==='none'||cs.position==='fixed')return false;
          for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){const x=getComputedStyle(a).overflowX;if(x==='auto'||x==='scroll')return false;}
          return true;
        }).sort((a,b)=>b.getBoundingClientRect().right-a.getBoundingClientRect().right).slice(0,3).map(el=>({tag:el.tagName,cl:typeof el.className==='string'?el.className.slice(0,140):'',right:Math.round(el.getBoundingClientRect().right)}));
        return {overflow:Math.round(overflow),offenders,lang:document.documentElement.lang,heading:!!document.querySelector('h1')};
      });
      result.breakpoints.push({width:w,...sizes});
    }
    await p.setViewportSize({width:390,height:844});await p.waitForTimeout(150);
    if(process.env.AUDIT_AXE!=='0'){
      await p.addScriptTag({path:axePath});
      const checks=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,targets:v.nodes.slice(0,2).map(n=>n.target)}));});
      result.axe=checks;
    }
    if(['/','/developers','/discussions','/hesaplama','/admin'].includes(route)&&process.env.AUDIT_SCREENSHOTS){
      await p.screenshot({path:path.join(process.env.AUDIT_SCREENSHOTS,locale+'-'+(route.slice(1)||'home')+'-390.png')});
      await p.setViewportSize({width:1366,height:900});
      await p.screenshot({path:path.join(process.env.AUDIT_SCREENSHOTS,locale+'-'+(route.slice(1)||'home')+'-1366.png')});
    }
   }catch(e){result.failure=e.message.slice(0,200);}
   finally{result.errors=errs;await p.close();}
   result.unexpectedRedirect=result.finalPath!==route&&!expectedGateRoutes.has(route)&&!(['/developer','/hakkimizda','/yardim','/yardim/erisilebilirlik'].includes(route));
   audit.push(result);
   fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/engelsiz-responsive-audit.json',JSON.stringify(audit,null,2));
   const over=result.breakpoints.filter(x=>x.overflow>2).map(x=>x.width+':'+x.overflow);
   console.log(JSON.stringify({locale,route,status:result.status,finalPath:result.finalPath,over,axe:result.axe.map(x=>x.id),errors:result.errors.length,failure:result.failure}));
  };
  for(let i=0;i<routeList.length;i+=2) await Promise.all(routeList.slice(i,i+2).map(runRoute));
  await context.close();
 }
 await browser.close();
 fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/engelsiz-responsive-audit.json',JSON.stringify(audit,null,2));
 const bad=audit.filter(r=>r.failure||r.status==null||r.status>=400||r.unexpectedRedirect||r.errors.length||r.axe.length||r.breakpoints.some(b=>b.overflow>2));
 console.log(JSON.stringify({routesChecked:audit.length,breakpointChecks:audit.reduce((n,r)=>n+r.breakpoints.length,0),failedRoutes:bad.length,anonymousGateChecks:audit.filter(r=>r.anonymousOnly).length,overflowChecks:audit.reduce((n,r)=>n+r.breakpoints.filter(b=>b.overflow>2).length,0),unexpectedHttp:audit.filter(r=>r.status==null||r.status>=400).length,unexpectedRedirects:audit.filter(r=>r.unexpectedRedirect).length,jsErrors:audit.reduce((n,r)=>n+r.errors.length,0),axeViolations:audit.reduce((n,r)=>n+r.axe.length,0)}));
 if(bad.length)process.exitCode=1;
})().catch(err=>{console.error(err.message);process.exitCode=1});
