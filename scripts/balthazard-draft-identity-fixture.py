"""Actual Balthazard page and shared calculator validation, isolated browser.
Synthetic values only, no storage, network, auth or calculation-law changes.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-balthazard-draft-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":"next/link","replacement":str(p/'link.tsx')},{"find":"@","replacement":str(ROOT)}]
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,prefetch,...rest}:any){return <a href={href} {...rest}>{children}</a>}")
  (p/'index.html').write_text('<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'main.tsx').write_text(f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import Page from {json.dumps(str(ROOT/'app/hesaplama/balthazard/page.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/calcBalthazard.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/calcBalthazard.json'))};import {json.dumps(str(ROOT/'app/globals.css'))};
const locale=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{calcBalthazard:locale==='en'?en:tr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><Page/></main></NextIntlClientProvider>);""")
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
        for scenario in ('invalid-add','invalid-remove-before','empty-remove-after','remove-invalid','keyboard-remove-last','add-cap','reset','formula'):
         ctx=browser.new_context(viewport={'width':width,'height':800})
         ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
         page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
         try:
          page.goto(origin+'/?lang='+lang)
          inputs=page.locator('.ef-calc-fields input[type=number]');inputs.first.wait_for()
          add=page.get_by_role('button',name='Add New Specialty Rate' if lang=='en' else 'Yeni Branş Oranı Ekle')
          remove=page.locator('.ef-calc-remove-rate');pending=page.locator('.ef-calc-pending');summary=page.locator('[data-calculation-summary]')
          branch='Specialty' if lang=='en' else 'Branş'
          activate=lambda el:(el.focus(),page.keyboard.press('Enter'),page.wait_for_timeout(80))
          values=lambda:inputs.evaluate_all("els=>els.map(e=>e.value)")
          focused=lambda n:inputs.nth(n).evaluate("e=>e===document.activeElement")
          valid_summary=lambda n:summary.count()==1 and summary.text_content().endswith(str(n)+'%')
          def issue_label(index,value):
           field=inputs.nth(index);desc=field.get_attribute('aria-describedby')
           return field.input_value()==value and field.get_attribute('aria-invalid')=='true' and bool(desc) and page.evaluate("""([id,label])=>document.getElementById(id)?.textContent.includes(label)===true""",[desc.split()[-1],f'{branch} {index+1}:']) and pending.is_visible() and summary.count()==0
          if scenario=='invalid-add':
           inputs.first.fill('100');pending.wait_for();activate(add)
           ok=inputs.count()==3 and issue_label(0,'100') and focused(2)
          elif scenario=='invalid-remove-before':
           activate(add);inputs.nth(1).fill('100');pending.wait_for();activate(remove.first)
           ok=inputs.count()==2 and issue_label(0,'100') and focused(0)
          elif scenario=='empty-remove-after':
           activate(add);inputs.first.fill('');pending.wait_for();activate(remove.last)
           ok=inputs.count()==2 and issue_label(0,'') and focused(1)
          elif scenario=='remove-invalid':
           inputs.first.fill('100');pending.wait_for();activate(remove.first)
           ok=values()==['20'] and not pending.count() and valid_summary(20) and focused(0)
          elif scenario=='keyboard-remove-last':
           activate(remove.last)
           ok=values()==['40'] and valid_summary(40) and focused(0)
          elif scenario=='add-cap':
           for n in range(10):activate(add)
           ok=inputs.count()==12 and add.is_disabled() and focused(11)
          elif scenario=='reset':
           activate(add);inputs.nth(1).fill('100');pending.wait_for();reset=page.get_by_role('button',name='Reset' if lang=='en' else 'Sıfırla',exact=True);activate(reset)
           ok=values()==['40','20'] and not pending.count() and valid_summary(52) and reset.evaluate('e=>e===document.activeElement')
          else:
           inputs.first.fill('30');page.wait_for_timeout(80);base=valid_summary(44)
           activate(add);ok=base and values()==['30','20','10'] and valid_summary(50)
           # Existing rounding and recorded 65+ model behavior, not a legal claim.
           page.locator('.ef-calc-fields input[type=checkbox]').check();page.wait_for_timeout(80)
           ok=ok and valid_summary(55)
          assert not errors,errors
          active=page.evaluate("({tag:document.activeElement.tagName,id:document.activeElement.id})")
          row={'lang':lang,'width':width,'scenario':scenario,'pass':ok,'values':values(),'resultVisible':summary.count()==1,'focus':active};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Balthazard draft or keyboard identity lost')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
