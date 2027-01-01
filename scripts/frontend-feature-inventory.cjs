/** Read-only local frontend inventory. Counts rendered controls, not claimed product features.
 * Only use an exact preview build with synthetic data; no submission, real account or external URL.
 */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:3028';if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local preview only');
const envFile=fs.readFileSync('.env.local','utf8');const dbUrl=envFile.split(/\r?\n/).find(line=>line.startsWith('NEXT_PUBLIC_SUPABASE_URL='))?.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'');
if(!dbUrl||new URL(dbUrl).hostname!=='synthetic.supabase.invalid')throw Error('Synthetic database fixture required');
const output=process.env.AUDIT_OUTPUT||'/tmp/ef-feature-inventory.json';
function pages(dir,rel=''){const result=[];for(const item of fs.readdirSync(dir,{withFileTypes:true})){if(item.isDirectory()&&!item.name.startsWith('_'))result.push(...pages(path.join(dir,item.name),rel+'/'+item.name));else if(item.name==='page.tsx')result.push(rel||'/')}return result}
const templates=pages(path.join(process.cwd(),'app')).filter(r=>!r.startsWith('/fixture-')).sort(),routes=templates.filter(r=>!r.includes('[')),rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const lang of (process.env.AUDIT_LANGS||'tr,en').split(',')){
const c=await b.newContext({viewport:{width:1366,height:900}});await c.addCookies([{name:'NEXT_LOCALE',value:lang,url:base}]);await c.addInitScript(()=>{try{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({theme:'dark'}))}catch{}});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.supabase.invalid')return r.fulfill({status:200,contentType:'application/json',headers:{'content-range':'0-0/0'},body:'[]'});return u.origin===base?r.continue():r.abort()});
for(const route of routes){const p=await c.newPage();p.setDefaultTimeout(12000);try{
 const resp=await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:45000});if(route==='/auth'||route==='/auth/callback')await p.waitForURL(u=>u.pathname==='/login',{timeout:8000}).catch(()=>{});if(route==='/developer')await p.waitForURL(u=>u.pathname==='/developers',{timeout:8000}).catch(()=>{});
 await p.waitForSelector('html[data-theme="dark"]');await p.waitForTimeout(250);
 const row=await p.evaluate(()=>{const root=document.getElementById('main-content')||document.querySelector('main')||document.body;
 const visible=e=>{const rect=e.getBoundingClientRect(),style=getComputedStyle(e);return rect.width>0&&rect.height>0&&style.display!=='none'&&style.visibility!=='hidden'&&!e.closest('[hidden],[aria-hidden=true],.sr-only,dialog:not([open])')};
 const clean=v=>String(v||'').replace(/\s+/g,' ').trim().slice(0,120);
 const name=e=>clean(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>document.getElementById(id)?.textContent).join(' ')||Array.from(e.labels||[]).map(l=>l.textContent).join(' ')||e.getAttribute('title')||e.textContent||e.getAttribute('placeholder'));
 const href=e=>{if(!e.matches('a[href]'))return null;try{const u=new URL(e.href);if(u.origin!==location.origin)return '[external]';return u.pathname+(u.hash||'');}catch{return '[non-http]'}};
 const control=e=>({role:e.getAttribute('role')||({A:'link',BUTTON:'button',SELECT:'select',TEXTAREA:'textarea',INPUT:e.getAttribute('type')||'input'}[e.tagName]||e.tagName.toLowerCase()),name:name(e),destination:href(e),disabled:e.matches(':disabled,[aria-disabled=true]'),selected:e.getAttribute('aria-pressed')??e.getAttribute('aria-selected')??e.getAttribute('aria-expanded')??null,options:e.tagName==='SELECT'?Array.from(e.options).map(o=>clean(o.textContent)).slice(0,100):undefined});
 const elements=scope=>Array.from(scope.querySelectorAll('a[href],button,input:not([type=hidden]),textarea,select,[role=tab],[role=menuitem],[role=switch],[role=checkbox],[role=radio],[role=button]')).filter(visible).map(control);
 const global=Array.from(document.querySelectorAll('header,footer')).filter(e=>!root.contains(e)).flatMap(elements);
 const seen=new Set();const unique=controls=>controls.filter(e=>{const key=JSON.stringify([e.role,e.name,e.destination]);if(seen.has(key))return false;seen.add(key);return true});
 const controls=unique(elements(root));seen.clear();const shared=unique(global);
 return{finalPath:location.pathname,heading:clean(root.querySelector('h1')?.textContent),headings:Array.from(root.querySelectorAll('h1,h2,h3')).filter(visible).map(e=>({level:e.tagName,name:clean(e.textContent)})),controls,shared,forms:root.querySelectorAll('form').length,unnamed:controls.filter(e=>!e.name).length,visibleDialogs:Array.from(root.querySelectorAll('[role=dialog],dialog[open]')).filter(visible).length,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
 });rows.push({route,locale:lang,http:resp?.status(),...row});
 }catch(e){issues.push({route,locale:lang,error:String(e.message).slice(0,200)})}finally{await p.close().catch(()=>{})}
 fs.writeFileSync(output,JSON.stringify({templates,rows,issues},null,2));
}
await c.close();
}}finally{await b.close()}
const totals={sourceTemplates:templates.length,staticTemplates:routes.length,dynamicTemplates:templates.filter(r=>r.includes('[')),renderedRouteStates:rows.length,visibleDistinctControlsByLocale:{},issues:issues.length};
for(const lang of [...new Set(rows.map(r=>r.locale))]){const states=rows.filter(r=>r.locale===lang);const shared=new Set(states.flatMap(r=>r.shared.map(c=>JSON.stringify([c.role,c.name,c.destination]))));const finalPaths=new Map();for(const state of states)if(!finalPaths.has(state.finalPath))finalPaths.set(state.finalPath,state);totals.visibleDistinctControlsByLocale[lang]={routeControls:states.reduce((n,r)=>n+r.controls.length,0),distinctFinalPaths:finalPaths.size,routeControlsAfterRedirectDedup:[...finalPaths.values()].reduce((n,r)=>n+r.controls.length,0),sharedNavigationControls:shared.size,unnamed:states.reduce((n,r)=>n+r.unnamed,0)}}
fs.writeFileSync(output,JSON.stringify({totals,templates,rows,issues},null,2));console.log(JSON.stringify(totals,null,2));assert.equal(issues.length,0);
})().catch(e=>{console.error(e);process.exit(1)});
