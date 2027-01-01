/** V63 rendered metadata audit. Only synthetic localhost; no external network. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.BASE_URL||'http://127.0.0.1:3120';
const output=process.env.AUDIT_OUTPUT||'/tmp/ef-v63-rendered-metadata.json';
const repo=process.env.METADATA_REPO||process.cwd();
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const env=fs.readFileSync(path.join(repo,'.env.local'),'utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.ok(env,'Missing synthetic environment guard');
assert.equal(new URL(env.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');

const cases=[
 {route:'/',file:'home',key:'metadata'},
 {route:'/discussions',file:'discussions',key:'metadata.list',brand:true},
 {route:'/hesaplama',file:'calcHub',key:'metadata'},
 {route:'/hesaplama/balthazard',file:'calcBalthazard',key:'metadata',og:'ogDescription',twTitle:'twitterTitle',twDesc:'ogDescription'},
 {route:'/hesaplama/erken-emeklilik',file:'calcEmeklilik',key:'earlyRetirement.meta',twTitle:'twitterTitle',twDesc:'twitterDescription'},
 {route:'/hesaplama/engelli-ayligi',file:'calcAylik',key:'disabilityPension.meta',og:'ogDescription',twTitle:'twitterTitle',twDesc:'twitterDescription'},
 {route:'/hesaplama/evde-bakim',file:'calcAylik',key:'homeCare.meta',og:'ogDescription',twTitle:'twitterTitle',twDesc:'twitterDescription'},
 {route:'/hesaplama/kidem-ihbar',file:'calcEmeklilik',key:'severance.meta',og:'ogDescription',twTitle:'twitterTitle',twDesc:'twitterDescription'},
 {route:'/hesaplama/vergi-indirimi',file:'calcVergi',key:'incomeTax.meta',og:'shortDescription',twTitle:'twitterTitle',twDesc:'shortDescription'},
];
function expected(locale,c){
 const json=JSON.parse(fs.readFileSync(path.join(repo,'messages',locale,c.file+'.json'),'utf8'));
 const meta=c.key.split('.').reduce((value,k)=>value[k],json);
 assert.ok(meta?.title&&meta?.description,'Missing current translation: '+c.route+' '+locale);
 for(const key of [c.og,c.twTitle,c.twDesc].filter(Boolean))assert.ok(meta[key],'Missing social translation: '+key);
 const title=meta.title+(c.brand?' | EngelsizForum':'');
 return {title,description:meta.description,canonical:'https://engelsizforum.com'+c.route,ogTitle:title,ogDescription:c.og?meta[c.og]:meta.description,ogUrl:'https://engelsizforum.com'+c.route,ogLocale:locale==='en'?'en_US':'tr_TR',ogType:'website',ogImage:'https://engelsizforum.com/og-image.png',ogSite:'EngelsizForum',twCard:'summary_large_image',twTitle:c.twTitle?meta[c.twTitle]:title,twDescription:c.twDesc?meta[c.twDesc]:meta.description,twImage:'https://engelsizforum.com/og-image.png'};
}
async function read(page){
 return page.evaluate(()=>{
  const attrs=(selector,attribute)=>[...document.querySelectorAll(selector)].map(e=>attribute?e.getAttribute(attribute):e.textContent);
  const og=name=>attrs('meta[property="og:'+name+'"]','content');
  const tw=name=>attrs('meta[name="twitter:'+name+'"]','content');
  return {
   lang:document.documentElement.lang,documentTitle:document.title,
   title:[...document.querySelectorAll('title')].filter(e=>e.namespaceURI==='http://www.w3.org/1999/xhtml').map(e=>e.textContent),description:attrs('meta[name="description"]','content'),canonical:attrs('link[rel="canonical"]','href'),
   ogTitle:og('title'),ogDescription:og('description'),ogUrl:og('url'),ogLocale:og('locale'),ogImage:og('image'),ogType:og('type'),ogSite:og('site_name'),
   twCard:tw('card'),twTitle:tw('title'),twDescription:tw('description'),twImage:tw('image'),
   robots:attrs('meta[name="robots"]','content'),
   hreflang:attrs('link[rel="alternate"][hreflang]','hreflang'),
  };
 });
}
async function verifyPage(page,locale,c){
 const want=expected(locale,c);
 await page.waitForFunction(title=>document.title===title&&document.querySelector('meta[property="og:image"]'),want.title,{timeout:12000});
 const got=await read(page),failures=[];
 if(got.lang!==locale)failures.push('html lang mismatch');
 if(got.documentTitle!==want.title)failures.push('document.title mismatch');
 for(const [key,value] of Object.entries(want)){
  // Next serializes the origin-only homepage URL without a slash; both URLs identify the identical root.
  const equal = got[key].length===1 && ((key==='canonical'||key==='ogUrl') ? new URL(got[key][0]).href===new URL(value).href : got[key][0]===value);
  if(!equal)failures.push(key+' expected exactly '+JSON.stringify(value)+'; got '+JSON.stringify(got[key]));
 }
 const directives=(got.robots[0]||'').split(',').map(s=>s.trim().toLowerCase());
 if(got.robots.length!==1||!directives.includes('noindex')||!directives.includes('nofollow')||directives.includes('index')||directives.includes('follow'))failures.push('Expected one preview robots noindex, nofollow');
 if(got.hreflang.length)failures.push('Unexpected language alternate links on cookie-only route');
 if(!want.title.trim())failures.push('Empty title');
 return {route:c.route,locale,expected:want,actual:got,failures};
}
const report={checks:0,rows:[],issues:[],blockedWrites:0,blockedExternal:0};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const byLocale={};
  for(const locale of ['tr','en']){
   const context=await browser.newContext({viewport:{width:1280,height:850},locale:locale==='tr'?'tr-TR':'en-US'});
   await context.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
   await context.addInitScript(()=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));});
   await context.route('**/*',r=>{
    const req=r.request(),u=new URL(req.url()),method=req.method();
    if(!['GET','HEAD','OPTIONS'].includes(method)){report.blockedWrites++;return r.fulfill({status:403,body:'{}'});}
    if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:200,contentType:'application/json',body:'[]'});
    if(u.origin!==base){report.blockedExternal++;return r.abort();}
    return r.continue();
   });
   const p=await context.newPage(),errors=[];
   p.on('pageerror',error=>errors.push(error.message));byLocale[locale]=[];
   try{
    for(const c of cases){
     try{
      const response=await p.goto(base+c.route,{waitUntil:'domcontentloaded'});
      assert.equal(response?.status(),200);
      assert.equal(new URL(p.url()).pathname,c.route);
      const row=await verifyPage(p,locale,c);
      row.mode='direct';report.rows.push(row);report.checks++;
      byLocale[locale].push(row.actual.title[0]);
      if(row.failures.length)report.issues.push({locale,route:c.route,failures:row.failures});
     }catch(error){report.issues.push({locale,route:c.route,error:String(error).slice(0,1000)});}
    }
    if(byLocale[locale].length===cases.length&&new Set(byLocale[locale]).size!==cases.length)report.issues.push({locale,error:'Repeated route title'});
    // Check the real App Router link transition and return to the hub. The
    // route metadata must replace—not accumulate on the previous page.
    try{
     const hub=cases.find(c=>c.route==='/hesaplama'),balthazard=cases.find(c=>c.route==='/hesaplama/balthazard');
     await p.goto(base+hub.route,{waitUntil:'domcontentloaded'});
     await p.waitForFunction(()=>window.__efFixtureReady===true,null,{timeout:12000});
     await p.locator('main a[href="/hesaplama/balthazard"]').first().click();
     await p.waitForURL(base+balthazard.route);
     const forward=await verifyPage(p,locale,balthazard);
     forward.mode='client-forward';report.rows.push(forward);report.checks++;
     if(forward.failures.length)report.issues.push({locale,route:balthazard.route,mode:forward.mode,failures:forward.failures});
     await p.goBack();
     await p.waitForURL(base+hub.route);
     const back=await verifyPage(p,locale,hub);
     back.mode='back';report.rows.push(back);report.checks++;
     if(back.failures.length)report.issues.push({locale,route:hub.route,mode:back.mode,failures:back.failures});
    }catch(error){report.issues.push({locale,mode:'navigation',error:String(error).slice(0,1000)});}
    if(errors.length)report.issues.push({locale,error:'pageerror',errors});
   }finally{await context.close();fs.writeFileSync(output,JSON.stringify(report,null,2));}
  }
  if(byLocale.tr?.length===cases.length&&byLocale.en?.length===cases.length){
   for(let i=0;i<cases.length;i++)if(byLocale.tr[i]===byLocale.en[i])report.issues.push({route:cases[i].route,error:'TR and EN route titles must differ'});
  }
 }finally{await browser.close();fs.writeFileSync(output,JSON.stringify(report,null,2));}
 console.log(JSON.stringify({checks:report.checks,issues:report.issues,blockedWrites:report.blockedWrites,blockedExternal:report.blockedExternal}));
 if(report.issues.length||report.blockedWrites||report.checks!==22)process.exitCode=1;
})().catch(error=>{console.error(error);process.exit(1);});
