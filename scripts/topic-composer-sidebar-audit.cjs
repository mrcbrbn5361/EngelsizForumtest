/** Synthetic signed-in fixture. No write calls allowed and no microphone access. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3012';
if(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(base))throw Error('Local fixture required');
const cats=[{id:'00000000-0000-4000-8000-000000000002',name:'Kategori A',slug:'category-a'},{id:'00000000-0000-4000-8000-000000000003',name:'Kategori B',slug:'category-b'}];
const profiles=[{id:'00000000-0000-4000-8000-000000000011',username:'fixture_admin',role:'admin'},{id:'00000000-0000-4000-8000-000000000012',username:'fixture_moderator',role:'moderator'},{id:'00000000-0000-4000-8000-000000000013',username:'ordinary_member',role:'user'}];
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});let passed=0;
try{for(const locale of ['tr','en']){
 const c=await b.newContext({viewport:{width:390,height:850}});await c.addCookies([{name:'NEXT_LOCALE',value:locale,url:base}]);await c.addInitScript(()=>localStorage.setItem('engelsizforum_cookie_consent_v2',JSON.stringify({necessary:true})));
 let writes=0,teamRequest=false,failCat=false;
 await c.route('**/rest/v1/**',r=>{
  const q=r.request(),u=new URL(q.url()),p=u.pathname,headers={'content-type':'application/json','access-control-allow-origin':'*','content-range':'0-0/5'};
  if(!['GET','HEAD','OPTIONS'].includes(q.method())){writes++;return r.fulfill({status:403,headers,body:'{}'});}
  if(p.endsWith('/categories'))return r.fulfill({status:failCat?503:200,headers,body:JSON.stringify(failCat?{message:'Fixture network error'}:cats)});
  if(p.endsWith('/profiles')&&u.searchParams.get('role')?.includes('admin')){teamRequest=true;return r.fulfill({status:200,headers,body:JSON.stringify(profiles)});}
  if(p.endsWith('/profiles')&&u.searchParams.get('limit')==='1')return r.fulfill({status:200,headers,body:JSON.stringify({id:'fixture',username:'fixture_member'})});
  return r.fulfill({status:200,headers,body:'[]'});
 });
 await c.route('**/auth/v1/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
 await c.route('**/api/forum-home?**',r=>{
  const mode=new URL(r.request().url()).searchParams.get('mode');
  if(mode==='sidebar-directory')teamRequest=true;
  const body=mode==='sidebar-directory'?{latest:{id:'00000000-0000-4000-8000-000000000014',username:'fixture_member'},team:profiles.filter(p=>p.role==='admin'||p.role==='moderator').map(p=>({...p,avatar_url:null})),latestFailed:false,teamFailed:false}:{stats:{totalTopics:5,totalComments:5,totalMembers:5,onlineCount:0},categoryTopicCounts:null};
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
 });
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(base+'/discussions/new?kategori=category-b',{waitUntil:'networkidle',timeout:90000});
 await p.locator('#category').waitFor();await p.waitForFunction(()=>document.querySelector('#category')?.value==='00000000-0000-4000-8000-000000000003');
 assert.equal(await p.locator('#category').inputValue(),cats[1].id);passed++;
 await p.getByText('@fixture_admin',{exact:true}).waitFor();assert(teamRequest);assert.equal(await p.locator('.ef-sidebar-team').getByText('@ordinary_member',{exact:true}).count(),0);assert.equal(await p.locator('.ef-sidebar-team li').count(),2);passed+=2;
 await p.locator('#title').fill('Synthetic discussion title');await p.locator('#topic-content').fill('A **synthetic** preview body.');
 assert(await p.locator('main button[type=submit]').isDisabled());assert(await p.getByRole('button',{name:locale==='en'?'Add image':'Resim ekle'}).isDisabled());assert.equal(await p.locator('.ef-editor-voice').count(),0);passed+=3;
 await p.getByRole('button',{name:locale==='en'?'Preview':'Önizle',exact:true}).click();await p.locator('.ef-editor-preview').waitFor();await p.locator('.ef-editor-preview strong').first().waitFor({timeout:30000});assert(await p.locator('.ef-editor-preview strong').count()>0);await p.getByRole('button',{name:locale==='en'?'Edit':'Düzenle',exact:true}).click();assert.equal(await p.locator('#topic-content').inputValue(),'A **synthetic** preview body.');passed+=2;
 const cancel=p.getByRole('button',{name:locale==='en'?'Cancel':'İptal',exact:true}).first();await cancel.click();await p.getByRole('dialog',{name:locale==='en'?'Discard draft?':'Taslağı bırak?'}).waitFor();await p.keyboard.press('Escape');assert.equal(await p.locator('#topic-content').inputValue(),'A **synthetic** preview body.');passed++;
 for(const width of [320,390,768,1366]){await p.setViewportSize({width,height:850});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));passed++;}
 await p.goto(base+'/discussions/new',{waitUntil:'networkidle'});await p.locator('#category').waitFor();await p.waitForFunction(()=>!document.querySelector('#category')?.disabled);assert.equal(await p.locator('#category').inputValue(),'');passed++;
 failCat=true;await p.goto(base+'/discussions/new?kategori=unavailable-category',{waitUntil:'networkidle'});await p.getByRole('alert').filter({hasText:locale==='en'?'Categories could not be loaded':'Kategoriler yüklenemedi'}).waitFor();failCat=false;await p.getByRole('alert').getByRole('button',{name:locale==='en'?'Try again':'Tekrar dene'}).click();await p.getByText(locale==='en'?'The linked category is unavailable. Please select a public category.':'Bağlantıdaki kategori bulunamadı. Lütfen bir açık kategori seçin.',{exact:true}).waitFor();assert.equal(await p.locator('#category').inputValue(),'');passed+=2;
 assert.equal(writes,0);assert.deepEqual(errs,[]);await c.close();
}}finally{await b.close();}console.log(JSON.stringify({passed}));})().catch(e=>{console.error(e);process.exit(1)});
