/** Local synthetic forum directory and navigation target audit, no live data. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:3052';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):/);
const line=fs.readFileSync('.env.local','utf8').split(/\r?\n/).find(x=>x.startsWith('NEXT_PUBLIC_SUPABASE_URL='));
assert.equal(new URL(line.split('=').slice(1).join('=').replace(/^['"]|['"]$/g,'')).hostname,'synthetic.supabase.invalid');
const root={id:'20000000-0000-4000-8000-000000000001',slug:'fixture-category',name:'Fixture category',description:'Synthetic root',sort_order:1,topic_count:1,parent_id:null,is_private:false};
const child={...root,id:'20000000-0000-4000-8000-000000000002',slug:'fixture-child',name:'Fixture child category',parent_id:root.id};
const rows=[],issues=[];
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const locale of ['tr','en'])for(const theme of ['dark','light','sepia'])for(const high of [false,true]){
 const en=locale==='en',c=await b.newContext({viewport:{width:390,height:850}});
 await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);
 await c.addInitScript(prefs=>{localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true}));localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify(prefs));},{theme,highContrast:high,fontSize:high?'xl':'md'});
 let dataMode='rich',externalRequests=0;
 await c.route('**/*',r=>{const u=new URL(r.request().url()),method=r.request().method();
  if(u.hostname==='synthetic.supabase.invalid'){
   if(!['GET','HEAD'].includes(method))return r.fulfill({status:403,contentType:'application/json',body:'{}'});
   const table=u.pathname.split('/').at(-1),data=table==='categories'?(dataMode==='rich'?[root,child]:dataMode==='root'?[root]:[]):[];
   return r.fulfill({status:200,contentType:'application/json',headers:{'content-range':data.length?`0-${data.length-1}/${data.length}`:'*/0'},body:method==='HEAD'?'':JSON.stringify(data)});
  }
  if(u.origin!==base){externalRequests++;return r.abort();}
  if(u.pathname==='/api/forum-home'){
   const mode=u.searchParams.get('mode'),categories=dataMode==='rich'?[root,child]:dataMode==='root'?[root]:[];
   const body=mode==='topics'?{topics:[]}:mode==='categories'?{categories:categories.map(({topic_count,...row})=>row)}:{stats:{totalTopics:0,totalComments:0,totalMembers:0,onlineCount:0},categoryTopicCounts:Object.fromEntries(categories.map(c=>[c.id,0]))};
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
  }
  if(u.pathname.startsWith('/api/')&&!['GET','HEAD'].includes(method))return r.fulfill({status:403,contentType:'application/json',body:'{}'});
  return r.continue();
 });
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
 const row=(name,details={})=>rows.push({locale,theme,high,name,...details});
 const setAccount=async mode=>{await p.waitForFunction(()=>window.__efFixtureReady===true);await p.evaluate(m=>window.dispatchEvent(new CustomEvent('ef-fixture-account-change',{detail:m})),mode);await p.waitForFunction(m=>window.__efFixtureMode===m,mode);};
 try{
  await p.goto(base+'/',{waitUntil:'domcontentloaded'});await setAccount('out');
  const collapse=p.locator('.ef-category-header button'),childLink=p.locator('.ef-category-row').filter({hasText:'Fixture child category'});
  await collapse.waitFor();await childLink.waitFor();assert.match(await collapse.getAttribute('aria-label'),en?/Fixture category: Collapse subcategories \(1 subcategory\)/:/Fixture category: Alt kategorileri kapat \(1 alt kategori\)/);
  const controls=await collapse.getAttribute('aria-controls');assert.equal(await p.locator('#'+controls).count(),1);
  await collapse.focus();await p.keyboard.press('Enter');await childLink.waitFor({state:'hidden'});assert.equal(await collapse.getAttribute('aria-expanded'),'false');assert(await collapse.evaluate(el=>document.activeElement===el));assert.match(await collapse.getAttribute('aria-label'),en?/Expand subcategories/:/Alt kategorileri aç/);row('keyboard collapse with named control');
  await p.keyboard.press('Space');await childLink.waitFor();assert.equal(await collapse.getAttribute('aria-expanded'),'true');row('keyboard expand');
  const expandAll=p.getByRole('button',{name:en?'Expand all':'Tümünü aç',exact:true}),collapseAll=p.getByRole('button',{name:en?'Collapse all':'Tümünü kapat',exact:true});
  await collapseAll.click();await childLink.waitFor({state:'hidden'});await expandAll.click();await childLink.waitFor();row('all-category controls');
  for(const account of ['out','a']){
   await setAccount(account);
   if(account==='a')await p.locator('.ef-nav-links a[href="/admin"]').waitFor();else await p.locator('.ef-nav-links a[href="/admin"]').waitFor({state:'hidden'});
   for(const width of [320,390,768,960,1024,1250,1366,1920]){
    await p.setViewportSize({width,height:850});await p.waitForTimeout(45);
    const m=await p.evaluate(()=>{const visible=el=>el.getClientRects().length>0&&!el.closest('[hidden],dialog:not([open])');const actionNodes=[...document.querySelectorAll('.ef-nav-brand>a,.ef-nav-brand>button,.ef-nav-actions>a,.ef-nav-actions>button,.ef-nav-actions>div>button,.ef-nav-actions>div>a,.ef-category-header button')].filter(visible);const small=actionNodes.map(e=>({label:e.getAttribute('aria-label')||e.textContent.trim(),w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})).filter(x=>x.w<43.5||x.h<43.5);const brand=document.querySelector('.ef-nav-brand'),actions=document.querySelector('.ef-nav-actions'),quick=document.querySelector('.ef-quick-options');const brandLink=brand.querySelector('a'),word=brandLink.querySelector('.ef-brand-name');const wordVisible=word.getClientRects().length>0&&getComputedStyle(word).position!=='absolute';const brandClipped=wordVisible&&(word.getBoundingClientRect().right>brandLink.getBoundingClientRect().right+1||word.scrollWidth>word.clientWidth+2);return {small,brandClipped,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,overlap:brand.getBoundingClientRect().right-actions.getBoundingClientRect().left,quick:quick.scrollWidth-quick.clientWidth};});
    if(m.small.length||m.brandClipped||m.overflow>2||m.overlap>2||m.quick>2)issues.push({locale,theme,high,account,width,m});else row('target sizes and navigation layout',{account,width});
   }
  }
  await setAccount('out');await p.setViewportSize({width:390,height:850});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const axe=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},exclude:[['nextjs-portal']]});return r.violations.map(v=>({rule:v.id,nodes:v.nodes.map(n=>n.target)}));});if(axe.length)issues.push({locale,theme,high,axe});else row('rich home axe');
  if(theme==='dark'&&!high){
   dataMode='root';await p.reload({waitUntil:'domcontentloaded'});await setAccount('out');await p.locator('.ef-category-header a').filter({hasText:'Fixture category'}).waitFor();assert.equal(await p.locator('.ef-category-header button').count(),0);assert(await expandAll.isDisabled());assert(await collapseAll.isDisabled());row('root without children has no dead expand action');
   dataMode='empty';await p.reload({waitUntil:'domcontentloaded'});await setAccount('out');await p.getByText(en?'Category data is not available yet.':'Kategori verileri henüz görüntülenemiyor.',{exact:true}).waitFor();assert(await expandAll.isDisabled());assert(await collapseAll.isDisabled());row('empty directory');
   const language=p.locator('.ef-nav-actions button[lang]');await language.click();await p.waitForFunction(next=>document.documentElement.lang===next,en?'tr':'en');assert(await language.getAttribute('aria-label')===(en?'EN, Switch to English':'TR, Türkçeye geç'));row('actual locale switch');
  }
  assert.deepEqual(errors,[]);
 }catch(e){issues.push({locale,theme,high,error:e.stack,pageErrors:errors});}finally{await c.close();}
 }}finally{await b.close();fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v29-home.json',JSON.stringify({rows,issues},null,2));}
 console.log(JSON.stringify({checks:rows.length,issues}));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
