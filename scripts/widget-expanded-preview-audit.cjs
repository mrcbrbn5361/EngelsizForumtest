/** All four positions and both generator surfaces, local isolated widget runtime only. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',output=process.env.AUDIT_OUTPUT||'/tmp/ef-widget-expanded.json',baseline=process.env.BASELINE==='1';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let writes=0;
const positions=[['bottom-right','Sağ alt (varsayılan)','Bottom right (default)'],['bottom-left','Sol alt','Bottom left'],['top-right','Sağ üst','Top right'],['top-left','Sol üst','Top left']];
const palette=[['#4F46E5','İndigo','Indigo'],['#185886','Engelsiz Mavisi','EngelsizForum blue'],['#00875a','Zümrüt Yeşili','Emerald green'],['#f2930d','Turuncu','Orange'],['#7c3aed','Mor','Purple']];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en']))for(const theme of (process.env.AUDIT_THEME?[process.env.AUDIT_THEME]:baseline?['dark']:['dark','light','sepia']))for(const fontSize of (process.env.AUDIT_FONT?[process.env.AUDIT_FONT]:baseline?['xl']:['md','xl'])){
 const en=locale==='en',c=await b.newContext({viewport:{width:390,height:850},locale:en?'en-US':'tr-TR',permissions:['clipboard-read','clipboard-write'],acceptDownloads:true}),prefs={theme,fontSize,highContrast:fontSize==='xl'};
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));}catch{}},prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url()),method=req.method();if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD'].includes(method))writes++;return r.fulfill({status:401,body:'{}'})}if(u.origin!==base)return r.abort();if(u.pathname==='/api/developer/apps'&&method==='GET')return r.fulfill({contentType:'application/json',body:JSON.stringify({actorId:r.request().headers()['x-ef-expected-actor'],apps:[{client_id:'fixture-widget',client_name:'Synthetic widget fixture',description:'Fixture',redirect_uris:['https://example.invalid/callback'],logo_url:null,created_at:'2026-01-01'}]})});if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method)){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);const rec=(name,extra={})=>rows.push({locale,theme,fontSize,name,...extra});
 try{for(const route of ['/developers','/widgets']){
   await p.goto(base+route,{waitUntil:'domcontentloaded'});await p.waitForFunction(prefs=>document.documentElement.dataset.fontSize===prefs.fontSize&&document.documentElement.dataset.theme===prefs.theme,prefs);
   const dev=route==='/developers';
   if(dev){const portal=p.locator('.ef-developer-portal');await portal.getByText('Synthetic widget fixture',{exact:true}).waitFor();await portal.locator('#dev-tab-widget').click();}
   const panel=p.locator(dev?'#dev-panel-widget':'#main-content'),frame=p.frameLocator('iframe.ef-widget-demo');
   if(dev){
    if(baseline){rec('prior palette labels',{route,labels:await panel.locator('button[title]').evaluateAll(es=>es.map(e=>({name:e.getAttribute('aria-label'),title:e.title}))) });}
    else{
     const group=panel.locator('[aria-labelledby="dev-widget-color-label"]');assert.equal(await group.getByRole('button').count(),5);
     for(const [hex,tr,enLabel] of palette){const button=group.getByRole('button',{name:en?enLabel:tr,exact:true});assert.equal(await button.getAttribute('data-widget-color'),hex);assert.equal(await button.locator('span').last().innerText(),en?enLabel:tr);await button.click();await p.waitForFunction(hex=>document.querySelector('[data-widget-color="'+hex+'"]')?.getAttribute('aria-pressed')==='true',hex);rec('named and visible palette choice',{route,hex});}
    }
   }
   for(const [index,[id,tr,enLabel]] of positions.entries()){
    const widgetLang=index%2?'en':'tr',color=index%2?'#d9d9d9':'#185886';
    if(dev){await panel.getByRole('button',{name:en?enLabel:tr,exact:true}).click();await panel.getByLabel(en?'Custom widget color':'Özel widget rengi').fill(color);await panel.getByRole('button',{name:widgetLang==='en'?'English (en)':en?'Turkish (tr)':'Türkçe (tr)',exact:true}).click();}
    else{await panel.getByLabel(en?'Button position':'Düğme konumu').selectOption(id);await panel.getByLabel(en?'Widget language':'Widget dili').selectOption(widgetLang);await panel.getByLabel(en?'Widget color':'Widget rengi').fill(color);await panel.getByRole('button',{name:en?'Preview configuration':'Yapılandırmayı önizle'}).click();}
    await panel.getByRole('status').filter({hasText:en?'Live widget ready':'Gerçek widget hazır'}).waitFor();
    await frame.locator('#engelsiz-accessibility-widget.engelsiz-pos-'+id).waitFor();assert.equal(await frame.locator('html').getAttribute('lang'),widgetLang);
    const trigger=frame.locator('#ef-a11y-trigger'),dialog=frame.getByRole('dialog');
    if(!await dialog.isVisible()){if(dev)await panel.getByRole('button',{name:en?'Open widget':"Widget'ı Aç",exact:true}).click();else {await p.locator('iframe.ef-widget-demo').scrollIntoViewIfNeeded();await trigger.scrollIntoViewIfNeeded();await trigger.click();}}
    await dialog.waitFor();assert.equal(await p.evaluate(()=>!!window.EngelsizAccessibility),false);rec('isolated configured runtime',{route,id,widgetLang,color});
    for(const [width,height] of [[320,640],[390,850],[667,375],[768,900],[960,850],[1024,850],[1366,900],[1920,1080]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(60);await dialog.waitFor();
      const g=await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return{left:r.left,top:r.top,right:r.right,bottom:r.bottom,w:innerWidth,h:innerHeight}});assert(g.left>=-1&&g.top>=-1&&g.right<=g.w+1&&g.bottom<=g.h+1,JSON.stringify(g));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);rec('isolated panel reflow',{route,id,width,height});
      if(dev&&!baseline){const labels=panel.locator('.ef-dev-widget-swatch,.ef-dev-widget-choice-grid>button');const bad=await labels.evaluateAll(es=>{const invalid=[];for(const e of es){const r=e.getBoundingClientRect();if(r.width<43.5||r.height<43.5)invalid.push({name:e.getAttribute('aria-label')||e.textContent,w:r.width,h:r.height});const walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(let n=walk.nextNode();n;n=walk.nextNode())for(const w of n.textContent.matchAll(/\S+/g)){const range=document.createRange();range.setStart(n,w.index);range.setEnd(n,w.index+w[0].length);const rr=[...range.getClientRects()].filter(x=>x.width>0&&x.height>0);if(rr.some(x=>x.left<r.left-2||x.right>r.right+2)||new Set(rr.map(x=>Math.round(x.top))).size>1)invalid.push({name:e.getAttribute('aria-label')||e.textContent,word:w[0]})}}return invalid});assert.deepEqual(bad,[]);rec('visible palette/position/language labels',{route,id,width,height});if(process.env.AUDIT_SCREENSHOTS&&id==='bottom-right'&&theme==='dark'&&fontSize==='xl'&&[320,1366].includes(width)){await panel.locator('.ef-dev-widget-palette').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.AUDIT_SCREENSHOTS+'-'+locale+'-'+width+'.png'});}}
    }
    if(index===3){const toggle=frame.locator('#engelsiz-row-links');if(process.env.DIAG==='1'){console.log(JSON.stringify({route,id,geometry:await toggle.evaluate(e=>{const a=[];for(let x=e;x&&a.length<7;x=x.parentElement){const r=x.getBoundingClientRect(),s=getComputedStyle(x);a.push({tag:x.tagName,id:x.id,cls:x.className,x:r.x,y:r.y,w:r.width,h:r.height,display:s.display,visibility:s.visibility,opacity:s.opacity,overflow:s.overflow,scroll:x.scrollTop,client:x.clientHeight})}return a})}));}await p.locator('iframe.ef-widget-demo').scrollIntoViewIfNeeded();await toggle.scrollIntoViewIfNeeded();await toggle.click();assert.equal(await p.locator('body').evaluate(e=>e.classList.contains('engelsiz-highlight-links')),false);assert.equal(await p.evaluate(()=>!!window.EngelsizAccessibility),false);rec('parent remains isolated',{route});}
   }
 }assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,theme,fontSize,error:String(e).slice(0,1000),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
}
}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes}));if(issues.length||writes)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
