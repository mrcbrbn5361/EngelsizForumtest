/** Synthetic local browser test only: no external requests or writes. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:3113';
assert.match(base, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const env = fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).find(l => l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(env.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname, 'synthetic.supabase.invalid');
const rows = [];
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium', args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    for (const locale of ['tr','en']) for (const width of [320,390,960,1920]) {
      const en = locale === 'en';
      const c = await browser.newContext({viewport:{width,height:850},locale:en?'en-US':'tr-TR'});
      try {
        await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
        await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
        await c.route('**/*',r=>{
          const req=r.request(),u=new URL(req.url());
          if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{}'});
          if(u.origin!==base)return r.abort();
          if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{}'});
          if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});
          return r.continue();
        });
        const p = await c.newPage(), errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        await p.goto(base+'/hesaplama/otv',{waitUntil:'domcontentloaded'});
        await p.waitForFunction(()=>window.WebMCP?.getRegisteredTools?.().length===31);
        const main=p.locator('.ef-calc-detail');
        const field=main.locator('#calc-otv-form-priceLabel');
        assert.match(await p.title(),/2027.*2026/);
        assert.match(await p.locator('meta[name="description"]').getAttribute('content'),en?/historical 2026/:/tarihsel 2026/);
        assert.match(await main.locator('[data-otv-reference-value]').innerText(),en?/3,673,700/:/3\.673\.700/);
        assert.match(await main.locator('.ef-calc-meta').innerText(),en?/2,873,900/:/2\.873\.900/);
        assert.equal(await main.getByRole('link',{name:/2027.*(Gazete|Gazette)/}).getAttribute('href'),'https://www.resmigazete.gov.tr/eskiler/2026/12/20261231M5-11.pdf#page=1');
        assert.match(await main.innerText(),en?/2026 model tax assumptions/:/2026 modelinin vergi varsayımları/);
        assert(!/2[,.]873[,.]972/.test(await main.innerText()));
        for(const [price,relation,exceeds] of [[2873899,'below',false],[2873900,'below',false],[2873901,'below',true],[3673699,'below',true],[3673700,'at',true],[3673701,'above',true]]) {
          await field.fill(String(price));
          await p.waitForFunction(([rel,over,en])=>{
            const e=document.querySelector('[data-otv-reference-relation]'),s=document.querySelector('[data-calculation-summary]');
            const exceeded=en?/2026 THRESHOLD EXCEEDED/:/2026 SINIRI AŞILDI/;
            return e?.getAttribute('data-otv-reference-relation')===rel&&s&&exceeded.test(s.textContent)===over;
          },[relation,exceeds,en]);
          const out=main.locator('#ef-calc-output');
          assert.match(await out.innerText(),en?/does not determine exemption eligibility/:/İstisnaya uygunluk veya satış fiyatı belirlenmez/);
          if(relation==='at')assert.match(await out.innerText(),en?/Verify the equality case/:/Eşitlik durumunu vergi dairesinden doğrulayın/);
          if(exceeds)assert.match(await out.innerText(),en?/Recorded 2026 model cap exceeded/:/Kayıtlı 2026 model tavanı aşılıyor/);
          assert.equal(await main.evaluate(e=>Math.max(e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-document.documentElement.clientWidth))<=2,true);
          rows.push({locale,width,price,relation,exceeds});
        }
        await field.fill('-1');
        await p.waitForFunction(()=>!document.querySelector('[data-otv-reference-relation]'));
        await main.locator('.ef-calc-reset').click();
        await p.waitForFunction(()=>document.querySelector('#calc-otv-form-priceLabel')?.value==='1850000'&&document.querySelector('[data-otv-reference-relation]')?.getAttribute('data-otv-reference-relation')==='below');
        assert.deepEqual(errors,[]);
      } finally {await c.close()}
    }
  } finally{await browser.close()}
  console.log(JSON.stringify({checks:rows.length,rows}));
})().catch(e=>{console.error(e);process.exitCode=1});
