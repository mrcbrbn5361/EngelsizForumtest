/** Read-only preview navigation, first paint palette and announcer checks. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3028';if(!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base))throw Error('Local preview only');
// Run the route test with synthetic data; never exercise a live DB from this fixture.
const envFile=fs.readFileSync('.env.local','utf8');const dbUrl=envFile.split(/\r?\n/).find(line=>line.startsWith('NEXT_PUBLIC_SUPABASE_URL='))?.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'');
if(!dbUrl||new URL(dbUrl).hostname!=='synthetic.supabase.invalid')throw Error('Synthetic database fixture required');
const expected={dark:'rgb(18, 22, 28)',light:'rgb(243, 245, 247)',sepia:'rgb(243, 234, 215)',darkHC:'rgb(0, 0, 0)',lightHC:'rgb(255, 255, 255)',sepiaHC:'rgb(255, 248, 231)'};
const paths=['/about','/help','/hesaplama','/developers','/accessibility-settings','/discussions','/privacy','/widgets','/security','/tools','/communities','/'];
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});const rows=[],issues=[],trackerCalls=[];
try{for(const locale of (process.env.AUDIT_LANGS||'tr,en').split(','))for(const themeKey of (process.env.AUDIT_THEME_KEYS||'dark,light,sepia,darkHC,lightHC,sepiaHC').split(',')){
 const theme=themeKey.replace('HC',''),highContrast=themeKey.endsWith('HC');
 const color=expected[themeKey];const hex='#'+color.match(/\d+/g).map(n=>Number(n).toString(16).padStart(2,'0')).join('');
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await context.addInitScript(({theme,highContrast})=>{
  localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true,analytics:true,marketing:true}));
  localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme,highContrast,reducedMotion:true}));
  window.__paletteFrames=[];window.__paletteColorCounts={};
  const sample=()=>{const root=document.documentElement,body=document.body;if(body){const bg=getComputedStyle(body).backgroundColor,rootBg=getComputedStyle(root).backgroundColor,color=bg==='rgba(0, 0, 0, 0)'?rootBg:bg;window.__paletteFrames.push({t:performance.now(),theme:root.dataset.theme,bg,root:rootBg});window.__paletteColorCounts[color]=(window.__paletteColorCounts[color]||0)+1;if(window.__paletteFrames.length>250)window.__paletteFrames.shift()}requestAnimationFrame(sample)};
  requestAnimationFrame(sample);
 },{theme,highContrast});
 let slow=false;
 await context.route('**/*',async route=>{
  const u=new URL(route.request().url());if(/googletagmanager|clarity\.ms|google-analytics|googlesyndication/.test(u.hostname)){trackerCalls.push(u.hostname);return route.abort()}
  if(u.origin===base&&slow&&(route.request().resourceType()==='document'||route.request().resourceType()==='stylesheet'||route.request().headers()['rsc']==='1'))await new Promise(resolve=>setTimeout(resolve,250));
  if(u.hostname==='synthetic.supabase.invalid')return route.fulfill({status:200,contentType:'application/json',headers:{'content-range':'0-0/0'},body:'[]'});
  if(u.origin!==base&&/^https?:/.test(u.protocol))return route.abort();
  return route.continue();
 });
 const page=await context.newPage();page.setDefaultTimeout(30000);const pageErrors=[];page.on('pageerror',e=>pageErrors.push({url:page.url(),message:e.message}));
 let activePath='initial';
 try{
  slow=true;await page.goto(base+'/',{waitUntil:'domcontentloaded'});await page.waitForSelector('html[data-theme="'+theme+'"]');
  await page.locator('#main-content h1:visible').first().waitFor();await page.waitForTimeout(250);
  await page.waitForFunction(hex=>document.querySelector('meta[name="theme-color"]')?.content===hex,hex);
  const initial=await page.evaluate(()=>window.__paletteColorCounts);
  const initialCount=Object.values(initial).reduce((a,b)=>a+b,0);assert(initialCount>0,'missing palette samples');const wrong=Object.entries(initial).filter(([c])=>c!==color);if(wrong.length||pageErrors.length)issues.push({locale,theme:themeKey,firstPaint:wrong,errors:[...pageErrors]});pageErrors.length=0;
  rows.push({locale,theme:themeKey,initialFrames:initialCount,expected:color});
  for(const [index,path] of paths.entries()){
    activePath=path;const width=[320,390,768,1366][index%4];await page.setViewportSize({width,height:844});
    await page.evaluate(()=>{window.__paletteFrames=[];window.__paletteColorCounts={}});
    // Where the forum already exposes an actual link, tap it. For routes not present
    // in current view use ordinary browser navigation; never invoke hidden client state.
    const link=page.locator('a[href="'+path+'"]:visible').first();
    if(await link.count()){await link.click();await page.waitForURL(u=>u.pathname===path)}
    else await page.goto(base+path,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('html[data-theme="'+theme+'"]');
    const heading=page.locator('#main-content h1:visible').first();await heading.waitFor();
    await page.waitForFunction(({path,locale})=>{const el=document.querySelector('[data-route-status="announcement"]');const h=Array.from(document.querySelectorAll('#main-content h1')).find(e=>e.getClientRects().length&&!e.closest('[hidden],[aria-hidden=true]'));const heading=h?.textContent?.replace(/\s+/g,' ').trim();return el?.getAttribute('data-route-path')===path&&!!heading&&el.textContent===heading+(locale==='en'?' page loaded':' sayfası yüklendi')},{path,locale},{timeout:10000});
    await page.waitForFunction(hex=>document.querySelector('meta[name="theme-color"]')?.content===hex,hex);
    const actual=await page.evaluate(()=>({frames:window.__paletteFrames||[],colorCounts:window.__paletteColorCounts||{},announcement:document.querySelector('[data-route-status="announcement"]')?.textContent,heading:Array.from(document.querySelectorAll('#main-content h1')).find(e=>e.getClientRects().length)?.textContent?.trim(),overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,loading:!!Array.from(document.querySelectorAll('.ef-route-loading')).find(e=>e.getClientRects().length)}));
    const wrong=Object.entries(actual.colorCounts).filter(([c])=>c!==color);
    if(wrong.length||pageErrors.length||actual.overflow>2||actual.loading||!actual.announcement?.includes(locale==='en'?'page loaded':'sayfası yüklendi'))issues.push({locale,theme:themeKey,path,width,wrong,errors:[...pageErrors],...{announcement:actual.announcement,overflow:actual.overflow,loading:actual.loading}});
    rows.push({locale,theme:themeKey,path,width,frameCount:Object.values(actual.colorCounts).reduce((a,b)=>a+b,0),announcement:actual.announcement,heading:actual.heading});pageErrors.length=0;
  }
  await page.goto(base+'/fixture-unknown-route',{waitUntil:'domcontentloaded'});
  await page.getByRole('heading',{name:locale==='en'?'Page not found':'Sayfa bulunamadı',exact:true}).waitFor();
  assert.equal(await page.locator('.ef-route-missing a button').count(),0);
  rows.push({locale,theme:themeKey,missing:true});
 }catch(e){issues.push({locale,theme:themeKey,path:activePath,error:e.message})}finally{await context.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-route-transition.json',JSON.stringify({rows,issues,trackerCalls},null,2));console.log(JSON.stringify({locale,theme:themeKey,rows:rows.length,issues:issues.length,trackers:trackerCalls.length}))}
}}finally{await browser.close()}
assert.equal(trackerCalls.length,0,'preview analytics requests observed');console.log(JSON.stringify({passed:rows.length,issues,trackerCalls},null,2));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
