"""Actual visitor stats browser UI with local counts and inert speech engine; no heartbeat."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
SCENARIOS=("off","normal","busy","constructor-error","speech-error","event-error","network-error","unmount-busy")
def write(p,n,s):(p/n).write_text(s,encoding="utf-8")
def main():
 (ROOT/"_qa_tmp").mkdir(exist_ok=True)
 with tempfile.TemporaryDirectory(prefix="ef-visitor-",dir=ROOT/"_qa_tmp") as work:
  p=Path(work);shutil.copyfile(ROOT/"postcss.config.mjs",p/"postcss.config.mjs")
  with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
  origin=f"http://127.0.0.1:{port}"
  aliases=[{"find":n,"replacement":(p/f).as_posix()} for n,f in [("next/link","link.tsx"),("@/components/providers/auth-provider","auth.ts")]]
  aliases.append({"find":"@","replacement":ROOT.as_posix()})
  config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),work]}}}
  write(p,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps(config)+");")
  write(p,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={href} {...props}>{children}</a>}")
  write(p,"auth.ts","export const useAuth=()=>({readOnly:true});")
  write(p,"main.tsx",f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import Visitor from {json.dumps((ROOT/'app/visitor-stats/page.tsx').as_posix())};import {json.dumps((ROOT/'app/globals.css').as_posix())};const locale=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;function Fixture(){{const [mounted,setMounted]=useState(true);(window as any).__unmountVisitor=()=>setMounted(false);return <main id='main-content' style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}>{{mounted?<Visitor/>:<p id='unmounted'>Synthetic other page</p>}}</main>}}createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{}}}} timeZone='UTC'><Fixture/></NextIntlClientProvider>);""")
  write(p,"index.html",'<!doctype html><html data-theme="dark" data-font-size="xl" data-preview="true"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  env={k:os.environ[k] for k in ("PATH","SystemRoot","WINDIR","COMSPEC","PATHEXT","TEMP","TMP") if k in os.environ};env.update({"HOME":work,"USERPROFILE":work,"CI":"1","NODE_ENV":"development","VERCEL_ENV":"test"})
  with open(p/"vite.log","w") as log:
   server=subprocess.Popen([shutil.which("node"),str(ROOT/"node_modules/vite/bin/vite.js"),"--config",str(p/"vite.config.mts")],cwd=p,env=env,stdout=log,stderr=subprocess.STDOUT)
   try:
    for _ in range(60):
     try:urllib.request.urlopen(origin,timeout=1).close();break
     except Exception:
      if server.poll() is not None:raise RuntimeError((p/"vite.log").read_text())
      time.sleep(.5)
    else:raise RuntimeError("Fixture server not ready")
    with sync_playwright() as pw:
     browser=pw.chromium.launch(headless=True,timeout=45000,executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--disable-component-update"])
     rows=[]
     try:
      for lang in ("tr","en"):
       for width in (320,1366):
        for scene in SCENARIOS:
         ctx=browser.new_context(viewport={"width":width,"height":850},service_workers="block");page=ctx.new_page();page.set_default_timeout(10000)
         errors=[];blocked=[];reads=[];checks={}
         page.on("pageerror",lambda e:errors.append(str(e)))
         ctx.add_init_script("""(() => {
           const scene=new URLSearchParams(location.search).get('scene');
           const f=window.__speechFixture={spoken:[],cancels:0,current:null,host:scene==='busy',pending:false};
           Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class {constructor(text){if(scene==='constructor-error')throw Error('Synthetic speech construction');this.text=text;} }});
           const engine={get speaking(){return f.host||!!f.current},get pending(){return f.pending},cancel(){f.cancels++;f.host=false;f.current=null;f.pending=false},
           speak(u){if(scene==='speech-error')throw Error('Synthetic speech execution');f.spoken.push({text:u.text,lang:u.lang});f.current=u;u.onstart?.();if(scene==='event-error'){f.current=null;u.onerror?.({error:'synthetic'})}}};
           Object.defineProperty(window,'speechSynthesis',{configurable:true,value:engine});
         })()""")
         def guard(route):
          req=route.request
          if req.url==origin+"/api/visitor-stats" and req.method=="GET":
           reads.append(1);n=len(reads)
           if scene=="network-error" and n==2:return route.fulfill(status=503,content_type="application/json",body="{}")
           return route.fulfill(status=200,content_type="application/json",body=json.dumps({"total_visitors":100+n,"active_visitors":n,"available":True}))
          if not req.url.startswith(origin+"/") or req.method not in ("GET","HEAD","OPTIONS"):blocked.append(req.method);return route.abort()
          return route.continue_()
         ctx.route("**/*",guard)
         try:
          page.clock.install()
          page.goto(origin+f"/?lang={lang}&scene={scene}",wait_until="domcontentloaded",timeout=45000)
          v=page.locator(".ef-monitor-value");v.first.wait_for();page.clock.run_for(1000);page.wait_for_function("document.querySelector('.ef-monitor-value')?.textContent==='101'")
          toggle=page.get_by_role("button",name="Sesli anons" if lang=="tr" else "Voice announcements")
          checks["initial_opt_out"]=toggle.get_attribute("aria-pressed")=="false"
          checks["heartbeat_preview_disabled"]=page.get_by_role("switch").is_disabled()
          if scene!="off":toggle.click();page.clock.run_for(100)
          page.clock.run_for(30500);page.wait_for_timeout(200)
          labels=page.locator("[role=status],[role=alert]").all_inner_texts();speech=page.evaluate("({spoken:__speechFixture.spoken,cancels:__speechFixture.cancels,host:__speechFixture.host})")
          if scene=="network-error":
           checks["error_retains_previous"]=v.all_inner_texts()==["101","1"] and any(("Bağlantı sorunu" if lang=="tr" else "Connection issue") in x for x in labels)
          else:
           checks["valid_counts_adopted"]=v.all_inner_texts()==["102","2"]
           checks["connected"]=any(("Bağlı" if lang=="tr" else "Connected") in x for x in labels)
          checks["two_reads"]=len(reads)==2
          if scene in ("constructor-error","speech-error","event-error"):
           checks["optional_failure_feedback"]=any(("Sesli anons oynatılamadı" if lang=="tr" else "Voice announcement could not play") in x for x in labels)

          if scene=="normal":
           checks["localized_announcement"]=speech["spoken"]==[{"text":"Aktif cihaz: 2" if lang=="tr" else "Active devices: 2","lang":"tr-TR" if lang=="tr" else "en-US"}]
          if scene=="off":checks["opt_out_no_speech"]=speech["spoken"]==[] and speech["cancels"]==0
          if scene=="busy":checks["host_preserved"]=speech["host"] and not speech["spoken"] and speech["cancels"]==0
          if scene=="unmount-busy":
           page.evaluate("__speechFixture.pending=true;__speechFixture.host=true;window.__unmountVisitor()");page.locator("#unmounted").wait_for()
           checks["unmount_host_preserved"]=page.evaluate("__speechFixture.host && __speechFixture.pending")
          checks["no_errors"]=not errors;checks["no_external_or_mutation"]=not blocked
          checks["reflow"]=page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
          row={"locale":lang,"width":width,"scene":scene,"checks":checks,"pass":all(checks.values())}
         except Exception as e:row={"locale":lang,"width":width,"scene":scene,"checks":checks,"error":str(e),"pass":False}
         finally:ctx.close()
         rows.append(row);print(json.dumps(row),flush=True)
      print(json.dumps({"count":len(rows),"passed":sum(r["pass"] for r in rows)}))
      if not all(r["pass"] for r in rows):raise AssertionError("Visitor announcement boundary")
     finally:browser.close()
   finally:
    server.terminate()
    try:server.wait(timeout=10)
    except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
