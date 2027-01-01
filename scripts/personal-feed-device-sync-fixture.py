"""Real Chromium, real device-local personal-feed components across two tabs.
Synthetic account/topics; all browser network except local fixture rejected.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
KEY='ef_personal_feed_v1:synthetic-account'
def main():
 with tempfile.TemporaryDirectory(prefix="ef-feed-sync-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":"next/link","replacement":str(p/'link.tsx')},{"find":"@","replacement":str(ROOT)}]
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,prefetch,...rest}:any){return <a href={href} {...rest}>{children}</a>}")
  (p/'index.html').write_text('<!DOCTYPE html><html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'main.tsx').write_text(f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';
import PersonalFeed from {json.dumps(str(ROOT/'components/personal-feed/feed.tsx'))};import Preferences from {json.dumps(str(ROOT/'components/personal-feed/preferences.tsx'))};
const q=new URLSearchParams(location.search),locale=q.get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
const accountId='synthetic-account',category={{id:'synthetic-category',slug:'mevzuat-ve-haklar',name:'Synthetic category',parent_id:null,is_private:false,description:null}};
const topic={{id:'synthetic-topic',title:'Synthetic public topic',category_id:category.id,created_at:new Date(Date.now()-60000).toISOString(),comments_count:0,views_count:0}};
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{}}}} timeZone="UTC">{{q.has('preferences')?<Preferences accountId={{accountId}}/>:<PersonalFeed accountId={{accountId}} topics={{[topic]}} categories={{[category]}} loading={{false}} error={{false}}/>}}</NextIntlClientProvider>);""")
  env={"PATH":os.environ["PATH"],"HOME":work,"CI":"1","NODE_ENV":"development"}
  with open(p/'vite.log','w') as log:
   server=subprocess.Popen([str(ROOT/'node_modules/.bin/vite'),'--config',str(p/'vite.config.mts')],cwd=p,env=env,stdout=log,stderr=subprocess.STDOUT)
   try:
    for i in range(60):
     try:urllib.request.urlopen(origin,timeout=1).close();break
     except Exception:
      if server.poll() is not None:raise RuntimeError((p/'vite.log').read_text())
      time.sleep(.5)
    else:raise RuntimeError("Fixture failed to start")
    with sync_playwright() as pw:
     browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
     results=[]
     try:
      for lang in ('tr','en'):
       for width in (320,1366):
        for scenario in (('external-choice',) if '--reload-only' in sys.argv else ('draft-marker','stale-cleared','stale-changed','external-choice')):
         ctx=browser.new_context(viewport={'width':width,'height':768})
         ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
         a=ctx.new_page();b=ctx.new_page();errors=[]
         for page in (a,b):page.on('pageerror',lambda e:errors.append(str(e)))
         try:
          a.goto(origin+'/?lang='+lang)
          a.evaluate("([key])=>localStorage.setItem(key,JSON.stringify({enabled:true,interests:['rights'],frequency:'on-visit',seenAt:Date.now()-3600000}))",[KEY]);a.reload()
          marker=a.locator('.ef-personal-update button');marker.wait_for()
          b.goto(origin+'/?preferences&lang='+lang)
          health=b.locator('input[type=checkbox]').nth(4);health.wait_for();health.check()
          if scenario=='draft-marker':
           b.locator('select').select_option('weekly');marker.click()
           a.locator('.ef-personal-update').wait_for(state='hidden');b.wait_for_timeout(150)
           preserved=health.is_checked() and b.locator('select').input_value()=='weekly'
           b.locator('.ef-personal-actions .ef-primary').click()
           raw=b.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",KEY)
           ok=preserved and raw['interests']==['rights','health'] and raw['frequency']=='weekly'
          elif scenario in ('stale-cleared','stale-changed'):
           # An storage mutation immediately before the existing marker handler models
           # a delayed cross-tab event deterministically; no external network.
           a.evaluate("""([key,scenario])=>{if(scenario==='stale-cleared')localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify({enabled:true,interests:['health'],frequency:'weekly',seenAt:1}));document.querySelector('.ef-personal-update button').click()}""",[KEY,scenario])
           raw=a.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",KEY)
           ok=raw is None if scenario=='stale-cleared' else raw['interests']==['health'] and raw['frequency']=='weekly' and raw['seenAt']==1
          else:
           # Separate settings tab changes saved selection while owner has a draft.
           a.evaluate("(key)=>localStorage.setItem(key,JSON.stringify({enabled:true,interests:['employment'],frequency:'daily',seenAt:1}))",KEY)
           b.wait_for_timeout(150)
           # Dirty draft should remain visible but cannot silently overwrite changed selection.
           ok=health.is_checked() and b.locator('.ef-personal-actions .ef-primary').is_disabled()
           raw=b.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",KEY)
           ok=ok and raw['interests']==['employment']
           if '--reload-only' in sys.argv:
            reload=b.get_by_role('button',name='Load current choices' if lang=='en' else 'Güncel seçimleri yükle')
            reload.click()
            assert not health.is_checked() and b.locator('input[type=checkbox]').nth(2).is_checked()
            health.check();b.locator('.ef-personal-actions .ef-primary').click()
            raw=b.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",KEY)
            ok=ok and raw['interests']==['employment','health'] and raw['frequency']=='daily'
          assert not errors,errors
          row={'locale':lang,'width':width,'scenario':scenario,'pass':ok};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('personal-feed draft/marker conflict')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
