"""Actual discussion body/comment, and actual topic editor Markdown preview.
Local synthetic text and browser-only accessibility mode; no provider/auth/storage.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-bionic-reading-") as work:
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
  (p/'auth.ts').write_text("export function useAuth(){return {user:null,profile:null,loading:false,readOnly:true};}")
  (p/'access.ts').write_text("""import {useSyncExternalStore} from 'react';let active=false;const listeners=new Set<()=>void>();const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>listeners.delete(fn);};
(window as any).setBionic=(value:boolean)=>{active=value;listeners.forEach(fn=>fn());};export function useAccessibility(){return {bionicReading:useSyncExternalStore(subscribe,()=>active),readingPresenceAllowed:false};}""")
  (p/'db.ts').write_text("export const isSupabaseConfigured=false;export const supabase=new Proxy({},{get(){throw Error('Unexpected synthetic DB access')}})")
  (p/'readers.ts').write_text("export const useTopicReaders=()=>({});export function TopicReaders(){return null;}")
  (p/'related.ts').write_text("export function RelatedPublicTopics(){return null;}")
  (p/'voice.ts').write_text("export function VoiceInput(){return null;}")
  (p/'sidebar.tsx').write_text("export default function Sidebar(){return null;}")
  (p/'solution.ts').write_text("export const toggleTopicSolutionAction=async()=>{throw Error('Unexpected synthetic write')};")
  (p/'actions.ts').write_text("const denied=async()=>{throw Error('Unexpected synthetic action')};export const createNotificationAction=denied,createCommentAction=denied,getTopicReactionStateAction=denied,toggleReactionAction=denied;")
  (p/'index.html').write_text('<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'main.tsx').write_text(f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';
import Detail from {json.dumps(str(ROOT/'app/discussions/[id]/DiscussionDetailClient.tsx'))};import {{TopicEditor}} from {json.dumps(str(ROOT/'components/forum/topic-editor.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/discussions.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/discussions.json'))};import {json.dumps(str(ROOT/'app/globals.css'))};
const q=new URLSearchParams(location.search),locale=q.get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
const content='Synthetic 2,**5** birim.  İki boşluk\\tve sekme.\\nI\\u0307 👩‍⚕️ 🇹🇷 👍🏽 e\\u0301a X**YZ**-123.\\n[QUOTE=synthetic]Numara: A**B**C 👨‍👩‍👧‍👦[/QUOTE]';
const markdown='Synthetic 2,**5** birim.  İki boşluk.\\n\\nI\\u0307 👩‍⚕️ 🇹🇷 👍🏽 e\\u0301a [Example](/help) X**YZ**-123.';
const topic={{id:'synthetic-topic',category_id:'synthetic-category',author_id:'synthetic-owner',title:'Synthetic discussion',content,comments_count:1,views_count:0,likes_count:0,is_pinned:false,is_locked:false,is_solved:false,created_at:'2027-01-01T00:00:00Z',category:{{id:'synthetic-category',name:'Synthetic category',slug:'synthetic-category'}}}};
const comment={{id:'synthetic-reply',topic_id:topic.id,author_id:'synthetic-commenter',content:'Reply: A**B**C 👩‍⚕️ e\\u0301a    Z',is_solution:false,created_at:topic.created_at}};
function Editor(){{const [value,setValue]=useState(markdown);return <TopicEditor id="fixture-editor" value={{value}} onChange={{setValue}}/>;}}
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='en'?en:tr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}>{{q.has('editor')?<Editor/>:<Detail initialTopic={{topic}} initialComments={{[comment]}}/>}}</main></NextIntlClientProvider>);""")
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
      for lang in ('tr','en'):
       for mode in ('discussion','editor'):
        ctx=browser.new_context(viewport={'width':320,'height':800})
        ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
        page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        try:
         page.goto(origin+'/?lang='+lang+('&editor' if mode=='editor' else ''))
         if mode=='editor':
          page.locator('.ef-editor-toolbar .ef-filters button').nth(1).click()
          page.wait_for_function("document.querySelector('.ef-editor-preview')?.textContent.includes('Synthetic 2,')")
          selector='.ef-editor-preview p'
         else:
          page.locator('article .select-text p').first.wait_for()
          selector='article .select-text p'
         measure="""selector=>[...document.querySelectorAll(selector)].map(p=>{
          const txt=p.textContent||'', seg=new Intl.Segmenter(undefined,{granularity:'grapheme'});
          const boundaries=new Set([0,txt.length,...[...seg.segment(txt)].map(s=>s.index)]);
          const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);let n,offset=0,split=0;
          while(n=walker.nextNode()){offset+=n.textContent.length;if(!boundaries.has(offset))split++;}
          const range=document.createRange();range.selectNodeContents(p);
          return {text:txt,selection:range.toString(),visual:p.innerText,split,links:[...p.querySelectorAll('a')].map(a=>({href:a.getAttribute('href'),text:a.textContent})),strong:p.querySelectorAll('strong').length};
         })"""
         baseline=page.evaluate(measure,selector)
         assert baseline and any('Synthetic 2,' in row['text'] for row in baseline)
         if mode=='discussion':assert any('2,5' in row['text'] for row in baseline)
         assert all(row['split']==0 for row in baseline),baseline
         page.evaluate('setBionic(true)');page.wait_for_timeout(150)
         for width in (320,768,1366):
          page.set_viewport_size({'width':width,'height':800})
          for size in ('md','xl'):
           page.evaluate("size=>document.documentElement.dataset.fontSize=size",size)
           page.wait_for_timeout(30)
           actual=page.evaluate(measure,selector)
           preserved=([x['text'] for x in baseline]==[x['text'] for x in actual] and [x['selection'] for x in baseline]==[x['selection'] for x in actual] and [x['visual'] for x in baseline]==[x['visual'] for x in actual] and [x['links'] for x in baseline]==[x['links'] for x in actual])
           graphemes=all(x['split']==0 for x in actual)
           active=sum(x['strong'] for x in actual)>sum(x['strong'] for x in baseline)
           ok=preserved and graphemes and active
           row={'lang':lang,'mode':mode,'width':width,'font':size,'exactText':preserved,'graphemes':graphemes,'emphasisActive':active,'pass':ok};results.append(row);print(json.dumps(row),flush=True)
         page.evaluate('setBionic(false)');page.wait_for_timeout(100)
         assert [x['text'] for x in page.evaluate(measure,selector)]==[x['text'] for x in baseline]
         assert not errors,errors
        finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Bionic mode changes reading content or splits graphemes')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
