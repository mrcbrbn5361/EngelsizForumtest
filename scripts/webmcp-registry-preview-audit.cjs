/** Browser-local registry fixture. Native API is a synthetic stub, not a claim of actual browser support. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const dbUrl=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='))?.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'');if(new URL(dbUrl).hostname!=='synthetic.supabase.invalid')throw Error('Synthetic fixture required');
const base=process.env.BASE_URL||'http://127.0.0.1:3029';if(!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base))throw Error('Local preview only');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});const rows=[],issues=[];let calls=0;
try{for(const locale of ['tr','en'])for(const native of ['none','document','navigator','legacy']){const en=locale==='en',c=await browser.newContext({viewport:{width:390,height:900}});
await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
await c.addInitScript(native=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark'}))}catch{};if(native!=='none'){window.__native=[];const registration=async tool=>{window.__native.push(tool.name);if(tool.name==='engelsizforum_web_search')throw Error('fixture rejection');return true};if(native==='document')Object.defineProperty(document,'modelContext',{configurable:true,value:{registerTool:registration}});else Object.defineProperty(navigator,'modelContext',{configurable:true,value:native==='legacy'?{provideTool:registration}:{registerTool:registration}})}},native);
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:200,contentType:'application/json',body:'[]'});return u.origin===base?r.continue():r.abort()});
await c.route('**/api/mcp',r=>{if(r.request().method()==='POST')calls++;return r.fulfill({status:403,body:'{}'})});
const p=await c.newPage();p.setDefaultTimeout(12000);try{
await p.goto(base+'/webmcp',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.WebMCP?.getRegisteredTools().length===31);
const info=await p.evaluate(async()=>{const tools=window.WebMCP.getRegisteredTools(),names=tools.map(t=>t.name),exec=(n,a)=>tools.find(t=>t.name===n).execute(a);
return {names,registered:window.__native||[],nativeProperty:typeof document.modelContext?.registerTool,calc:await exec('engelsizforum_balthazard_calc',{rates:[40,20,10]}),bad:await exec('engelsizforum_balthazard_calc',{rates:[101]}),unknown:await exec('engelsizforum_accessibility_toggle',{feature:'showReadingPresence',enabled:true}),remote:await exec('engelsizforum_live_disability_news',{topic:'synthetic'})}});
assert.equal(new Set(info.names).size,31);assert.equal(info.calc.balthazardScore,57);assert.equal(info.bad.status,'error');assert.equal(info.unknown.status,'error');assert.equal(info.remote.status,'unavailable');
if(native!=='none')assert.equal(new Set(info.registered).size,31);if(native!=='document')assert.equal(info.nativeProperty,'undefined');
await p.getByRole('button',{name:en?'WebMCP connection information':'WebMCP bağlantı bilgisi',exact:true}).click();
const dialog=p.getByRole('dialog');await dialog.waitFor();if(native!=='none')await dialog.getByText('30',{exact:true}).waitFor();else assert.equal(await dialog.getByText('0',{exact:true}).count()>=1,true);await dialog.getByRole('button',{name:en?'Local combined-rate test':'Yerel Balthazard testi'}).click();assert.match(await dialog.locator('pre').innerText(),/"balthazardScore": 57/);
for(const w of [320,390,768,1366,1920]){await p.setViewportSize({width:w,height:900});await p.waitForTimeout(70);const over=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);assert(over<=2);rows.push({locale,native,w,over})}
await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
const localA11y=await p.evaluate(async()=>window.WebMCP.getRegisteredTools().find(t=>t.name==='engelsizforum_accessibility_toggle').execute({feature:'highContrast',enabled:true}));assert.equal(localA11y.status,'preference_requested');await p.waitForSelector('html.high-contrast');await p.evaluate(async()=>window.WebMCP.getRegisteredTools().find(t=>t.name==='engelsizforum_accessibility_toggle').execute({feature:'highContrast',enabled:false}));await p.waitForSelector('html.high-contrast',{state:'detached'});
const searchResult=await p.evaluate(async()=>window.WebMCP.getRegisteredTools().find(t=>t.name==='engelsizforum_search').execute({query:'synthetic test'}));assert.equal(searchResult.status,'navigation_requested');await p.waitForURL(u=>u.pathname==='/search'&&u.searchParams.get('q')==='synthetic test');rows.push({locale,native,tools:31,localActions:true});
const cat=await p.evaluate(async()=>window.WebMCP.getRegisteredTools().find(t=>t.name==='engelsizforum_get_categories').execute({}));assert.equal(cat.path,'/communities');await p.waitForURL(u=>u.pathname==='/communities');rows.push({locale,native,categories:'real navigation'});
}catch(e){issues.push({locale,native,error:e.message})}finally{await c.close()}
}

}finally{await browser.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-webmcp-registry.json',JSON.stringify({rows,issues,calls},null,2))}
assert.equal(calls,0);console.log(JSON.stringify({passed:rows.length,issues,calls},null,2));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
