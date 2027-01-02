"""Actual ÖTV calculator and shared field validation in isolated Chromium.
Synthetic UI inputs, no legal model changes or network/auth/storage.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-otv-preset-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":"next/link","replacement":str(p/'link.tsx')},{"find":"@","replacement":str(ROOT)}]
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,prefetch,...rest}:any){return <a href={href} {...rest}>{children}</a>}")
  (p/'index.html').write_text('<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'main.tsx').write_text(f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import Page from {json.dumps(str(ROOT/'app/hesaplama/otv/page.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/calcVergi.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/calcVergi.json'))};import {json.dumps(str(ROOT/'app/globals.css'))};
const locale=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{calcVergi:locale==='en'?en:tr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><Page/></main></NextIntlClientProvider>);""")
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
        for scenario in ('invalid-same','empty-same','different-same','engine-preserved','cap-same','alternate','custom-valid','reset'):
         ctx=browser.new_context(viewport={'width':width,'height':800},locale='tr-TR' if lang=='tr' else 'en-US')
         ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
         page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
         try:
          page.goto(origin+'/?lang='+lang)
          field=page.locator('#calc-otv-form-priceLabel');field.wait_for()
          presets=page.locator('.ef-calc-fields button[aria-pressed]');engine=page.locator('#otv-engine-type')
          summary=page.locator('[data-calculation-summary]');pending=page.locator('.ef-calc-pending')
          activate=lambda el:(el.focus(),page.keyboard.press('Enter'),page.wait_for_timeout(100))
          pressed=lambda:presets.evaluate_all("els=>els.map(e=>e.getAttribute('aria-pressed')==='true')")
          selected=lambda i:pressed()==[n==i for n in range(4)]
          initial_summary=summary.text_content()
          if scenario in ('invalid-same','empty-same','different-same','engine-preserved','cap-same'):
           target=0 if scenario=='different-same' else 3 if scenario=='cap-same' else 1
           if scenario=='engine-preserved':engine.select_option('ev_10');page.wait_for_timeout(100)
           if target!=1:activate(presets.nth(target))
           before=summary.text_content();before_value=field.input_value();before_engine=engine.input_value()
           field.fill('' if scenario=='empty-same' else '0');pending.wait_for()
           invalid_truth=pressed()==[False]*4 and field.get_attribute('aria-invalid')=='true' and summary.count()==0
           activate(presets.nth(target))
           ok=invalid_truth and field.input_value()==before_value and field.get_attribute('aria-invalid') is None and not pending.count() and summary.count()==1 and summary.text_content()==before and selected(target) and engine.input_value()==before_engine and presets.nth(target).evaluate("e=>e===document.activeElement")
          elif scenario=='alternate':
           field.fill('0');pending.wait_for();activate(presets.first)
           ok=field.input_value()=='1400000' and selected(0) and summary.count()==1 and not pending.count() and field.get_attribute('aria-invalid') is None
          elif scenario=='custom-valid':
           field.fill('1900000');page.wait_for_timeout(100)
           ok=pressed()==[False]*4 and field.input_value()=='1900000' and summary.count()==1 and not pending.count()
          else:
           engine.select_option('ev_10');field.fill('0');pending.wait_for()
           reset=page.get_by_role('button',name='Reset' if lang=='en' else 'Sıfırla',exact=True);activate(reset)
           ok=field.input_value()=='1850000' and engine.input_value()=='ice_1600' and selected(1) and summary.count()==1 and summary.text_content()==initial_summary and not pending.count() and reset.evaluate('e=>e===document.activeElement')
          assert not errors,errors
          row={'lang':lang,'width':width,'scenario':scenario,'pass':ok,'value':field.input_value(),'pressed':pressed(),'invalid':field.get_attribute('aria-invalid'),'resultVisible':summary.count()==1};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Explicit preset did not restore current price draft')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
