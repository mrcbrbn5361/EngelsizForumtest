/** V64 locale negotiation/continuity audit. Synthetic localhost fixture only. */
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3120';
const output=process.env.AUDIT_OUTPUT||'/tmp/ef-v64-locale-browser-audit.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.ok(line,'Missing synthetic environment guard');
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const route='/hesaplama/balthazard';
const metadata=Object.fromEntries(['tr','en'].map(locale=>[locale,JSON.parse(fs.readFileSync('messages/'+locale+'/calcBalthazard.json','utf8')).metadata]));
const scenarios=[
 [undefined,undefined,'tr'],['',undefined,'tr'],['en-GB',undefined,'en'],['tr-TR',undefined,'tr'],['de-DE,ru-RU;q=0.9',undefined,'tr'],
 ['ru-RU,de-DE;q=0.9,en-GB;q=0.7',undefined,'en'],
 ['en-GB;q=0.8,tr-TR;q=0.9',undefined,'tr'],['tr-TR;q=0.8,en-GB;q=0.9',undefined,'en'],
 ['TR-tr;q=0.8,EN-gb;q=0.9',undefined,'en'],['en-GB;q=0.8,tr-TR;q=0.8',undefined,'en'],
 ['tr-TR;q=0.8,en-GB;q=0.8',undefined,'tr'],['en;q=0,tr;q=0.1,*;q=1',undefined,'tr'],
 ['en;q=1.2,tr;q=0.8',undefined,'tr'],['en;q=Infinity,tr;q=0.8',undefined,'tr'],
 ['en;q=0.9junk,tr;q=0.8',undefined,'tr'],['en;q=0.9999,tr;q=0.8',undefined,'tr'],
 ['en;q=0.8;q=1,tr;q=0.7',undefined,'tr'],['en--GB,tr;q=0.8',undefined,'tr'],
 ['en; Q=0.7,tr;q=0.8',undefined,'tr'],['en;q=0,tr;q=0',undefined,'tr'],
 ['tr-TR','en','en'],['en-GB','tr','tr'],['en-GB','de','en'],['en-GB','ru-RU','en'],
 ['tr-TR','en-GB','tr'],['tr-TR','EN','tr'],['en-GB','','en'],['de-DE','%%%','tr'],
];
const expectedLabel={tr:'EN, Switch to English',en:'TR, Türkçeye geç'};
const targetLocale={tr:'en',en:'tr'};
const report={negotiation:0,manual:0,issues:[],cases:[],writes:0,externalBlocked:0};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const observations=new WeakMap();
 const newContext=async(header,saved,width)=>{
  // Chromium's Playwright locale option overrides extraHTTPHeaders' Accept-Language.
  // Omit it to send the intended test header exactly (or omit the header entirely).
  const ctx=await browser.newContext({viewport:{width,height:850},...(header===undefined?{}:{extraHTTPHeaders:{'Accept-Language':header}})});
  observations.set(ctx,[]);
  if(saved!==undefined)await ctx.addCookies([{name:'NEXT_LOCALE',value:saved,url:base}]);
  await ctx.addInitScript(()=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark',fontSize:'md'}));});
  await ctx.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url()),method=req.method();
   if(!['GET','HEAD','OPTIONS'].includes(method)){report.writes++;return r.fulfill({status:403,body:'{}'});}
   if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:200,contentType:'application/json',body:'[]'});
   if(u.origin!==base){report.externalBlocked++;return r.abort();}
   if(req.resourceType()==='document'&&req.isNavigationRequest()){
    const headers=await req.allHeaders();
    observations.get(ctx).push({path:u.pathname,headerPresent:Object.hasOwn(headers,'accept-language'),header:headers['accept-language']??null});
   }
   return r.continue();
  });
  return ctx;
 };
 const checkHeaders=(ctx,expected)=>{
  const observed=observations.get(ctx);
  assert.ok(observed.length,'No navigation request header was observed');
  for(const row of observed){
   assert.equal(row.headerPresent,expected!==undefined,'Accept-Language presence mismatch');
   assert.equal(row.header,expected??null,'Browser sent a different Accept-Language header');
  }
  return observed;
 };
 const trackErrors=p=>{const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',msg=>{if(msg.type()==='error'&&/hydration|did not match|server rendered|Minified React error #(418|423|425)/i.test(msg.text()))errors.push(msg.text())});return errors;};
 const check=async(p,locale)=>{
  const m=metadata[locale];
  await p.waitForFunction(({title,locale})=>document.title===title&&document.documentElement.lang===locale,{title:m.title,locale},{timeout:12000});
  const result=await p.evaluate(()=>{
   const get=selector=>[...document.querySelectorAll(selector)].map(e=>e.getAttribute('content'));
   return {lang:document.documentElement.lang,title:document.title,ogLocale:get('meta[property="og:locale"]'),description:get('meta[name="description"]'),ogTitle:get('meta[property="og:title"]'),canonical:[...document.querySelectorAll('link[rel="canonical"]')].map(e=>e.getAttribute('href')),alternates:document.querySelectorAll('link[rel="alternate"][hreflang]').length};
  });
  assert.equal(result.lang,locale);assert.equal(result.title,m.title);
  assert.deepEqual(result.ogLocale,[locale==='en'?'en_US':'tr_TR']);
  assert.deepEqual(result.description,[m.description]);assert.deepEqual(result.ogTitle,[m.title]);
  assert.deepEqual(result.canonical,['https://engelsizforum.com'+route]);assert.equal(result.alternates,0);
  const toggle=p.locator('.ef-global-nav').getByRole('button',{name:expectedLabel[locale],exact:true});
  assert.equal(await toggle.count(),1);assert.equal(await toggle.getAttribute('lang'),targetLocale[locale]);
  const size=await toggle.boundingBox();assert.ok(size&&size.width>=44&&size.height>=44,'language control target must be at least 44px');
  return {result,toggle};
 };
 try{
  for(const [header,saved,expected] of scenarios){
   const ctx=await newContext(header,saved,390),p=await ctx.newPage(),errors=trackErrors(p);
   let rawLang=null;
   try{
    const response=await p.goto(base+route,{waitUntil:'domcontentloaded'});assert.equal(response?.status(),200);
    rawLang=/<html\b[^>]*\blang="([^"]+)"/.exec(await response.text())?.[1]??null;
    checkHeaders(ctx,header);
    assert.equal(rawLang,expected,'Server-rendered HTML lang disagrees with negotiated locale');
    const actual=(await check(p,expected)).result;
    await p.waitForFunction(()=>window.__efFixtureReady===true,null,{timeout:12000});
    assert.deepEqual(errors,[]);report.negotiation++;report.cases.push({header:header??null,headerExpectedPresent:header!==undefined,saved,expected,rawLang,observed:checkHeaders(ctx,header),actual});
   }catch(e){report.issues.push({header:header??null,headerExpectedPresent:header!==undefined,saved,expected,rawLang,observed:observations.get(ctx),error:String(e).slice(0,1000),errors});}
   finally{await ctx.close();fs.writeFileSync(output,JSON.stringify(report,null,2));}
  }
  // Manual choices must override opposing browser headers, persist through
  // same-route refresh and a full reload, preserve path/query and retain keyboard focus.
  for(const [header,initial] of [['tr-TR','tr'],['en-GB','en']])for(const width of [320,1366]){
   const ctx=await newContext(header,undefined,width),p=await ctx.newPage(),errors=trackErrors(p);
   try{
    const url=base+route+'?from=locale-audit';
    const response=await p.goto(url,{waitUntil:'domcontentloaded'});
    assert.equal(response?.status(),200);
    assert.equal(/<html\b[^>]*\blang="([^"]+)"/.exec(await response.text())?.[1],initial,'Wrong initial server-rendered language');
    checkHeaders(ctx,header);
    await p.waitForFunction(()=>window.__efFixtureReady===true,null,{timeout:12000});
    const {toggle}=await check(p,initial);
    await toggle.focus();await toggle.press('Space');
    const next=targetLocale[initial],changed=await check(p,next);
    assert.equal(p.url(),url);
    const cookie=(await ctx.cookies(base)).find(c=>c.name==='NEXT_LOCALE');
    assert.ok(cookie);assert.equal(cookie.value,next);assert.equal(cookie.path,'/');assert.equal(cookie.sameSite,'Lax');
    assert.ok(cookie.expires>Date.now()/1000+350*24*60*60,'expected persistent language choice');
    assert.equal(await changed.toggle.evaluate(el=>document.activeElement===el),true,'keyboard focus should remain on the language control');
    await p.reload({waitUntil:'domcontentloaded'});await check(p,next);assert.equal(p.url(),url);
    await p.locator('.ef-calc-breadcrumb a[href="/hesaplama"]').click();
    await p.waitForURL(base+'/hesaplama');
    const hubTitle=JSON.parse(fs.readFileSync('messages/'+next+'/calcHub.json','utf8')).metadata.title;
    await p.waitForFunction(({locale,title})=>document.documentElement.lang===locale&&document.title===title,{locale:next,title:hubTitle},{timeout:12000});
    assert.equal(await p.locator('meta[property="og:locale"]').getAttribute('content'),next==='en'?'en_US':'tr_TR');
    assert.equal((await ctx.cookies(base)).find(c=>c.name==='NEXT_LOCALE')?.value,next);
    await p.goBack();await p.waitForURL(url);await check(p,next);
    checkHeaders(ctx,header);assert.deepEqual(errors,[]);report.manual++;report.cases.push({mode:'manual',header,initial,width,observed:observations.get(ctx)});
   }catch(e){report.issues.push({header,initial,width,mode:'manual',observed:observations.get(ctx),error:String(e).slice(0,1000),errors});}
   finally{await ctx.close();fs.writeFileSync(output,JSON.stringify(report,null,2));}
  }
 }finally{await browser.close();fs.writeFileSync(output,JSON.stringify(report,null,2));}
 console.log(JSON.stringify({negotiation:report.negotiation,manual:report.manual,issues:report.issues,writes:report.writes,externalBlocked:report.externalBlocked}));
 if(report.issues.length||report.writes||report.negotiation!==scenarios.length||report.manual!==4)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1);});
