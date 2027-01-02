"""Actual synthetic upload, editor/published alt text literal fidelity.
Local synthetic SDK and image only. No real upload, account, storage or external network.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-image-alt-fidelity-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":name,"replacement":str(p/file)} for name,file in [
   ("next/link","link.tsx"),("next/dynamic","dynamic.tsx"),("@/components/providers/auth-provider","auth.ts"),
   ("@/components/providers/accessibility-provider","access.ts"),("@/lib/supabase","db.ts"),
   ("@/hooks/use-topic-readers","readers.ts"),("@/components/forum/topic-readers","readers.ts"),
   ("@/components/forum/classic-sidebar","sidebar.tsx"),("@/components/forum/related-public-topics","related.ts"),
   ("@/components/accessibility/voice-input","voice.ts"),("@/app/discussions/solution-actions","solution.ts"),("@/app/actions","actions.ts")]]
  aliases.append({"find":"@","replacement":str(ROOT)})
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,prefetch,...rest}:any){return <a href={typeof href==='string'?href:href.pathname} {...rest}>{children}</a>}")
  (p/'dynamic.tsx').write_text("""import React,{lazy,Suspense} from 'react';export default function dynamic(loader:any,options:any={}){const Component=lazy(async()=>{const m=await loader();return typeof m==='function'?{default:m}:m;});const Loading=options.loading;return (props:any)=><Suspense fallback={Loading?<Loading/>:null}><Component {...props}/></Suspense>}""")
  (p/'auth.ts').write_text("const id='00000000-0000-4000-8000-000000000001';export function useAuth(){return {user:{id},profile:{id,username:'synthetic_member',role:'user',account_status:'active'},loading:false,readOnly:false};}")
  (p/'access.ts').write_text("""import {useSyncExternalStore} from 'react';let active=false;const listeners=new Set<()=>void>();const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>listeners.delete(fn);};
(window as any).setBionic=(value:boolean)=>{active=value;listeners.forEach(fn=>fn());};export function useAccessibility(){return {bionicReading:useSyncExternalStore(subscribe,()=>active),readingPresenceAllowed:false};}""")
  (p/'db.ts').write_text(f"""const id='00000000-0000-4000-8000-000000000001';let uploads=0;export const isSupabaseConfigured=true;export const supabase={{auth:{{getUser:async()=>({{data:{{user:{{id}}}},error:null}})}},storage:{{from:(bucket:string)=>{{if(bucket!=='uploads')throw Error('unexpected synthetic bucket');return {{upload:async(path:string,_file:File)=>{{uploads++;return {{data:{{path}},error:null}}}},getPublicUrl:(path:string)=>({{data:{{publicUrl:{json.dumps(origin)}+'/storage/v1/object/public/uploads/'+path}}}})}}}}}},from:()=>{{throw Error('unexpected synthetic table')}}}};(window as any).uploadCount=()=>uploads;""")
  (p/'readers.ts').write_text("export const useTopicReaders=()=>({});export function TopicReaders(){return null;}")
  (p/'related.ts').write_text("export function RelatedPublicTopics(){return null;}")
  (p/'voice.ts').write_text("export function VoiceInput(){return null;}")
  (p/'sidebar.tsx').write_text("export default function Sidebar(){return null;}")
  (p/'solution.ts').write_text("export const toggleTopicSolutionAction=async()=>{throw Error('Unexpected synthetic write')};")
  (p/'actions.ts').write_text("const denied=async()=>{throw Error('Unexpected synthetic action')};export const createNotificationAction=denied,createCommentAction=denied,getTopicReactionStateAction=async()=>({success:true,reacted:false}),toggleReactionAction=denied;")
  (p/'index.html').write_text('<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'fixture.css').write_text(f"""@import {json.dumps(str(ROOT/'app/globals.css'))};\n@source {json.dumps(str(ROOT/'components/forum/topic-editor.tsx'))};\n@source {json.dumps(str(ROOT/'app/discussions'))};\n""")
  (p/'main.tsx').write_text(f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';
import Detail from {json.dumps(str(ROOT/'app/discussions/[id]/DiscussionDetailClient.tsx'))};import {{TopicEditor}} from {json.dumps(str(ROOT/'components/forum/topic-editor.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/discussions.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/discussions.json'))};import './fixture.css';
const q=new URLSearchParams(location.search),locale=q.get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
const safe=location.origin+'/storage/v1/object/public/uploads/00000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000002.png';
const initial=q.get('scenario')==='unsafe'?['![External image](https://untrusted.invalid/storage/v1/object/public/uploads/00000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000002.png)','![Wrong bucket]('+safe.replace('/uploads/','/avatars/')+')','![Query image]('+safe+'?x=1)','![Bad path]('+safe.replace('000000000002.png','unknown.png')+')'].join('\\n'):'Synthetic paragraph before';
function Fixture(){{const [value,setValue]=useState(initial),[published,setPublished]=useState(q.get('scenario')==='unsafe');const topic={{id:'synthetic-topic',category_id:'synthetic-category',author_id:'synthetic-owner',title:'Synthetic discussion',content:value+'\\nSynthetic paragraph after',comments_count:0,views_count:0,likes_count:0,is_pinned:false,is_locked:false,is_solved:false,created_at:'2027-01-01T00:00:00Z',category:{{id:'synthetic-category',name:'Synthetic category',slug:'synthetic-category'}}}};
return published?<Detail initialTopic={{topic}} initialComments={{[]}}/>:<><TopicEditor id="fixture-editor" value={{value}} onChange={{setValue}}/><button id="view-published" onClick={{()=>setPublished(true)}}>Synthetic published rendering only</button></>}}
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='en'?en:tr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><Fixture/></main></NextIntlClientProvider>);""")
  env={"PATH":os.environ["PATH"],"HOME":work,"CI":"1","NODE_ENV":"development"}
  with open(p/'vite.log','w') as log:
   server=subprocess.Popen([str(ROOT/'node_modules/.bin/vite'),'--config',str(p/'vite.config.mts')],cwd=p,env=env,stdout=log,stderr=subprocess.STDOUT)
   try:
    for _ in range(60):
     try:urllib.request.urlopen(origin,timeout=1).close();break
     except Exception:
      if server.poll() is not None:raise RuntimeError((p/'vite.log').read_text())
      time.sleep(.5)
    else:raise RuntimeError('fixture unavailable')
    with sync_playwright() as pw:
     browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
     results=[]
     try:
      import struct,zlib
      def chunk(kind,data):return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data)&0xffffffff)
      pixels=(b'\x00'+b'\x20\x90\x70'*1600)*800
      png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1600,800,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(pixels))+chunk(b'IEND',b'')
      for lang in ('tr','en'):
       for width in (320,1366):
        for scenario in ('plain','brackets','trailing-backslash','markdown-punctuation','escaped-literal'):
         ctx=browser.new_context(viewport={'width':width,'height':800})
         image_requests=[];external_requests=[]
         def route(request):
          url=request.request.url
          if url==origin+'/api/generate-alt-text':request.fulfill(status=200,content_type='application/json',body='{"enabled":false}')
          elif url.startswith(origin+'/storage/'):image_requests.append(url);request.fulfill(status=200,content_type='image/png',body=png)
          elif url.startswith(origin+'/'):request.continue_()
          else:external_requests.append(True);request.abort()
         ctx.route('**/*',route)
         page=ctx.new_page();errors=[];page.on('pageerror',lambda _:errors.append(True))
         try:
          page.goto(origin+'/?lang='+lang+'&scenario='+scenario)
          base='Synthetic accessible image' if lang=='en' else 'Sentetik erişilebilir görsel'
          descriptions={'plain':base,'brackets':base+' [A] and [B]','trailing-backslash':base+' C:'+chr(92),'markdown-punctuation':base+' **literal** _under_ `code` &amp; <tag>','escaped-literal':base+' '+chr(92)+'* '+chr(92)+'[literal]'}
          alt=descriptions[scenario]
          if scenario=='unsafe':
           body=page.locator('article .select-text').first;body.wait_for()
           page.wait_for_timeout(150)
           ok=body.locator('img').count()==0 and 'External image' in body.inner_text() and 'Wrong bucket' in body.inner_text() and 'Query image' in body.inner_text() and 'Bad path' in body.inner_text() and not image_requests and not external_requests
          else:
           editor=page.locator('#fixture-editor');editor.wait_for()
           assert editor.evaluate("e=>parseFloat(getComputedStyle(e).minHeight)>0"),"Actual editor CSS missing"
           page.locator('.ef-topic-editor input[type=text]').fill(alt)
           page.locator('.ef-topic-editor input[type=file]').set_input_files({'name':'synthetic.png','mimeType':'image/png','buffer':png})
           page.wait_for_function("document.querySelector('#fixture-editor')?.value.includes('![')")
           page.wait_for_function('uploadCount()===1')
           page.locator('.ef-editor-toolbar .ef-filters button').nth(1).click()
           preview=page.locator('.ef-editor-preview img')
           page.locator('.ef-editor-preview').get_by_text('Synthetic paragraph before',exact=True).wait_for()
           page.wait_for_timeout(350)
           preview_exists=preview.count()==1
           if preview_exists:page.wait_for_function("document.querySelector('.ef-editor-preview img')?.naturalWidth===1600")
           preview_ok=preview_exists and preview.get_attribute('alt')==alt
           page.locator('#view-published').click()
           body=page.locator('article .select-text').first;body.wait_for()
           if scenario=='escaped-literal':page.evaluate('setBionic(true)')
           page.wait_for_timeout(200)
           image=body.locator('img');visible=image.count()==1
           ok=preview_ok and visible and image.get_attribute('alt')==alt if visible else False
           if visible:
            image.scroll_into_view_if_needed();page.wait_for_function("document.querySelector('article .select-text img')?.naturalWidth===1600");box=image.bounding_box();ok=ok and box['x']>=-1 and box['x']+box['width']<=width+1 and 'Synthetic paragraph before' in body.inner_text() and 'Synthetic paragraph after' in body.inner_text()
           ok=ok and not external_requests
          row={'lang':lang,'width':width,'scenario':scenario,'pass':ok and not errors,'previewImage':preview_exists,'previewAltExact':preview_ok,'publishedImage':visible,'publishedAltExact':visible and image.get_attribute('alt')==alt,'imageRequests':len(image_requests)};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Uploaded image missing accessible published rendering')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
