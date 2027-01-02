"""Actual DiscussionDetailClient reply form, synthetic native speech lifecycle.
No microphone, audio, real account, provider, external network or real data.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-reply-dictation-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":name,"replacement":str(p/file)} for name,file in [
   ("next/link","link.tsx"),("next/dynamic","dynamic.tsx"),("@/components/providers/auth-provider","auth.ts"),
   ("@/components/providers/accessibility-provider","access.ts"),("@/lib/supabase","db.ts"),
   ("@/hooks/use-topic-readers","readers.ts"),("@/components/forum/topic-readers","readers.ts"),
   ("@/components/forum/classic-sidebar","sidebar.tsx"),("@/components/forum/related-public-topics","related.ts"),
   ("@/app/discussions/solution-actions","solution.ts"),("@/app/actions","actions.ts")]]
  aliases.append({"find":"@","replacement":str(ROOT)})
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,prefetch,...rest}:any){return <a href={typeof href==='string'?href:href.pathname} {...rest}>{children}</a>}")
  (p/'dynamic.tsx').write_text("""import React,{lazy,Suspense} from 'react';export default function dynamic(loader:any,options:any={}){const Component=lazy(async()=>{const m=await loader();return typeof m==='function'?{default:m}:m;});const Loading=options.loading;return (props:any)=><Suspense fallback={Loading?<Loading/>:null}><Component {...props}/></Suspense>}""")
  (p/'auth.ts').write_text("""import {useSyncExternalStore} from 'react';let actor='synthetic-actor',readonly=new URLSearchParams(location.search).has('preview');const listeners=new Set<()=>void>();let snapshot={user:{id:actor},profile:{id:actor,role:'user',username:'synthetic_member',account_status:'active'},loading:false,readOnly:readonly};function update(){snapshot={user:{id:actor},profile:{id:actor,role:'user',username:'synthetic_member',account_status:'active'},loading:false,readOnly:readonly};listeners.forEach(fn=>fn())}(window as any).switchActor=()=>{actor='synthetic-second-actor';update()};(window as any).setPreview=()=>{readonly=true;update()};const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};export const useAuth=()=>useSyncExternalStore(subscribe,()=>snapshot);""")
  (p/'access.ts').write_text("""import {useSyncExternalStore} from 'react';let active=false;const listeners=new Set<()=>void>();const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>listeners.delete(fn);};
(window as any).setBionic=(value:boolean)=>{active=value;listeners.forEach(fn=>fn());};export function useAccessibility(){return {bionicReading:useSyncExternalStore(subscribe,()=>active),readingPresenceAllowed:false};}""")
  (p/'db.ts').write_text("export const isSupabaseConfigured=false;export const supabase=new Proxy({},{get(){throw Error('Unexpected synthetic DB access')}})")
  (p/'readers.ts').write_text("export const useTopicReaders=()=>({});export function TopicReaders(){return null;}")
  (p/'related.ts').write_text("export function RelatedPublicTopics(){return null;}")
  (p/'sidebar.tsx').write_text("export default function Sidebar(){return null;}")
  (p/'solution.ts').write_text("export const toggleTopicSolutionAction=async()=>{throw Error('Unexpected synthetic write')};")
  (p/'actions.ts').write_text("const denied=async()=>{throw Error('Unexpected synthetic action')};export const createNotificationAction=denied,createCommentAction=denied,getTopicReactionStateAction=async()=>({success:true,reacted:false}),toggleReactionAction=denied;")
  (p/'index.html').write_text('<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'fixture.css').write_text(f"""@import {json.dumps(str(ROOT/'app/globals.css'))};\n@source {json.dumps(str(ROOT/'components/accessibility/voice-input.tsx'))};\n@source {json.dumps(str(ROOT/'app/discussions'))};\n""")
  (p/'main.tsx').write_text(f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';
import Detail from {json.dumps(str(ROOT/'app/discussions/[id]/DiscussionDetailClient.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/discussions.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/discussions.json'))};import './fixture.css';
const q=new URLSearchParams(location.search),locale=q.get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
const topic={{id:'synthetic-topic',category_id:'synthetic-category',author_id:'synthetic-owner',title:'Synthetic discussion',content:'Synthetic body',comments_count:0,views_count:0,likes_count:0,is_pinned:false,is_locked:false,is_solved:false,created_at:'2027-01-01T00:00:00Z',category:{{id:'synthetic-category',name:'Synthetic category',slug:'synthetic-category'}}}};
const sessions:any[]=[];
class FakeSpeechRecognition{{state='idle';attempts=0;starts=0;stops=0;aborts=0;onstart:any;onend:any;onerror:any;onresult:any;constructor(){{sessions.push(this)}}start(){{this.attempts++;if(this.state!=='idle')throw Error('Synthetic invalid native state');this.state='starting';this.starts++}}stop(){{if(this.state==='idle')throw Error('Synthetic idle');this.state='stopping';this.stops++}}abort(){{this.state='idle';this.aborts++}}}}
Object.defineProperty(window,'SpeechRecognition',{{value:FakeSpeechRecognition,configurable:true}});
(window as any).fixture={{count:()=>sessions.length,totalStarts:()=>sessions.reduce((n,s)=>n+s.starts,0),totalAttempts:()=>sessions.reduce((n,s)=>n+s.attempts,0),latest:()=>sessions.findLastIndex(s=>s.starts>0),stats:(i:number)=>({{starts:sessions[i].starts,stops:sessions[i].stops,aborts:sessions[i].aborts}}),emit:(i:number,event:string,text?:string)=>{{const s=sessions[i];if(event==='start')s.state='listening';if(event==='end')s.state='idle';if(event==='result'){{const result:any=[{{transcript:text}}];result.isFinal=true;s.state='stopping';s.onresult?.({{resultIndex:0,results:[result]}})}}else s['on'+event]?.({{error:'synthetic'}})}}}};
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='en'?en:tr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><Detail initialTopic={{topic}} initialComments={{[]}}/></main></NextIntlClientProvider>);""")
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
       for width in (320,1366):
        for scenario in os.environ.get('REPLY_DICTATION_SCENARIOS','stop-final,natural-final,obsolete-events,error-retry,actor-switch,preview,pending-cancel,stop-cancel,timeout-final,preview-transition').split(','):
         ctx=browser.new_context(viewport={'width':width,'height':800})
         ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
         page=ctx.new_page();errors=[];page.on('pageerror',lambda _:errors.append(True))
         try:
          page.goto(origin+'/?lang='+lang+('&preview' if scenario=='preview' else ''))
          if scenario=='timeout-final':page.clock.install()
          button=page.locator('.ef-voice-dictation button').first;button.wait_for()
          editor=page.locator('#discussion-reply-text')
          assert editor.evaluate("e=>getComputedStyle(e).minHeight==='44px'&&parseFloat(getComputedStyle(e).paddingTop)>=12&&parseFloat(getComputedStyle(e).borderTopLeftRadius)>0"), 'Actual reply CSS utilities or scoped styles missing'
          press=lambda: (button.focus(),page.keyboard.press('Enter'))
          emit=lambda i,event,text=None:page.evaluate("v=>fixture.emit(...v)",[i,event,text])
          if scenario=='preview':
           page.wait_for_timeout(100);ok=button.is_disabled() and page.evaluate('fixture.totalStarts()===0');press();ok=ok and page.evaluate('fixture.totalStarts()===0')
          else:
           page.wait_for_function("document.querySelector('.ef-voice-dictation button')&&!document.querySelector('.ef-voice-dictation button').disabled")
           editor.fill('Synthetic reply');assert page.evaluate('fixture.totalStarts()===0')
           press();page.wait_for_function('fixture.totalStarts()===1');old=page.evaluate('fixture.latest()');
           if scenario!='pending-cancel':emit(old,'start');page.wait_for_timeout(70)
           if scenario in ('stop-final','natural-final'):
            if scenario=='stop-final':press();page.wait_for_timeout(70)
            emit(old,'result','Final');page.wait_for_timeout(70)
            ok=editor.input_value()=='Synthetic reply Final'
            press();page.wait_for_timeout(70)
            ok=ok and page.evaluate('fixture.totalAttempts()===1')
            emit(old,'end');page.wait_for_timeout(70);press();page.wait_for_timeout(70)
            ok=ok and page.evaluate('fixture.totalStarts()===2') and page.evaluate('fixture.latest()')!=old
           elif scenario=='obsolete-events':
            press();emit(old,'end');page.wait_for_timeout(70);press();page.wait_for_function('fixture.totalStarts()===2');new=page.evaluate('fixture.latest()');emit(new,'start');page.wait_for_timeout(70)
            # Obsolete callbacks are synthetic stress cases, not claims that every native engine emits them.
            emit(old,'result','Obsolete');emit(old,'error');emit(old,'end');emit(new,'result','Current');page.wait_for_timeout(70)
            ok=new!=old and editor.input_value()=='Synthetic reply Current'
           elif scenario=='error-retry':
            emit(old,'error');emit(old,'end');page.wait_for_timeout(70);press();page.wait_for_function('fixture.totalStarts()===2');new=page.evaluate('fixture.latest()');emit(new,'start');emit(old,'result','Obsolete');emit(new,'result','Current');page.wait_for_timeout(70)
            ok=new!=old and editor.input_value()=='Synthetic reply Current'
           elif scenario in ('pending-cancel','stop-cancel'):
            if scenario=='stop-cancel':press();page.wait_for_timeout(70)
            press();page.wait_for_timeout(70);ok=page.evaluate('fixture.totalAttempts()===1')
            cancel=page.locator('.ef-voice-dictation button').nth(1);cancel.focus();page.keyboard.press('Enter');page.wait_for_timeout(70)
            ok=ok and page.evaluate('(i)=>fixture.stats(i).aborts===1',old) and button.evaluate('e=>e===document.activeElement')
            emit(old,'result','Obsolete');emit(old,'end');page.wait_for_timeout(70);press();page.wait_for_function('fixture.totalStarts()===2');current=page.evaluate('fixture.latest()');emit(current,'start');emit(current,'result','Current');page.wait_for_timeout(70)
            ok=ok and editor.input_value()=='Synthetic reply Current'
           elif scenario=='timeout-final':
            page.clock.fast_forward(31000);page.wait_for_timeout(100)
            ok=page.evaluate('(i)=>fixture.stats(i).stops===1',old) and button.get_attribute('aria-busy')=='true'
            emit(old,'result','Final');emit(old,'end');page.wait_for_timeout(70)
            ok=ok and editor.input_value()=='Synthetic reply Final' and button.get_attribute('aria-busy') is None
           elif scenario=='preview-transition':
            page.evaluate('setPreview()');page.wait_for_timeout(100);emit(old,'result','Old preview');emit(old,'end');page.wait_for_timeout(70)
            ok=editor.input_value()=='' and button.is_disabled() and page.evaluate('(i)=>fixture.stats(i).aborts===1',old)
           elif scenario=='actor-switch':
            page.evaluate('switchActor()');page.wait_for_timeout(100);emit(old,'result','Old actor');emit(old,'end');page.wait_for_timeout(70)
            ok=editor.input_value()=='' and page.evaluate('(i)=>fixture.stats(i).aborts===1',old)
           else:
            raise AssertionError('unknown scenario')
          row={'lang':lang,'width':width,'scenario':scenario,'pass':ok and not errors,'attempts':page.evaluate('fixture.totalAttempts()')};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Reply native dictation session boundary failed')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
