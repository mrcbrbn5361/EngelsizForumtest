"""Actual site-wide cookie banner, isolated local consent choices only.
No real accounts, credentials, email, provider, or non-loopback requests.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('COOKIE_FIXTURE_ROOT') or Path(__file__).resolve().parents[1])
def main():
 with tempfile.TemporaryDirectory(prefix="ef-cookie-consent-reflow-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":"next/link","replacement":str(p/'link.tsx')},{"find":"@","replacement":str(ROOT)}]
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,...rest}:any){return <a href={href} {...rest}>{children}</a>}")
  (p/'index.html').write_text('<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'fixture.css').write_text(f"""@import {json.dumps(str(ROOT/'app/globals.css'))};\n@source {json.dumps(str(ROOT/'components/layout/cookie-consent-banner.tsx'))};\n""")
  (p/'main.tsx').write_text(f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{CookieConsentBanner}} from {json.dumps(str(ROOT/'components/layout/cookie-consent-banner.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/cookie.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/cookie.json'))};import './fixture.css';
const locale=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{cookie:locale==='en'?en:tr}}}} timeZone="UTC"><main style={{{{minHeight:'130vh',padding:'12px'}}}}><button id="open" onClick={{()=>window.dispatchEvent(new CustomEvent('open-cookie-settings'))}}>Synthetic settings trigger</button><button id="outside">Synthetic outside control</button><CookieConsentBanner/></main></NextIntlClientProvider>);""")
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
      for lang in os.environ.get('COOKIE_FIXTURE_LANGS','tr,en').split(','):
       t=json.loads((ROOT/f'messages/{lang}/cookie.json').read_text())['banner']
       for width,height in (tuple(map(int,size.split('x'))) for size in os.environ.get('COOKIE_FIXTURE_SIZES','320x480,375x667,1366x768').split(',')):
        for scenario in os.environ.get('COOKIE_FIXTURE_SCENARIOS','initial-reject,custom-reject,footer-custom,footer-escape,footer-escape-moved').split(','):
         ctx=browser.new_context(viewport={'width':width,'height':height})
         ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
         page=ctx.new_page();errors=[];page.on('pageerror',lambda _:errors.append(True))
         try:
          page.goto(origin+'/?lang='+lang)
          page.locator('#outside').focus()
          banner=page.get_by_role('dialog',name=t['ariaLabel'])
          trigger=page.locator('#open')
          if scenario.startswith('footer'):
           # Re-open after a previous explicit choice; storage is in this isolated context only.
           banner.get_by_role('button',name=t['rejectAll'],exact=True).click()
           trigger.focus();page.keyboard.press('Enter')
          else:
           banner.wait_for()
           if scenario=='custom-reject':banner.get_by_role('button',name=t['customize'],exact=True).click()
          banner.wait_for()
          orientation=page.evaluate('document.activeElement.id==="outside"') if scenario=='initial-reject' else banner.evaluate('e=>e.contains(document.activeElement)') if scenario.startswith('footer') else True
          page.wait_for_timeout(350)
          # A bottom-fixed dialog must never extend above viewport, and all its controls
          # must be reachable by scrolling within it and keyboard navigation.
          box=banner.bounding_box();contained=box is not None and box['y']>=-1 and box['y']+box['height']<=height+1
          diagnostics=banner.evaluate('e=>({maxHeight:getComputedStyle(e).maxHeight,boxSizing:getComputedStyle(e).boxSizing,overflowY:getComputedStyle(e).overflowY,position:getComputedStyle(e).position,rect:e.getBoundingClientRect().toJSON(),viewport:innerHeight})')
          assert diagnostics['position']=='fixed', 'Actual banner Tailwind utilities not compiled'
          reachable=banner.evaluate("""e=>{const controls=[...e.querySelectorAll('button,input,a[href]')];return controls.every(c=>{c.scrollIntoView({block:'nearest'});const r=c.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1})}""")
          key='engelsizforum_cookie_consent_v2'
          if scenario=='footer-custom':
           page.locator('#consent-analytics').focus();page.keyboard.press('Space')
           save=banner.get_by_role('button',name=t['save'],exact=True);save.focus();page.keyboard.press('Enter');banner.wait_for(state='hidden')
           saved=page.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',key)
           result=saved['analytics'] is True and saved['marketing'] is False and page.evaluate('document.activeElement.id==="open"')
          elif scenario.startswith('footer-escape'):
           if scenario.endswith('-moved'):page.locator('#outside').focus()
           else:page.locator('#consent-analytics').focus()
           page.keyboard.press('Escape')
           banner.get_by_role('button',name=t['customize'],exact=True).wait_for()
           result=(page.evaluate('document.activeElement.id==="outside"') if scenario.endswith('-moved') else banner.get_by_role('button',name=t['customize'],exact=True).evaluate('e=>e===document.activeElement')) and page.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).analytics===false',key)
          else:
           reject=banner.get_by_role('button',name=t['rejectAll'],exact=True);reject.focus();page.keyboard.press('Enter');banner.wait_for(state='hidden')
           saved=page.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',key)
           result=saved['analytics'] is False and saved['marketing'] is False
          row={'lang':lang,'width':width,'height':height,'scenario':scenario,'contained':contained,'layout':diagnostics,'reachable':reachable,'orientation':orientation,'result':result,'pass':contained and reachable and orientation and result and not errors};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Cookie consent controls inaccessible or focus lost')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
