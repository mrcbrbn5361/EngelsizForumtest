"""Actual AccessibilityProvider and discussion native read-aloud controls.
Synthetic text and speech engine only: no audio generation, account, DB, provider.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-audio-guide-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":name,"replacement":str(p/file)} for name,file in [
   ("next/link","link.tsx"),("next/navigation","nav.ts"),("./auth-provider","auth.ts"),("@/components/providers/auth-provider","auth.ts"),
   ("@/lib/supabase","db.ts"),("@/hooks/use-topic-readers","readers.ts"),("@/components/forum/topic-readers","readers.ts"),
   ("@/components/forum/classic-sidebar","sidebar.tsx"),("@/components/forum/related-public-topics","related.ts"),
   ("@/components/accessibility/voice-input","voice.ts"),("@/app/discussions/solution-actions","solution.ts"),("@/app/actions","actions.ts")]]
  aliases.append({"find":"@","replacement":str(ROOT)})
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,prefetch,...rest}:any){return <a href={typeof href==='string'?href:href.pathname} {...rest}>{children}</a>}")
  (p/'nav.ts').write_text("export const usePathname=()=>'/synthetic';export const useSearchParams=()=>new URLSearchParams(location.search);")
  (p/'auth.ts').write_text("export function useAuth(){return {user:null,profile:null,loading:false,readOnly:true};}")
  (p/'db.ts').write_text("export const isSupabaseConfigured=false;export const supabase=new Proxy({},{get(){throw Error('Unexpected synthetic DB access')}})")
  (p/'readers.ts').write_text("export const useTopicReaders=()=>({});export function TopicReaders(){return null;}")
  (p/'related.ts').write_text("export function RelatedPublicTopics(){return null;}")
  (p/'voice.ts').write_text("export function VoiceInput(){return null;}")
  (p/'sidebar.tsx').write_text("export default function Sidebar(){return null;}")
  (p/'solution.ts').write_text("export const toggleTopicSolutionAction=async()=>{throw Error('Unexpected synthetic write')};")
  (p/'actions.ts').write_text("const denied=async()=>{throw Error('Unexpected synthetic action')};export const createNotificationAction=denied,createCommentAction=denied,getTopicReactionStateAction=denied,toggleReactionAction=denied;")
  (p/'index.html').write_text('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'main.tsx').write_text(f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider,useTranslations}} from 'next-intl';
import {{AccessibilityProvider,useAccessibility}} from {json.dumps(str(ROOT/'components/providers/accessibility-provider.tsx'))};import {{Toggle}} from {json.dumps(str(ROOT/'components/accessibility/settings-controls.tsx'))};import Detail from {json.dumps(str(ROOT/'app/discussions/[id]/DiscussionDetailClient.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/discussions.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/discussions.json'))};import enA11y from {json.dumps(str(ROOT/'messages/en/a11y.json'))};import trA11y from {json.dumps(str(ROOT/'messages/tr/a11y.json'))};import {json.dumps(str(ROOT/'app/globals.css'))};
const locale=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
const topic={{id:'synthetic-topic',category_id:'synthetic-category',author_id:'synthetic-owner',title:'Synthetic discussion',content:'Synthetic public reading body. Long example for local native read aloud.',comments_count:0,views_count:0,likes_count:0,is_pinned:false,is_locked:false,is_solved:false,created_at:'2027-01-01T00:00:00Z',category:{{id:'synthetic-category',name:'Synthetic category',slug:'synthetic-category'}}}};
function Content(){{const a=useAccessibility(),t=useTranslations('a11y.menu');return <main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}} data-guide={{String(a.audioGuide)}}><Toggle label={{t('vision.audioGuide.label')}} description={{t('vision.audioGuide.description')}} active={{a.audioGuide}} onChange={{()=>a.updateSettings({{audioGuide:!a.audioGuide}})}}/><button id="guide-first" aria-label="Synthetic first label">First</button><button id="guide-second" aria-label="Synthetic second label">Second</button><label htmlFor="private-input">Synthetic input label</label><input id="private-input" type="password" value="Synthetic-not-to-be-spoken" readOnly/><div id="noninteractive" tabIndex={{-1}}>Noninteractive target</div><Detail initialTopic={{topic}} initialComments={{[]}}/></main>;}}
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='en'?en:tr,a11y:locale==='en'?enA11y:trA11y}}}} timeZone="UTC"><AccessibilityProvider><Content/></AccessibilityProvider></NextIntlClientProvider>);""")
  stub="""(()=>{let current=null,queue=[],events=[];
  class SyntheticUtterance{constructor(text){this.text=String(text);this.lang='';this.rate=1}}
  const start=u=>{current=u;u.onstart?.({});};
  const api={get speaking(){return !!current},get pending(){return queue.length>0},speak(u){events.push({kind:'speak',text:u.text,lang:u.lang});if(current)queue.push(u);else start(u)},
   cancel(){const list=[...(current?[current]:[]),...queue];current=null;queue=[];events.push({kind:'cancel',texts:list.map(u=>u.text)});for(const u of list)u.onerror?.({error:'canceled'});},
   finish(){const old=current;current=null;old?.onend?.({});if(!current&&queue.length)start(queue.shift());}};
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:SyntheticUtterance,configurable:true});
  Object.defineProperty(window,'speechSynthesis',{value:api,configurable:true});
  window.fixtureSpeech={state:()=>({current:current?.text||null,queued:queue.map(u=>u.text),events:[...events]}),unknown:()=>api.speak(new SyntheticUtterance('Synthetic unrelated speech')),finish:()=>api.finish()};
  })();"""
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
        for scenario in ('listen-click','guide-prior','manual-hover','manual-leave','manual-disable','stale-leave','guide-focus','unknown-busy','manual-stop','stale-focusout'):
         ctx=browser.new_context(viewport={'width':width,'height':800})
         ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
         page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
         try:
          page.add_init_script(stub+"localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({audioGuide:true}));")
          page.goto(origin+'/?lang='+lang)
          page.wait_for_function("document.querySelector('#main-content')?.dataset.guide==='true'")
          label='Listen' if lang=='en' else 'Sesli Dinle'
          button=page.locator('article').first.get_by_role('button',name=label,exact=True)
          # Use actual translated controls; no native speech engine or audio.
          button.wait_for();page.wait_for_function("document.querySelector('#main-content')?.dataset.guide==='true'")
          page.wait_for_timeout(70)
          start_manual=lambda:button.evaluate("e=>e.click()")
          wait_manual=lambda:page.wait_for_function("fixtureSpeech.state().current?.startsWith('Synthetic public reading body')")
          is_manual=lambda:page.evaluate("fixtureSpeech.state().current?.startsWith('Synthetic public reading body')===true&&!fixtureSpeech.state().events.some(e=>e.kind==='cancel'&&e.texts.some(t=>t.startsWith('Synthetic public reading body')))")
          if scenario=='listen-click':
           button.click();page.wait_for_timeout(350);ok=is_manual()
          elif scenario=='guide-prior':
           page.locator('#guide-first').focus();page.wait_for_timeout(220);button.click();page.wait_for_timeout(350);ok=is_manual()
          elif scenario in ('manual-hover','manual-leave','manual-disable','manual-stop'):
           start_manual();wait_manual()
           if scenario=='manual-hover':page.locator('#guide-second').hover()
           elif scenario=='manual-leave':page.evaluate("document.dispatchEvent(new MouseEvent('mouseleave'))")
           elif scenario=='manual-disable':page.get_by_role('switch').click()
           else:
            stop=page.locator('article').first.get_by_role('button',name='Stop Audio' if lang=='en' else 'Sesi Durdur',exact=True);stop.click()
           page.wait_for_timeout(300)
           if scenario=='manual-stop':ok=not page.evaluate("fixtureSpeech.state().current?.startsWith('Synthetic public reading body')")
           else:ok=is_manual()
          elif scenario=='stale-leave':
           page.locator('#guide-first').focus();page.evaluate("document.dispatchEvent(new MouseEvent('mouseleave'))");page.wait_for_timeout(250)
           ok=not page.evaluate("fixtureSpeech.state().events.some(e=>e.kind==='speak'&&e.text==='Synthetic first label')")
          elif scenario=='stale-focusout':
           page.locator('#guide-first').focus();page.locator('#noninteractive').focus();page.wait_for_timeout(250)
           ok=not page.evaluate("fixtureSpeech.state().events.some(e=>e.kind==='speak'&&e.text==='Synthetic first label')")
          elif scenario=='unknown-busy':
           page.evaluate('fixtureSpeech.unknown()');page.locator('#guide-first').focus();page.wait_for_timeout(250)
           ok=page.evaluate("fixtureSpeech.state().current==='Synthetic unrelated speech'&&!fixtureSpeech.state().events.some(e=>e.kind==='cancel'&&e.texts.includes('Synthetic unrelated speech'))")
          else:
           page.locator('#guide-first').focus();page.wait_for_timeout(250)
           before=page.evaluate("fixtureSpeech.state().current==='Synthetic first label'")
           page.locator('#guide-second').focus();page.wait_for_timeout(250)
           after=page.evaluate("fixtureSpeech.state().current==='Synthetic second label'")
           page.locator('#private-input').focus();page.wait_for_timeout(250)
           ok=before and after and page.evaluate("fixtureSpeech.state().current==='Synthetic input label'&&!fixtureSpeech.state().events.some(e=>e.kind==='speak'&&e.text.includes('Synthetic-not-to-be-spoken'))")
          assert not errors,errors
          state=page.evaluate('fixtureSpeech.state()')
          row={'locale':lang,'width':width,'scenario':scenario,'pass':ok,'current':state['current'],'cancelledManual':any(e['kind']=='cancel' and any(t.startswith('Synthetic public reading body') for t in e['texts']) for e in state['events'])};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Audio guide interrupts explicit read-aloud or announces stale focus')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
