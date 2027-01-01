/** Synthetic local only: PR #19 reported nav widths, 200% text resize, desktop breakpoint boundaries and visible profile labels. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',output=process.env.AUDIT_OUTPUT||'/tmp/ef-v61-nav-candidate-audit.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let writes=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const locale of ['tr','en'])for(const theme of ['dark','light','sepia']){
  const c=await b.newContext({viewport:{width:390,height:850}});
  await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(theme=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme,fontSize:'md'}))},theme);
  await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url()),method=req.method();if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD','OPTIONS'].includes(method))writes++;return r.fulfill({status:200,contentType:'application/json',body:'[]'})}if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method)){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{
   await p.goto(base+'/',{waitUntil:'domcontentloaded'});await p.locator('.ef-global-nav').waitFor();await p.waitForFunction(()=>window.__efFixtureReady===true);
   for(const account of ['out','a']){await p.evaluate(m=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:m})),account);await p.waitForFunction(m=>window.__efFixtureMode===m,account);
    for(const percent of [100,200]){const css=await p.addStyleTag({content:'html{font-size:'+percent+'%!important}'});try{
     for(const width of [320,390,768,899,900,1024,1250,1251,1280,1366,1440,1920]){await p.setViewportSize({width,height:850});await p.waitForTimeout(55);
      const g=await p.locator('.ef-global-nav').evaluate(n=>{const d=document.documentElement,r=n.getBoundingClientRect(),vis=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden],.sr-only');const targets=[...n.querySelectorAll('button,a,input')].filter(vis).map(e=>{const z=e.getBoundingClientRect();return {text:e.getAttribute('aria-label')||e.textContent.trim().slice(0,80),left:z.left,right:z.right,w:z.width,h:z.height}});const q=n.querySelector('.ef-quick-bar:not(.ef-quick-bar-panel)'),opts=q.querySelector('.ef-quick-options'),qr=q.getBoundingClientRect();
const profiles=[...q.querySelectorAll('.ef-profile-choice')], visibleProfiles=profiles.filter(vis), current=q.querySelector('.ef-quick-current'), controls=[...q.querySelectorAll('.ef-font-controls button,.ef-quick-reset')];
const bnds=e=>e.getBoundingClientRect(), inTarget=(inner,outer)=>inner.left>=outer.left-2&&inner.right<=outer.right+2&&inner.top>=outer.top-2&&inner.bottom<=outer.bottom+2;
const allControls=[...visibleProfiles,...(vis(current)?[current]:[]),...controls.filter(vis)];
const hiddenLabels=visibleProfiles.filter(e=>!vis(e.querySelector('span'))||!inTarget(bnds(e.querySelector('span')),bnds(e))).map(e=>e.textContent.trim());
const outsideBar=allControls.filter(e=>!inTarget(bnds(e),qr)).map(e=>e.getAttribute('aria-label')||e.textContent.trim());
const overlaps=[];for(let i=0;i<allControls.length;i++)for(let j=i+1;j<allControls.length;j++){const x=bnds(allControls[i]),y=bnds(allControls[j]);if(Math.min(x.right,y.right)-Math.max(x.left,y.left)>2&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>2)overlaps.push([allControls[i].textContent.trim(),allControls[j].textContent.trim()]);}
const quick={profiles:profiles.length,visibleProfiles:visibleProfiles.length,summaryVisible:vis(current),controls:controls.filter(vis).length,hiddenLabels,outsideBar,overlaps,wrap:getComputedStyle(opts).flexWrap};
return {quick,rootFont:getComputedStyle(d).fontSize,rootOverflow:d.scrollWidth-d.clientWidth,navOverflow:n.scrollWidth-n.clientWidth,navWidth:r.width,clipped:targets.filter(x=>x.left<-2||x.right>d.clientWidth+2),tiny:targets.filter(x=>x.w<23.5||x.h<23.5)}});
      rows.push({locale,theme,account,percent,width,g});if(g.rootOverflow>2||g.navOverflow>2||g.clipped.length||g.tiny.length||g.quick.profiles!==5||g.quick.visibleProfiles!==(width>=900?5:0)||g.quick.summaryVisible!==(width<900)||g.quick.controls!==3||g.quick.hiddenLabels.length||g.quick.outsideBar.length||g.quick.overlaps.length||(width>=900&&g.quick.wrap!=='wrap'))issues.push({locale,theme,account,percent,width,g});
     }
    }finally{await css.evaluate(e=>e.remove())}}
   }assert.deepEqual(errors,[]);
  }catch(e){issues.push({locale,theme,error:String(e).slice(0,800),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
 }
}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
