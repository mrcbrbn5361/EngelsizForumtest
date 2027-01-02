"""Synthetic actual DeveloperPortalPage actor/receipt integration, no live DB or app writes."""
import json,os,re,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
A="00000000-0000-4000-8000-000000000001"
B="00000000-0000-4000-8000-000000000002"
def write(p,n,s):(p/n).write_text(s,encoding="utf-8")
def app(owner):return {"client_id":"synthetic-registry-"+owner[-1],"client_name":"Synthetic registry "+owner[-1],"description":None,"logo_url":None,"redirect_uris":["https://example.invalid/callback"],"created_at":"2027-01-01T00:00:00Z"}
def main():
 with tempfile.TemporaryDirectory(prefix="ef-dev-registry-actor-",dir=ROOT/"_qa_tmp") as work:
  p=Path(work);shutil.copyfile(ROOT/"postcss.config.mjs",p/"postcss.config.mjs")
  with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
  origin=f"http://127.0.0.1:{port}"
  aliases=[{"find":n,"replacement":(p/f).as_posix()} for n,f in [("next/link","link.tsx"),("next/image","image.tsx"),("@/components/providers/auth-provider","auth.ts"),("@/components/layout/site-layout","layout.tsx")]]
  aliases.append({"find":"@","replacement":ROOT.as_posix()})
  config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),work]}}}
  write(p,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps(config)+");")
  write(p,"link.tsx","import React from 'react';export default function Link({href,children,prefetch,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
  write(p,"image.tsx","import React from 'react';export default function Image({alt,...props}:any){return <span role='img' aria-label={alt}/>}")
  write(p,"layout.tsx","import React from 'react';export function SiteLayout({children}:any){return <main id='main-content' style={{padding:'12px',maxWidth:'1200px',margin:'auto'}}>{children}</main>}")
  write(p,"auth.ts",f"""import {{useSyncExternalStore}} from 'react';const listeners=new Set<()=>void>();const make=(id:string)=>({{user:{{id}},profile:{{id,username:'synthetic_actor',role:'user'}},loading:false,readOnly:true}});let current=make({json.dumps(A)});(window as any).__setRegistryActor=(id:string)=>{{current=make(id);listeners.forEach(fn=>fn())}};export const useAuth=()=>useSyncExternalStore(fn=>{{listeners.add(fn);return ()=>listeners.delete(fn)}},()=>current,()=>current);""")
  write(p,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import DeveloperPortalPage from {json.dumps((ROOT/'app/developers/page.tsx').as_posix())};import {json.dumps((ROOT/'app/globals.css').as_posix())};const locale=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{}}}} timeZone='UTC'><DeveloperPortalPage/></NextIntlClientProvider>);""")
  write(p,"index.html",'<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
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
    print("Vite ready; starting local driver",flush=True)
    with sync_playwright() as pw:
     print("Driver ready; launching local Chromium",flush=True)
     browser=pw.chromium.launch(headless=True,timeout=45000,executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--disable-component-update"])
     results=[]
     try:
      for lang in ("tr","en"):
       for width in (320,1366):
        for scenario in ("valid","empty","wrong","missing","refresh-wrong","refresh-missing","access","invalid","retry","switch","db-error","server-error","refresh-db-error"):
         print(f"Case {lang}/{width}/{scenario}",flush=True)
         ctx=browser.new_context(viewport={"width":width,"height":850},service_workers="block");page=ctx.new_page();page.set_default_timeout(7000)
         errors=[];blocked=[];requests=[];deferred=[];state={"mode":scenario if scenario in ("empty","wrong","missing","db-error","server-error") else "valid","owner":A}
         page.on("pageerror",lambda e:errors.append(str(e)))
         def response(route,mode,owner):
          data={"apps":[app(owner)],"total":1,"actorId":owner};status=200
          if mode=="wrong":data={"apps":[app(B)],"total":1,"actorId":B}
          elif mode=="missing":data={"apps":[app(B)],"total":1}
          elif mode=="empty":data={"apps":[],"total":0,"actorId":owner}
          elif mode=="access":data={"error":"forbidden"};status=403
          elif mode=="invalid":data={"apps":[{"client_id":"invalid","redirect_uris":None}],"actorId":owner}
          elif mode in ("db-error","server-error"):data={"error":"database_error" if mode=="db-error" else "server_error","message":"SYNTHETIC_DIAGNOSTIC_CANARY","details":"SYNTHETIC_DIAGNOSTIC_CANARY","hint":"SYNTHETIC_DIAGNOSTIC_CANARY"};status=500
          try:route.fulfill(status=status,content_type="application/json",body=json.dumps(data))
          except Exception:
           if mode!="delayed":raise
         def guard(route):
          req=route.request
          if not req.url.startswith(origin+"/") or req.method not in ("GET","HEAD","OPTIONS"):blocked.append({"method":req.method,"url":req.url});return route.abort()
          if req.url.split("?")[0]==origin+"/api/developer/apps":
           requests.append(req.headers.get("x-ef-expected-actor"));mode=state["mode"];owner=state["owner"]
           if mode=="delayed":deferred.append((route,owner));return
           return response(route,mode,owner)
          return route.continue_()
         ctx.route("**/*",guard)
         checks={}
         try:
          page.goto(origin+"/?lang="+lang,wait_until="domcontentloaded",timeout=45000)
          root=page.locator(".ef-developer-portal");root.wait_for()
          def ready(n):
           page.wait_for_function("document.querySelector('.ef-developer-portal') && !document.querySelector('.ef-dev-app-refresh') && Boolean(document.querySelector('.ef-dev-app-registry, .ef-dev-app-status') || document.querySelector('#dev-panel-apps h3'))")
           page.wait_for_timeout(150)
           return len(requests)==n
          def shown(owner):return root.get_by_role("heading",name=app(owner)["client_name"],exact=True).count()==1
          def absent(owner):return root.get_by_text(app(owner)["client_id"],exact=True).count()==0
          def alert():return root.locator(".ef-dev-app-status[role=alert]").count()==1
          def refresh():root.locator(".ef-dev-app-registry .ef-panel-heading button").click()
          def retry():root.locator(".ef-dev-app-status button").first.click()
          checks["initial_completed"]=ready(1)
          checks["initial_actor_header"]=requests[:1]==[A]
          if scenario=="valid":checks["valid_visible"]=shown(A) and not alert()
          elif scenario=="empty":checks["verified_empty"]=not alert() and root.get_by_role("button",name=re.compile("Create your first application|lk Uygulaman")).count()==1
          elif scenario in ("db-error","server-error"):
           checks["generic_failure"]=alert() and absent(A) and absent(B)
          elif scenario in ("wrong","missing"):
           checks["unverified_hidden"]=absent(B) and absent(A) and alert()
          elif scenario in ("refresh-wrong","refresh-missing","access","invalid","retry","refresh-db-error"):
           checks["initial_valid"]=shown(A)
           state["mode"]={"refresh-wrong":"wrong","refresh-missing":"missing","access":"access","invalid":"invalid","retry":"wrong","refresh-db-error":"db-error"}[scenario];refresh()
           checks["refresh_completed"]=ready(2)
           if scenario in ("invalid","refresh-db-error"):checks["verified_stale_retained"]=shown(A) and alert()
           else:checks["unverified_clears_previous"]=absent(A) and absent(B) and alert()
           if scenario=="retry":
            if alert():state["mode"]="valid";retry();checks["retry_current"]=ready(3) and shown(A) and not alert()
            else:checks["retry_current"]=False
          else:
           checks["initial_valid"]=shown(A);state["mode"]="delayed";refresh();page.wait_for_timeout(200)
           checks["pending_request"]=len(deferred)==1
           state.update(mode="valid",owner=B);page.evaluate("id=>window.__setRegistryActor(id)",B)
           checks["new_actor"]=ready(3) and shown(B) and absent(A) and requests[-1]==B
           for route,owner in deferred:response(route,"delayed",owner)
           page.wait_for_timeout(150);checks["old_receipt_ignored"]=shown(B) and absent(A)
          checks["diagnostic_canary_never_rendered"]=root.get_by_text("SYNTHETIC_DIAGNOSTIC_CANARY",exact=False).count()==0
          checks["no_external_or_mutation"]=not blocked;checks["no_page_errors"]=not errors
          checks["reflow"]=page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
          row={"lang":lang,"width":width,"scenario":scenario,"checks":checks,"requests":requests,"blocked":blocked,"errors":errors,"pass":all(checks.values())}
         except Exception as e:row={"lang":lang,"width":width,"scenario":scenario,"checks":checks,"requests":requests,"blocked":blocked,"errors":errors,"error":str(e),"pass":False}
         finally:
          for route,owner in deferred:
           try:route.abort()
           except Exception:pass
          ctx.close()
         results.append(row);print(json.dumps(row),flush=True)
      print(json.dumps({"count":len(results),"passed":sum(r["pass"] for r in results)}))
      if not all(r["pass"] for r in results):raise AssertionError("Registry actor receipt boundary regression")
     finally:browser.close()
   finally:
    server.terminate()
    try:server.wait(timeout=10)
    except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()