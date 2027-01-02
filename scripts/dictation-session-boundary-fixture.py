"""Actual TopicEditor dictation using a synthetic SpeechRecognition engine.
No real microphone, audio, provider, user data, storage, or external requests.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-dictation-session-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":name,"replacement":str(p/file)} for name,file in [
   ("next/link","link.tsx"),("next/dynamic","dynamic.tsx"),("@/components/providers/auth-provider","auth.ts"),("@/components/providers/accessibility-provider","access.ts"),("@/lib/supabase","db.ts")]]
  aliases.append({"find":"@","replacement":str(ROOT)})
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,prefetch,...rest}:any){return <a href={typeof href==='string'?href:href.pathname} {...rest}>{children}</a>}")
  (p/'dynamic.tsx').write_text("""import React,{lazy,Suspense} from 'react';export default function dynamic(loader:any,options:any={}){const Component=lazy(async()=>{const m=await loader();return typeof m==='function'?{default:m}:m;});const Loading=options.loading;return (props:any)=><Suspense fallback={Loading?<Loading/>:null}><Component {...props}/></Suspense>}""")
  (p/'auth.ts').write_text("export function useAuth(){return {user:{id:'synthetic-actor'},profile:null,loading:false,readOnly:false};}")
  (p/'access.ts').write_text("export function useAccessibility(){return {bionicReading:false};}")
  (p/'db.ts').write_text("export const isSupabaseConfigured=false;export const supabase=new Proxy({},{get(){throw Error('Unexpected synthetic DB access')}})")
  (p/'index.html').write_text('<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'fixture.css').write_text(f"""@import {json.dumps(str(ROOT/'app/globals.css'))};\n@source {json.dumps(str(ROOT/'components/ui/voice-input.tsx'))};\n@source {json.dumps(str(ROOT/'components/forum/topic-editor.tsx'))};\n""")
  (p/'main.tsx').write_text(f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{TopicEditor}} from {json.dumps(str(ROOT/'components/forum/topic-editor.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/discussions.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/discussions.json'))};import './fixture.css';
const q=new URLSearchParams(location.search),locale=q.get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
const sessions:any[]=[];
class FakeSpeechRecognition{{starts=0;stops=0;aborts=0;onstart:any;onend:any;onerror:any;onresult:any;constructor(){{sessions.push(this)}}start(){{this.starts++}}stop(){{this.stops++}}abort(){{this.aborts++}}}}
Object.defineProperty(window,'SpeechRecognition',{{value:FakeSpeechRecognition,configurable:true}});
(window as any).fixture={{count:()=>sessions.length,stats:(i:number)=>({{starts:sessions[i].starts,stops:sessions[i].stops,aborts:sessions[i].aborts}}),emit:(i:number,event:string,text?:string)=>{{const s=sessions[i];if(event==='result'){{const result:any=[{{transcript:text}}];result.isFinal=true;s.onresult?.({{resultIndex:0,results:[result]}})}}else s['on'+event]?.({{error:'synthetic'}})}}}};
function Editor(){{const [value,setValue]=useState('Synthetic draft');return <TopicEditor id="fixture-editor" value={{value}} onChange={{setValue}}/>;}}
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='en'?en:tr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><Editor/></main></NextIntlClientProvider>);""")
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
        for scenario in os.environ.get('DICTATION_FIXTURE_SCENARIOS','pending-start,final-after-stop,obsolete-events,preview-unmount,native-error-retry,cancel-pending-start,cancel-pending-stop,timeout-final').split(','):
         ctx=browser.new_context(viewport={'width':width,'height':800})
         def route(request):
          if request.request.url==origin+'/api/generate-alt-text':request.fulfill(status=200,content_type='application/json',body='{"enabled":false}')
          elif request.request.url.startswith(origin+'/'):request.continue_()
          else:request.abort()
         ctx.route('**/*',route)
         page=ctx.new_page();errors=[];page.on('pageerror',lambda _:errors.append(True))
         try:
          page.goto(origin+'/?lang='+lang)
          if scenario=='timeout-final':page.clock.install()
          button=page.locator('.ef-voice-actions button').first;button.wait_for();page.wait_for_function("document.querySelector('.ef-voice-actions button')&&!document.querySelector('.ef-voice-actions button').disabled")
          editor=page.locator('#fixture-editor')
          assert editor.evaluate("e=>getComputedStyle(e).minHeight!=='0px'"),'Actual editor CSS missing'
          # Keyboard: no synthetic recognition instance before explicit press.
          assert page.evaluate('fixture.count()===0')
          press=lambda: (button.focus(),page.keyboard.press('Enter'))
          emit=lambda i,event,text=None:page.evaluate("v=>fixture.emit(...v)",[i,event,text])
          press();page.wait_for_function('fixture.count()===1')
          if scenario=='pending-start':
           press();page.wait_for_timeout(70);ok=page.evaluate('fixture.count()===1&&fixture.stats(0).starts===1')
           emit(0,'start');emit(0,'result',' First');page.wait_for_timeout(70)
           ok=ok and editor.input_value()=='Synthetic draft First'
          elif scenario=='final-after-stop':
           emit(0,'start');page.wait_for_timeout(70);press();page.wait_for_timeout(70)
           emit(0,'result',' Final');page.wait_for_timeout(70)
           ok=editor.input_value()=='Synthetic draft Final' and page.evaluate('fixture.stats(0).stops===1')
           press();page.wait_for_timeout(70);ok=ok and page.evaluate('fixture.count()===1')
           emit(0,'end');page.wait_for_timeout(70);press();page.wait_for_timeout(70);ok=ok and page.evaluate('fixture.count()===2')
          elif scenario=='obsolete-events':
           emit(0,'start');page.wait_for_timeout(70);press();emit(0,'end');page.wait_for_timeout(70);press()
           page.wait_for_function('fixture.count()===2');emit(1,'start');page.wait_for_timeout(70)
           emit(0,'result',' Obsolete');emit(0,'error');emit(0,'start');emit(0,'end');emit(1,'result',' Current');page.wait_for_timeout(100)
           ok=editor.input_value()=='Synthetic draft Current' and page.evaluate('fixture.stats(1).stops===0&&fixture.stats(1).aborts===0') and button.get_attribute('aria-pressed')=='true'
          elif scenario=='preview-unmount':
           emit(0,'start');page.wait_for_timeout(70);page.locator('.ef-editor-toolbar .ef-filters button').nth(1).click();button.wait_for(state='hidden');emit(0,'result',' Obsolete');emit(0,'start');emit(0,'error');page.wait_for_timeout(80)
           page.locator('.ef-editor-toolbar .ef-filters button').first.click();editor.wait_for();page.wait_for_timeout(70);ok=editor.input_value()=='Synthetic draft' and page.evaluate('fixture.stats(0).aborts===1')
          elif scenario=='timeout-final':
           emit(0,'start');page.wait_for_timeout(70);page.clock.fast_forward(31000);page.wait_for_timeout(100)
           ok=page.evaluate('fixture.stats(0).stops===1') and button.get_attribute('aria-busy')=='true'
           emit(0,'result',' Final');emit(0,'end');page.wait_for_timeout(70)
           ok=ok and editor.input_value()=='Synthetic draft Final' and button.get_attribute('aria-busy') is None
          elif scenario.startswith('cancel-pending'):
           if scenario.endswith('stop'):
            emit(0,'start');page.wait_for_timeout(70);press();page.wait_for_timeout(70)
           cancel=page.locator('.ef-voice-actions button').nth(1);cancel.focus();page.keyboard.press('Enter')
           page.wait_for_timeout(70);ok=page.evaluate('fixture.stats(0).aborts===1') and button.evaluate('e=>e===document.activeElement')
           emit(0,'result',' Obsolete');emit(0,'start');emit(0,'end');page.wait_for_timeout(70);press();page.wait_for_function('fixture.count()===2')
           emit(1,'start');emit(1,'result',' Current');page.wait_for_timeout(70)
           ok=ok and editor.input_value()=='Synthetic draft Current'
          else:
           emit(0,'error');page.wait_for_timeout(70);press();page.wait_for_function('fixture.count()===2');emit(1,'start');emit(0,'result',' Obsolete');emit(1,'result',' Current');page.wait_for_timeout(70)
           ok=editor.input_value()=='Synthetic draft Current' and button.get_attribute('aria-pressed')=='true'
          row={'lang':lang,'width':width,'scenario':scenario,'pass':ok and not errors,'instances':page.evaluate('fixture.count()')};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Dictation session boundary failed')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
