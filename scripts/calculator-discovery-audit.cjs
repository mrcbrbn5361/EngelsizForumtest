/** Local synthetic browser only; no real data reads, writes, or external requests. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3117';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const env=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(env.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const routes=['balthazard','otv','erken-emeklilik','vergi-indirimi','engelli-ayligi','evde-bakim','kidem-ihbar'], rows=[];
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{for(const locale of ['tr','en'])for(const width of [320,390,960,1920]){
 const c=await b.newContext({viewport:{width,height:850},locale:locale==='en'?'en-US':'tr-TR'});
 try{
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,body:'{}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/',{waitUntil:'domcontentloaded'});
 const shortcut=p.locator('.ef-forum-shortcuts a[href="/hesaplama/balthazard"]');
 await shortcut.waitFor();assert.match(await shortcut.innerText(),/Balthazard/);
 assert((await shortcut.boundingBox()).height>=43.5);
 await shortcut.focus();await shortcut.press('Enter');
 await p.waitForURL(u=>u.pathname==='/hesaplama/balthazard');
 await p.locator('.ef-calc-detail').waitFor();
 await p.waitForFunction(()=>document.title.includes('Balthazard')&&document.querySelector('link[rel=canonical]')?.href==='https://engelsizforum.com/hesaplama/balthazard');
 assert.match(await p.locator('meta[name=description]').getAttribute('content'),locale==='en'?/not an official medical board report/:/resmî engelli sağlık kurulu raporu değildir/);
 await p.locator('.ef-calc-back').click();
 await p.waitForURL(u=>u.pathname==='/hesaplama');
 for(const route of routes){const card=p.locator('.ef-resource-grid .ef-resource-card[href="/hesaplama/'+route+'"]');await card.waitFor();assert((await card.boundingBox()).height>=43.5,route);}
 assert.match(await p.locator('.ef-resource-card[href="/hesaplama/balthazard"]').innerText(),/Balthazard/);
 await p.waitForFunction(()=>document.querySelector('meta[name=description]')?.content.includes('Balthazard'));
 assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://engelsizforum.com/hesaplama');
 assert((await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=2);
 assert.deepEqual(errors,[]);rows.push({locale,width,shortcut:true,allSeven:true,metadata:true});
 }finally{await c.close()}
 }}finally{await b.close()}
 console.log(JSON.stringify({checks:rows.length,rows}));
})().catch(e=>{console.error(e);process.exitCode=1});
