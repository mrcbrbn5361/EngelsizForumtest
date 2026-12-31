/** Synthetic public topic preview for signed-out visitors. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3031';if(!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base))throw Error('Local fixture only');
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});const rows=[],issues=[];let remote=0;
try{for(const locale of ['tr','en']){const en=locale==='en',c=await b.newContext({viewport:{width:390,height:900}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));await c.route('**/*',r=>{let url=r.request().url();if(url.includes('synthetic.supabase.invalid'))return r.fulfill({status:200,contentType:'application/json',body:'[]'});if(url.startsWith(base)&&/\/api\/(summarize|yeterly\/tts|ai\/mention)/.test(url)){remote++;return r.fulfill({status:403,body:'{}'})}if(!url.startsWith(base)&&/^https?:/.test(url))return r.abort();return r.continue()});const p=await c.newPage();p.setDefaultTimeout(15000);
try{await p.goto(base+'/discussions/fixture-topic',{waitUntil:'domcontentloaded',timeout:90000});const detail=p.locator('.ef-discussion-detail:visible').first();await detail.waitFor();
const login=detail.getByRole('link',{name:en?'Log In / Sign Up':'Giriş Yap / Kayıt Ol',exact:true});await login.waitFor();assert.match(await login.getAttribute('href'),/returnTo=%2Fdiscussions%2F40000000/);
assert.equal(await detail.locator('#discussion-reply-text').count(),0);
assert(await detail.getByRole('button',{name:new RegExp(en?'^Like':'^Beğen')}).isDisabled());
await detail.getByRole('button',{name:en?'Show local excerpt':'Yerel özeti göster',exact:true}).click();
await detail.getByText(en?'Extracted text summary':'Metinden seçilen özet',{exact:true}).waitFor();
await detail.getByRole('button',{name:en?'Hide Summary':'Özeti Gizle',exact:true}).click();
for(const w of [320,390,768,960,1024,1250,1366,1920]){await p.setViewportSize({width:w,height:900});await p.waitForTimeout(70);assert(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth<=2));rows.push({locale,w})}
await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const violations=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,targets:v.nodes.map(n=>n.target)}))});if(violations.length)issues.push({locale,violations});
rows.push({locale,gate:'sign-in return target, preview local summary, no reply field'});
}catch(e){issues.push({locale,error:e.message})}finally{await c.close()}
}}finally{await b.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-discussion-anon.json',JSON.stringify({rows,issues,remote},null,2))}
assert.equal(remote,0);console.log(JSON.stringify({passed:rows.length,issues,remote},null,2));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
