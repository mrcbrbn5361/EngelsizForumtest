"""Actual auth callback in local Chromium with synthetic SDK records only; controlled browser clock."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CANARY="SYNTHETIC_CALLBACK_REJECTION"
SCENARIOS=("reject-login","reject-query","reject-hash","null-login","null-recovery","session-login","session-recovery","unmount","event")
def write(p,n,s):(p/n).write_text(s,encoding="utf-8")
def main():
 with tempfile.TemporaryDirectory(prefix="ef-callback-fallback-",dir=ROOT/"_qa_tmp") as work:
  p=Path(work);shutil.copyfile(ROOT/"postcss.config.mjs",p/"postcss.config.mjs")
  with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
  origin=f"http://127.0.0.1:{port}"
  aliases=[{"find":n,"replacement":(p/f).as_posix()} for n,f in [("next/navigation","router.ts"),("next/link","link.tsx"),("@/lib/supabase","sdk.ts")]]
  aliases.append({"find":"@","replacement":ROOT.as_posix()})
  config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),work]}}}
  write(p,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps(config)+");")
  write(p,"link.tsx","import React from 'react';export default function Link({href,children,prefetch,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
  write(p,"router.ts","const router={replace(path:string){(window as any).__callbackFixture.redirects.push(path)}};export const useRouter=()=>router;")
  write(p,"sdk.ts",f"""const q=new URLSearchParams(location.search),scenario=q.get('scenario'),canary={json.dumps(CANARY)};
const syntheticSession={{user:{{id:'synthetic-viewer'}}}};let listener:((event:string,session:any)=>void)|null=null,rejectPending:(()=>void)|null=null;
const fixture={{reads:0,exchanges:0,unsubscribes:0,redirects:[] as string[],rejectPending(){{if(!rejectPending)throw Error('Synthetic request not pending');rejectPending()}},emit(){{listener?.('SIGNED_IN',syntheticSession)}}}};
(window as any).__callbackFixture=fixture;
export const supabase={{auth:{{
 onAuthStateChange(fn:any){{listener=fn;return {{data:{{subscription:{{unsubscribe(){{fixture.unsubscribes++;listener=null}}}}}}}}}},
 getSession(){{fixture.reads++;if(fixture.reads===1)return Promise.resolve({{data:{{session:null}},error:null}});if(scenario==='unmount'||scenario==='event')return new Promise((_resolve,reject)=>{{rejectPending=()=>reject(new Error(canary))}});if(scenario?.startsWith('reject'))return Promise.reject(new Error(canary));return Promise.resolve({{data:{{session:scenario?.startsWith('session')?syntheticSession:null}},error:null}})}},
 exchangeCodeForSession(){{fixture.exchanges++;throw Error('Forbidden synthetic exchange')}}
}}}};""")
  translations={lang:json.loads((ROOT/f"messages/{lang}/auth.json").read_text(encoding="utf-8")) for lang in ("tr","en")}
  write(p,"main.tsx",f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import Callback from {json.dumps((ROOT/'app/auth/callback/page.tsx').as_posix())};import {json.dumps((ROOT/'app/globals.css').as_posix())};const messages={json.dumps(translations,ensure_ascii=False)};const locale=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;function Fixture(){{const [mounted,setMounted]=useState(true);(window as any).__unmountCallback=()=>setMounted(false);return <main id='main-content' style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}>{{mounted?<Callback/>:<p id='unmounted'>Synthetic other page</p>}}</main>}}createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{auth:messages[locale]}}}} timeZone='UTC'><Fixture/></NextIntlClientProvider>);""")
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
     rows=[]
     try:
      for lang in ("tr","en"):
       t=translations[lang]["callback"]
       for width in (320,1366):
        for scenario in SCENARIOS:
         print(f"Case {lang}/{width}/{scenario}",flush=True)
         ctx=browser.new_context(viewport={"width":width,"height":850},service_workers="block");page=ctx.new_page();page.set_default_timeout(10000)
         errors=[];blocked=[];console_canary=[];checks={}
         page.on("pageerror",lambda e:errors.append(str(e)))
         page.on("console",lambda m:console_canary.append(True) if CANARY in m.text else None)
         def guard(route):
          req=route.request
          if not req.url.startswith(origin+"/") or req.method not in ("GET","HEAD","OPTIONS"):blocked.append({"method":req.method,"url":req.url});return route.abort()
          return route.continue_()
         ctx.route("**/*",guard)
         try:
          page.clock.install()
          suffix="&type=recovery" if scenario in ("reject-query","null-recovery","session-recovery") else "#type=recovery" if scenario=="reject-hash" else ""
          page.goto(origin+"/?lang="+lang+"&scenario="+scenario+"&next=/discussions"+suffix,wait_until="domcontentloaded",timeout=45000)
          title=page.locator("[role=status] h1");title.wait_for();page.wait_for_function("window.__callbackFixture?.reads===1")
          checks["initial_verification"]=title.inner_text()==t["verifying"]
          page.clock.run_for(3600);page.wait_for_timeout(100)
          def state():return page.evaluate("({reads:window.__callbackFixture.reads,redirects:window.__callbackFixture.redirects,exchanges:window.__callbackFixture.exchanges,unsubscribes:window.__callbackFixture.unsubscribes})")
          checks["fallback_read_executed"]=state()["reads"]==2
          if scenario in ("unmount","event"):
           if scenario=="unmount":
            page.evaluate("window.__unmountCallback()");page.locator("#unmounted").wait_for();checks["listener_unsubscribed"]=state()["unsubscribes"]==1
           else:
            page.evaluate("window.__callbackFixture.emit()");page.wait_for_timeout(100);checks["event_success"]=state()["redirects"]==["/discussions"] and title.inner_text()==t["signedIn"]
           page.evaluate("window.__callbackFixture.rejectPending()");page.clock.run_for(1800);page.wait_for_timeout(100)
           checks["no_stale_navigation"]=state()["redirects"]==([] if scenario=="unmount" else ["/discussions"])
          elif scenario in ("session-login","session-recovery"):
           expected="/auth/reset-password" if scenario=="session-recovery" else "/discussions"
           checks["existing_success"]=state()["redirects"]==[expected] and title.inner_text()==t["redirectingToReset" if scenario=="session-recovery" else "signedIn"]
          elif scenario in ("reject-query","reject-hash","null-recovery"):
           redirects=state()["redirects"];parsed=urlparse(redirects[0]) if redirects else urlparse("")
           checks["recovery_guidance"]=title.inner_text()==t["crossDeviceRecoveryError"] and len(redirects)==1 and parsed.path=="/auth/forgot-password" and parse_qs(parsed.query).get("error")==[t["crossDeviceRecoveryError"]]
          else:
           checks["localized_failure_before_redirect"]=title.inner_text()==t["sessionNotVerified"] and state()["redirects"]==[]
           page.clock.run_for(1600);page.wait_for_timeout(100)
           redirects=state()["redirects"];parsed=urlparse(redirects[0]) if redirects else urlparse("")
           checks["login_guidance"]=title.inner_text()==t["sessionNotVerifiedShort"] and len(redirects)==1 and parsed.path=="/login" and parse_qs(parsed.query).get("error")==[t["sessionNotVerifiedRetry"]]
          checks["one_or_zero_redirect"]=len(state()["redirects"])<=1
          checks["no_code_exchange"]=state()["exchanges"]==0
          checks["no_unhandled_rejection"]=not errors
          checks["no_canary_in_feedback_or_console"]=CANARY not in page.locator("body").inner_text() and not console_canary
          checks["no_external_or_mutation"]=not blocked;checks["reflow"]=page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
          row={"locale":lang,"width":width,"scenario":scenario,"checks":checks,"errors":len(errors),"blocked":blocked,"pass":all(checks.values())}
         except Exception as e:row={"locale":lang,"width":width,"scenario":scenario,"checks":checks,"errors":len(errors),"blocked":blocked,"error":str(e),"pass":False}
         finally:ctx.close()
         rows.append(row);print(json.dumps(row),flush=True)
      print(json.dumps({"count":len(rows),"passed":sum(r["pass"] for r in rows)}))
      if not all(r["pass"] for r in rows):raise AssertionError("Auth callback fallback regression")
     finally:browser.close()
   finally:
    server.terminate()
    try:server.wait(timeout=10)
    except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()