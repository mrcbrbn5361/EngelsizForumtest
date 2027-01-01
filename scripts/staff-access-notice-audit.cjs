/** Synthetic display-only access states. No real sign-in, permission change or data mutation. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3086',role=process.env.RUN_ROLE||'user';assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);assert(['user','moderator'].includes(role));
const env=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));assert.equal(new URL(env.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const paths=role==='user'?['/admin','/admin/content','/admin/users','/admin/categories']:['/admin/users','/admin/categories'],states=role==='user'?['out','loading','member']:['moderator'],rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en']))for(const prefs of ['dark','light','sepia'].flatMap(theme=>[{theme,fontSize:'md',highContrast:false},{theme,fontSize:'xl',highContrast:true}]).filter(p=>!process.env.AUDIT_THEME||p.theme===process.env.AUDIT_THEME).filter(p=>!process.env.AUDIT_FONT||p.fontSize===process.env.AUDIT_FONT)){
 const en=locale==='en',c=await b.newContext({viewport:{width:390,height:850},locale:en?'en-US':'tr-TR'});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));},prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:401,contentType:'application/json',body:'{"message":"Synthetic session"}'});if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,contentType:'application/json',body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method()))return r.fulfill({status:403,body:'{}'});return r.continue()});
 for(const path of paths){const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 try{await p.goto(base+path,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await p.waitForFunction(p=>document.documentElement.dataset.fontSize===p.fontSize&&document.documentElement.dataset.theme===p.theme,prefs);
 for(const state of states){const row={role,locale,...prefs,path,state};await p.evaluate(state=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:state})),state);await p.waitForFunction(state=>window.__efFixtureMode===state,state);
 const gate=p.locator(role==='user'?'section[aria-labelledby="staff-access-heading"]':'section[aria-labelledby="administrator-required-heading"]');await gate.waitFor();assert.equal(await p.locator('.ef-admin-modal[open]').count(),0);
 if(role==='user'){
  assert.equal(await gate.getByRole('heading',{name:en?'Staff workspace':'Yönetim alanı',exact:true}).count(),1);assert.equal(await p.locator('.ef-staff-nav').count(),0);
  const signIn=gate.getByRole('link',{name:en?'Sign in':'Giriş yap',exact:true}),help=gate.getByRole('link',{name:en?'Help centre':'Yardım merkezi',exact:true});
  if(state==='out'){await signIn.waitFor();const url=new URL(await signIn.getAttribute('href'),base);assert.equal(url.pathname,'/login');assert.equal(url.searchParams.get('redirectTo'),path);assert.equal(await help.count(),0);}
  else if(state==='loading'){await gate.getByRole('status').waitFor();assert.equal(await gate.getAttribute('aria-busy'),'true');assert.equal(await signIn.count(),0);}
  else{await gate.getByRole('heading',{name:en?'Staff access could not be verified':'Yönetim erişimi doğrulanamadı',exact:true}).waitFor();await help.waitFor();assert.equal(await signIn.count(),0);assert.equal(await help.getAttribute('href'),'/help');}
 }else{await gate.getByRole('heading',{name:en?'Administrator access required.':'Yönetici yetkisi gerekli.',exact:true}).waitFor();assert.equal(await gate.getByRole('link',{name:en?'Return to moderation':'Moderasyona dön',exact:true}).getAttribute('href'),'/admin/content');assert.equal(await p.locator('.ef-staff-nav a[href="/admin/users"],.ef-staff-nav a[href="/admin/categories"]').count(),0);}
 rows.push({...row,notice:true});
 for(const width of [320,390,768,960,1024,1250,1366,1920]){await p.setViewportSize({width,height:850});await p.waitForTimeout(40);const m=await gate.evaluate(e=>({overflow:Math.max(e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-document.documentElement.clientWidth),small:[...e.querySelectorAll('a')].filter(a=>a.getBoundingClientRect().height<43.5).map(a=>a.textContent)}));if(m.overflow>2||m.small.length)issues.push({...row,width,m});else rows.push({...row,width});}
 await p.setViewportSize({width:390,height:850});if(!await p.evaluate(()=>!!window.axe))await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const findings=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}));});if(findings.length)issues.push({...row,findings});else rows.push({...row,axe:true});
 }
 assert.deepEqual(errors,[]);
 }catch(e){issues.push({role,locale,...prefs,path,error:e.message,errors});}finally{await p.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v35-gates.json',JSON.stringify({rows,issues},null,2));}
 }
 await c.close();
}}finally{await b.close();}
console.log(JSON.stringify({role,checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
