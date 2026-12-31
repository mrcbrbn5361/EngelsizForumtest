/** Standalone widget audit. A synthetic external origin is fulfilled locally; no network or speech provider is used. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const script=fs.readFileSync('public/widget/engelsiz-accessibility.js','utf8');
const base='https://sample-widget.invalid/';
const positions=['bottom-right','bottom-left','top-right','top-left'];
const rows=[],issues=[];
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const lang of ['tr','en'])for(const position of positions){
 const ctx=await browser.newContext({viewport:{width:390,height:900}});
 await ctx.addInitScript(()=>{window.__spoken=[];Object.defineProperty(window,'speechSynthesis',{value:{speak:u=>window.__spoken.push(u.text),cancel:()=>{}},configurable:true});window.SpeechSynthesisUtterance=function(text){this.text=text}});
 let external=0;await ctx.route('**/*',r=>{const url=r.request().url();if(url===base+'widget.js')return r.fulfill({contentType:'application/javascript',body:script});if(url.startsWith(base))return r.fulfill({contentType:'text/html',body:`<!doctype html><html lang="${lang}" style="font-size:16px"><title>Test</title><body><main style="font-size:1rem;margin:20px auto;max-width:420px"><h1>Title</h1><p id="sample">Sample content</p><a href="#sample">Sample link</a><input aria-label="Example" type="password" value="secret"><button id="host-button">Host action</button></main><script src="/widget.js" data-lang="${lang}" data-position="${position}" data-color="#fdfdfd" defer></script></body></html>`});external++;return r.abort()});
 const p=await ctx.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>issues.push({lang,position,error:e.message}));
 try{await p.goto(base);const trigger=p.locator('#ef-a11y-trigger'),panel=p.getByRole('dialog');await trigger.waitFor();
 assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert.equal(await panel.count(),0);await trigger.focus();await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.querySelector('#ef-a11y-modal').contains(document.activeElement)),false);
 await trigger.click();await panel.waitFor();assert.equal(await p.evaluate(()=>document.activeElement.id),'engelsiz-btn-close');
 for(const [w,h] of [[320,640],[390,844],[768,900],[1366,768],[1920,1080],[667,375]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(80);
  const b=await panel.boundingBox();assert(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,JSON.stringify({w,h,b}));
  assert(await panel.locator('.engelsiz-body').evaluate(e=>e.clientHeight>60));assert(await p.locator('html').evaluate(e=>e.scrollWidth<=e.clientWidth+1));rows.push({lang,position,w,h});
 }
 await p.setViewportSize({width:1366,height:900});await p.waitForTimeout(100);
 await panel.locator('[data-fs="3"]').click();assert.equal(await p.evaluate(()=>Math.round(parseFloat(getComputedStyle(document.documentElement).fontSize)*10)/10),22.4);
 await panel.locator('[data-contrast="monochrome"]').click();assert(await p.locator('body').evaluate(e=>e.classList.contains('engelsiz-theme-monochrome')));
 for(const id of ['dyslexic','ruler','cursor','links','motion','readclick']){const b=panel.locator('#engelsiz-row-'+id);await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');}
 await p.locator('#sample').click();assert.equal(await p.evaluate(()=>window.__spoken.length),1);
 await panel.locator('#engelsiz-select-colorblind').selectOption('protanopia');assert(await p.locator('body').evaluate(e=>e.classList.contains('engelsiz-cb-protanopia')));
 await panel.locator('#engelsiz-btn-reset').click();assert.equal(await panel.locator('#engelsiz-row-links').getAttribute('aria-pressed'),'false');assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).fontSize),'16px');
 await p.locator('#sample').click();assert.equal(await p.evaluate(()=>window.__spoken.length),1);
 await panel.locator('#engelsiz-btn-close').focus();await p.keyboard.press('Escape');assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert.equal(await p.evaluate(()=>document.activeElement.id),'ef-a11y-trigger');
 await p.evaluate(()=>{window.EngelsizAccessibility.setFontSize(2);window.EngelsizAccessibility.setContrast('dark')});await p.reload();await trigger.waitFor();assert.equal(await p.evaluate(()=>window.EngelsizAccessibility.getState().fontSizeStep),2);assert.equal(await p.evaluate(()=>window.EngelsizAccessibility.getState().contrast),'dark');
 await p.evaluate(()=>window.EngelsizAccessibility.reset());assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).fontSize),'16px');assert.equal(external,0);
 rows.push({lang,position,controls:'font, contrast, six toggles, speech stub, filter, reset, focus, persistence, public API'});
 }catch(e){issues.push({lang,position,error:e.message});console.error(lang,position,e.message)}finally{await ctx.close()}
 }
 const ctx=await browser.newContext();await ctx.route('**/*',r=>r.request().url().endsWith('widget.js')?r.fulfill({contentType:'application/javascript',body:script}):r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="en"><head><title>Manual</title></head><body><main>Manual</main><script src="/widget.js" data-auto-init="false" data-color="evil;body{display:none}" data-position="wrong" data-offset-x="malicious"></script></body></html>'}));const p=await ctx.newPage();await p.goto(base);assert.equal(await p.locator('#ef-a11y-trigger').count(),0);await p.evaluate(()=>window.EngelsizAccessibility.init());assert(await p.locator('#ef-a11y-trigger').isVisible());assert(await p.locator('#engelsiz-accessibility-widget').evaluate(e=>e.classList.contains('engelsiz-pos-bottom-right')));rows.push({manualInit:true,invalidConfig:'fallback'});await ctx.close();
}finally{await browser.close();fs.writeFileSync('/tmp/ef-widget-runtime-audit.json',JSON.stringify({rows,issues},null,2))}
console.log(JSON.stringify({checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
