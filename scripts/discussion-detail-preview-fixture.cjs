/** Signed-in synthetic staff preview only. No real provider calls, no live data. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3027';if(!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base))throw Error('Local fixture only');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});const rows=[],issues=[];let attempted=0,liveAi=0;
try{for(const locale of ['tr','en'])for(const theme of (process.env.AUDIT_THEMES||'dark,light,sepia').split(',')){
const en=locale==='en',c=await browser.newContext({viewport:{width:1366,height:900}});
await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
await c.addInitScript(({theme,locale})=>{
 localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme}));
 window.__fixtureSpeech=[];window.__fixtureCancel=0;class FakeUtterance{constructor(text){this.text=text;this.lang=locale}}
 Object.defineProperty(window,'SpeechSynthesisUtterance',{value:FakeUtterance,configurable:true});
 Object.defineProperty(window,'speechSynthesis',{value:{speak:u=>window.__fixtureSpeech.push(u.text),cancel:()=>window.__fixtureCancel++},configurable:true});
},{theme,locale});
await c.route('**/*',async r=>{const u=r.request().url(),method=r.request().method();
 if(u.includes('synthetic.supabase.invalid')){if(!['GET','HEAD','OPTIONS'].includes(method))attempted++;return r.fulfill({status:200,contentType:'application/json',body:'[]'})}
 if(u.startsWith(base)&&/\/api\/(summarize|yeterly\/tts|ai\/mention)/.test(u)){liveAi++;return r.fulfill({status:403,body:'{}'})}
 if(!u.startsWith(base)&&/^https?:/.test(u))return r.abort();return r.continue();
});
const p=await c.newPage();p.setDefaultTimeout(10000);try{
await p.goto(base+'/discussions/fixture-topic',{waitUntil:'domcontentloaded',timeout:90000});
await p.getByRole('heading',{name:/Fixture public discussion/}).first().waitFor({timeout:15000});await p.waitForSelector('html[data-theme="'+theme+'"]',{timeout:15000});
const section=p.locator('.ef-discussion-detail');const like=section.getByRole('button',{name:new RegExp(en?'^Like':'^Beğen')});assert(await like.isDisabled());
const solution=section.getByRole('button',{name:en?'Mark as Solution':'Çözüm Olarak İşaretle',exact:true});assert(await solution.isDisabled());
const send=section.getByRole('button',{name:en?'Send Message':'Mesajı Gönder',exact:true});assert(await send.isDisabled());
assert(await section.getByRole('button',{name:en?'Record Voice Message':'Sesli Mesaj Kaydet',exact:true}).isDisabled());
const summary=section.getByRole('button',{name:en?'Show local excerpt':'Yerel özeti göster',exact:true});await summary.click();assert.equal(await section.getByRole('button',{name:en?'Hide Summary':'Özeti Gizle',exact:true}).getAttribute('aria-expanded'),'true');
await section.getByText(en?'Extracted text summary':'Metinden seçilen özet',{exact:true}).waitFor();
await section.getByRole('button',{name:en?'Listen to Summary':'Özeti Dinle',exact:true}).click();
assert.match((await p.evaluate(()=>window.__fixtureSpeech)).at(-1),/synthetic discussion/);assert(!/base64/.test((await p.evaluate(()=>window.__fixtureSpeech)).at(-1)));
await section.getByRole('button',{name:en?'Stop Audio':'Sesi Durdur',exact:true}).first().click();assert(await p.evaluate(()=>window.__fixtureCancel)>0);
await section.getByRole('button',{name:en?'Hide Summary':'Özeti Gizle',exact:true}).click();
const inline=section.locator('audio.ef-discussion-inline-audio').first();await inline.waitFor();await inline.evaluate(a=>a.play());assert.equal(await inline.evaluate(a=>a.paused),false);await inline.evaluate(a=>a.pause());
await section.getByRole('button',{name:en?'Quote':'Alıntı Yap',exact:true}).first().click();const input=section.locator('#discussion-reply-text');
assert(await input.evaluate(el=>document.activeElement===el));assert.match(await input.inputValue(),/\[QUOTE=/);assert(!/base64/.test(await input.inputValue()));assert(await send.isDisabled());
for(const w of [320,390,768,960,1024,1250,1366,1920]){await p.setViewportSize({width:w,height:900});await p.waitForTimeout(90);const over=await p.evaluate(()=>{const m=document.querySelector('#main-content');return Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,m.scrollWidth-m.clientWidth)});rows.push({locale,theme,w,over});if(over>2)issues.push({locale,theme,w,over})}
await p.setViewportSize({width:390,height:900});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const violations=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,targets:v.nodes.map(n=>n.target)}))});if(violations.length)issues.push({locale,theme,violations});
rows.push({locale,theme,behavior:'local summary, browser speech stub, synthetic WAV, quote focus and all mutation controls off'});
}catch(e){issues.push({locale,theme,error:e.message})}finally{await c.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-discussion-detail.json',JSON.stringify({rows,issues,attempted,liveAi},null,2));console.log(JSON.stringify({locale,theme,rows:rows.length,issues:issues.length,attempted,liveAi}))}
}

}finally{await browser.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-discussion-detail.json',JSON.stringify({rows,issues,attempted,liveAi},null,2))}
assert.equal(liveAi,0);assert.equal(attempted,0);console.log(JSON.stringify({passed:rows.length,issues,attempted,liveAi},null,2));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
