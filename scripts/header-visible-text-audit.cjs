/** Synthetic header label containment and word wrapping across sizes and profile states. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3114',role=process.env.RUN_ROLE||'admin',baseline=process.env.BASELINE==='1',output=process.env.AUDIT_OUTPUT||'/tmp/ef-header-visible-text.json';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);assert(['admin','user'].includes(role));
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const configurations=[
 ['standard',{fontSize:'md'}],['sm',{fontSize:'sm'}],['lg',{fontSize:'lg'}],['xl',{fontSize:'xl',highContrast:true}],
 ['hearing',{fontSize:'md',visualAlerts:true}],['vision',{fontSize:'xl',highContrast:true,largeCursor:true,audioGuide:true}],
 ['neuro',{fontSize:'lg',dyslexicFont:true,readingFont:'lexend',readingRuler:true,reducedMotion:true}],
 ['motor',{fontSize:'lg',largeCursor:true,reducedMotion:true}],
 ['combined',{fontSize:'xl',largeCursor:true,reducedMotion:true,visualAlerts:true}],
];
const rows=[],issues=[];let writes=0;
const widths=[320,360,390,480,600,768,960,1250,1366,1920];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of (process.env.AUDIT_LOCALE?[process.env.AUDIT_LOCALE]:['tr','en']))for(const [name,settings] of configurations){
 const c=await b.newContext({viewport:{width:390,height:850},locale:locale==='en'?'en-US':'tr-TR'}),prefs={theme:'dark',...settings};
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(p=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(p));if(window.speechSynthesis)window.speechSynthesis.speak=()=>{};}catch{}},prefs);
 await c.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='synthetic.supabase.invalid'){if(!['GET','HEAD'].includes(req.method()))writes++;return r.fulfill({status:401,contentType:'application/json',body:'{}'})}if(u.origin!==base)return r.abort();if(u.pathname==='/api/visitor-stats')return r.fulfill({status:200,body:'{}'});if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(req.method())){writes++;return r.fulfill({status:403,body:'{}'})}return r.continue()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 try{await p.goto(base+'/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__efFixtureReady===true);await p.evaluate(role=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:role==='admin'?'a':'member'})),role);await p.waitForFunction(f=>document.documentElement.dataset.fontSize===f,settings.fontSize);await p.waitForFunction(()=>!!document.querySelector('.ef-global-nav .ef-nav-links'));
 for(const width of widths){await p.setViewportSize({width,height:850});await p.waitForTimeout(75);
  const m=await p.evaluate(()=>{
   const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&!e.closest('[hidden],[aria-hidden=true],[inert],.sr-only')};
   const nav=document.querySelector('.ef-global-nav .ef-nav-links'),quick=document.querySelector('.ef-global-nav .ef-quick-bar')||document.querySelector('.ef-quick-bar:not(.ef-quick-bar-panel)');
   const labels=[...nav.querySelectorAll('a'),...quick.querySelectorAll('.ef-quick-current,.ef-profile-choice')].filter(visible);
   const outside=[],splits=[],short=[];
   for(const el of labels){const r=el.getBoundingClientRect();if(r.width<43.5||r.height<43.5)short.push({text:el.textContent, width:r.width,height:r.height});const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let t=walk.nextNode();t;t=walk.nextNode()){if(!visible(t.parentElement)||!t.textContent.trim())continue;for(const w of t.textContent.matchAll(/\S+/g)){const range=document.createRange();range.setStart(t,w.index);range.setEnd(t,w.index+w[0].length);const rects=[...range.getClientRects()].filter(v=>v.width>0&&v.height>0),tops=new Set(rects.map(v=>Math.round(v.top)));if(rects.some(b=>b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2))outside.push({text:el.textContent.trim(),word:w[0]});if(tops.size>1)splits.push({text:el.textContent.trim(),word:w[0]});}}
   }
   const fontButtons=[...quick.querySelectorAll('.ef-font-controls>button,.ef-quick-reset')].filter(visible);const controlRows=new Set(fontButtons.map(b=>Math.round(b.getBoundingClientRect().top))).size;return{outside,splits,short,controlRows,rootOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,quickHeight:quick.getBoundingClientRect().height,navHeight:nav.getBoundingClientRect().height,labels:labels.map(el=>el.textContent.trim())};
  });
  rows.push({role,locale,name,width,...m});if(m.outside.length||m.splits.length||m.short.length||m.rootOverflow>2||(!baseline&&width<=700&&m.controlRows!==1))issues.push({role,locale,name,width,...m});
  if(process.env.AUDIT_SCREENSHOTS&&locale==='tr'&&['standard','xl','combined','vision'].includes(name)&&[320,390].includes(width))await p.screenshot({path:process.env.AUDIT_SCREENSHOTS+'-'+role+'-'+name+'-'+width+'.png'});
 }
 if(!baseline){await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const a=await p.evaluate(async()=>{const r=await window.axe.run(document.querySelector('.ef-global-nav'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}))});if(a.length)issues.push({role,locale,name,axe:a});else rows.push({role,locale,name,axe:true});}
 if(errors.length)issues.push({role,locale,name,errors});
 }catch(e){issues.push({role,locale,name,error:String(e).slice(0,500),errors})}finally{await c.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
}}finally{await b.close();fs.writeFileSync(output,JSON.stringify({rows,issues,writes},null,2))}
console.log(JSON.stringify({checks:rows.length,issueCount:issues.length,writes}));if(writes||(!baseline&&issues.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
