"""Actual AccessibilityProvider, SkipNav and settings Toggle; synthetic local
document and browser device preference only. No actual account or network."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-reading-ruler-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":"./auth-provider","replacement":str(p/'auth.ts')},{"find":"next/navigation","replacement":str(p/'nav.ts')},{"find":"@/lib/supabase","replacement":str(p/'db.ts')},{"find":"@","replacement":str(ROOT)}]
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'auth.ts').write_text("export function useAuth(){return {user:null,readOnly:true};}")
  (p/'nav.ts').write_text("export const usePathname=()=>'/synthetic';export const useSearchParams=()=>new URLSearchParams(location.search);")
  (p/'db.ts').write_text("export const isSupabaseConfigured=false;export const supabase=new Proxy({},{get(){throw Error('Unexpected database access')}})")
  (p/'index.html').write_text('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'main.tsx').write_text(f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider,useTranslations,useLocale}} from 'next-intl';
import {{AccessibilityProvider,useAccessibility}} from {json.dumps(str(ROOT/'components/providers/accessibility-provider.tsx'))};import {{SkipNav}} from {json.dumps(str(ROOT/'components/accessibility/skip-nav.tsx'))};import {{Toggle}} from {json.dumps(str(ROOT/'components/accessibility/settings-controls.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/a11y.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/a11y.json'))};import {json.dumps(str(ROOT/'app/globals.css'))};
function Content(){{const a=useAccessibility(),t=useTranslations('a11y.menu'),lang=useLocale();return <>
<SkipNav/><header style={{{{height:'12rem',padding:'1rem'}}}}><h1>EngelsizForum synthetic fixture</h1><div style={{{{maxWidth:'260px'}}}}><Toggle label={{t('neuro.readingRuler.label')}} description={{t('neuro.readingRuler.description')}} active={{a.readingRuler}} onChange={{()=>a.updateSettings({{readingRuler:!a.readingRuler}})}}/></div></header>
<main id="main-content" tabIndex={{-1}} style={{{{minHeight:'1800px',padding:'12px'}}}}><h2>{{lang==='en'?'Synthetic forum discussion':'Sentetik forum tartışması'}}</h2>
<button id="responsive-target" className="ef-secondary">Synthetic focus</button><div style={{{{height:'1rem'}}}}/>
<div id="nested" style={{{{height:'200px',overflowY:'auto',border:'1px solid',padding:'4px'}}}}><div style={{{{height:'100px'}}}}/><button id="nested-target" className="ef-secondary">Synthetic nested focus</button><div style={{{{height:'300px'}}}}/></div>
<div style={{{{height:'650px'}}}}/><button id="deep-target">Synthetic later focus</button></main><style>{{'@media(max-width:500px){{#responsive-target{{margin-top:100px}}}}'}}</style></>}}
const locale=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{a11y:locale==='en'?en:tr}}}} timeZone="UTC"><AccessibilityProvider><Content/></AccessibilityProvider></NextIntlClientProvider>);""")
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
        for scenario in ('skip-link','nested-scroll','resize','enable-current','pointer-scroll','keyboard-tab','disable'):
         ctx=browser.new_context(viewport={'width':width,'height':700})
         ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
         page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
         try:
          page.add_init_script("localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({readingRuler:"+('false' if scenario=='enable-current' else 'true')+",fontSize:'md',reducedMotion:false}));")
          page.goto(origin+'/?lang='+lang)
          page.locator('#nested-target').wait_for()
          ruler=page.locator('.reading-ruler')
          if scenario!='enable-current':ruler.wait_for()
          measure="""()=>{const r=document.querySelector('.reading-ruler'),target=document.activeElement,box=target.getBoundingClientRect(),raw=box.top+Math.min(box.height/2,24),expected=Math.min(innerHeight-24,Math.max(24,raw));return{active:target.id,center:parseFloat(r.style.top)+24,expected,scroll:scrollY};}"""
          if scenario=='skip-link':
           page.locator('.skip-link').focus();page.keyboard.press('Enter')
           page.wait_for_timeout(900);state=page.evaluate(measure);ok=state['active']=='main-content' and abs(state['center']-state['expected'])<=2
          elif scenario=='nested-scroll':
           page.locator('#nested-target').focus();page.wait_for_timeout(50);page.locator('#nested').evaluate("e=>e.scrollTop=55")
           page.wait_for_timeout(150);state=page.evaluate(measure);ok=state['active']=='nested-target' and abs(state['center']-state['expected'])<=2
          elif scenario=='resize':
           page.locator('#responsive-target').focus();page.wait_for_timeout(50);page.set_viewport_size({'width':1366 if width==320 else 320,'height':700})
           page.wait_for_timeout(150);state=page.evaluate(measure);ok=state['active']=='responsive-target' and abs(state['center']-state['expected'])<=2
          elif scenario=='enable-current':
           toggle=page.get_by_role('switch');toggle.focus();page.keyboard.press('Enter');ruler.wait_for();page.wait_for_timeout(100)
           state=page.evaluate(measure);ok=abs(state['center']-state['expected'])<=2
          elif scenario=='pointer-scroll':
           page.mouse.move(100,170);page.wait_for_timeout(70);page.evaluate("window.scrollTo(0,120)");page.wait_for_timeout(150)
           state=page.evaluate(measure);ok=abs(state['center']-170)<=2
          elif scenario=='keyboard-tab':
           page.locator('#nested-target').focus();page.keyboard.press('Tab');page.wait_for_timeout(150)
           state=page.evaluate(measure);ok=state['active']=='deep-target' and abs(state['center']-state['expected'])<=2
          else:
           toggle=page.get_by_role('switch');toggle.focus();page.keyboard.press('Enter');ruler.wait_for(state='hidden')
           page.mouse.move(100,175);page.locator('#responsive-target').focus();page.evaluate("window.scrollTo(0,100)");page.wait_for_timeout(100)
           state={'absent':ruler.count()==0};ok=state['absent']
          assert not errors,errors
          row={'locale':lang,'width':width,'scenario':scenario,'pass':ok,**state};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Reading ruler lost focus tracking')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
