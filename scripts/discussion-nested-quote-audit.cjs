/** Synthetic forum nested quote, text-to-speech stub and reduced-motion audit. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3120',output=process.env.AUDIT_OUTPUT||'/tmp/ef-nested-quote.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const env=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(l=>l.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(env.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const rows=[],issues=[];let writes=0,aiCalls=0;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const locale of process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en'])for(const theme of process.env.AUDIT_THEME?[process.env.AUDIT_THEME]:['dark','light','sepia'])for(const fontSize of process.env.AUDIT_FONT?[process.env.AUDIT_FONT]:['md','xl'])for(const [system,site] of [[false,false],[true,false],[false,true],[true,true]]){
 const en=locale==='en',prefs={theme,fontSize,highContrast:fontSize==='xl',reducedMotion:site},c=await b.newContext({viewport:{width:390,height:850},reducedMotion:system?'reduce':'no-preference'});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{
  localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));
  window.__efQuoteSpeech=[];window.__efQuoteScroll=[];
  class FakeUtterance{constructor(text){this.text=text}}
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:FakeUtterance,configurable:true});Object.defineProperty(window,'speechSynthesis',{value:{speak:u=>window.__efQuoteSpeech.push(u.text),cancel:()=>{}},configurable:true});
  const original=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(options){if(this.id==='discussion-reply-text')window.__efQuoteScroll.push(options?.behavior||'auto');return original.call(this,options)};
 },prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url()),method=req.method();if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD','OPTIONS'].includes(method))writes++;return r.fulfill({status:200,contentType:'application/json',body:'[]'})}if(u.origin!==base)return r.abort();if(/\/api\/(summarize|yeterly\/tts|ai\/mention)/.test(u.pathname)){aiCalls++;return r.fulfill({status:403,body:'{}'})}if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method)){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
 const row=(name,extra={})=>rows.push({locale,theme,fontSize,system,site,name,...extra});
 try{
  await p.goto(base+'/discussions/fixture-nested-quote',{waitUntil:'domcontentloaded'});const main=p.locator('.ef-discussion-detail');await main.getByRole('heading',{name:/Fixture nested quote discussion/}).waitFor();await p.waitForFunction(v=>document.documentElement.dataset.fontSize===v,fontSize);
  const outer=main.locator('blockquote.ef-discussion-quote').first();await outer.waitFor();assert.match(await outer.innerText(),/Outer Author/);assert.equal(await outer.locator('blockquote').count(),1);const inner=outer.locator('blockquote');assert.match(await inner.innerText(),/Inner Author/);assert.match(await inner.innerText(),/INNER SYNTHETIC TEXT/);assert.match(await outer.innerText(),/OUTER TAIL/);assert(!await outer.innerText().then(t=>t.includes('AFTER QUOTE')));row('nested boundaries and trailing text');
  const quote=main.getByRole('button',{name:en?'Quote':'Alıntı Yap',exact:true}).first();await quote.waitFor();await quote.click();const input=main.locator('#discussion-reply-text');assert(await input.evaluate(e=>document.activeElement===e));const draft=await input.inputValue();assert.match(draft,/\[QUOTE="Outer Author"\]/);assert.match(draft,/\[QUOTE="Inner Author"\]/);assert.equal((draft.match(/\[QUOTE=/g)||[]).length,(draft.match(/\[\/QUOTE\]/g)||[]).length);assert(!draft.includes('base64'));assert(await main.getByRole('button',{name:en?'Send Message':'Mesajı Gönder',exact:true}).isDisabled());row('quote draft preserves nesting, strips audio and remains unsent');
  const behavior=await p.evaluate(()=>window.__efQuoteScroll.at(-1));assert.equal(behavior,system||site?'instant':'smooth');row('system or site reduced-motion controls quote scroll',{behavior});
  await main.getByRole('button',{name:en?'Listen':'Sesli Dinle',exact:true}).first().click();const speech=(await p.evaluate(()=>window.__efQuoteSpeech)).at(-1);assert.match(speech,/Outer Author/);assert.match(speech,/Inner Author/);assert(speech.indexOf('Outer Author')<speech.indexOf('Inner Author'));assert(speech.indexOf('INNER SYNTHETIC TEXT')<speech.indexOf('OUTER TAIL'));assert(speech.indexOf('OUTER TAIL')<speech.indexOf('AFTER QUOTE'));assert(!speech.includes('base64'));row('speech reads nested bylines, end boundaries and content in order');
  // Full sizes on the two representative contrasting motion configurations.
  if(system===site){for(const [width,height] of [[320,640],[390,850],[667,375],[768,850],[960,850],[1024,850],[1366,900],[1920,1080]]){await p.setViewportSize({width,height});await p.waitForTimeout(45);const g=await outer.evaluate(el=>{const d=document.documentElement,f=document.querySelector('#site-footer'),r=el.getBoundingClientRect();return {overflow:d.scrollWidth-d.clientWidth,local:el.scrollWidth-el.clientWidth,footerGap:d.scrollHeight-(f.getBoundingClientRect().bottom+scrollY),left:r.left,right:r.right}});assert(g.overflow<=2&&g.local<=2&&g.footerGap<=3&&g.left>=-1&&g.right<=width+1,JSON.stringify(g));row('nested quote reflow and footer',{width,height})}}
  assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,theme,fontSize,system,site,error:String(e).slice(0,1200),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes,aiCalls},null,2))}
}
}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes,aiCalls},null,2))}
console.log(JSON.stringify({checks:rows.length,issues,writes,aiCalls}));if(issues.length||writes||aiCalls)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
