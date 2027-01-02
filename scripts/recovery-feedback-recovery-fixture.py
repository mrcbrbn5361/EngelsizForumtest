"""Actual forgot-password component with local mock SDK; no actual authentication or email."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
SCENES=("edit-success","edit-error","pending-locale","completed-locale","known-locale","link-locale","validation-focus","moved-focus","preview","cooldown")
CANARY="SYNTHETIC_RECOVERY_PROVIDER_FAILURE"
def write(p,n,s):(p/n).write_text(s,encoding="utf-8")
def main():
 (ROOT/"_qa_tmp").mkdir(exist_ok=True)
 with tempfile.TemporaryDirectory(prefix="ef-recovery-feedback-",dir=ROOT/"_qa_tmp") as work:
  p=Path(work);shutil.copyfile(ROOT/"postcss.config.mjs",p/"postcss.config.mjs")
  with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
  origin=f"http://127.0.0.1:{port}"
  aliases=[{"find":n,"replacement":(p/f).as_posix()} for n,f in [("next/link","link.tsx"),("@/components/providers/auth-provider","auth.ts"),("@/lib/supabase","sdk.ts")]]
  aliases.append({"find":"@","replacement":ROOT.as_posix()})
  config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),work]}}}
  write(p,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps(config)+");")
  write(p,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={href} {...props}>{children}</a>}")
  write(p,"auth.ts","export const useAuth=()=>({readOnly:new URLSearchParams(location.search).get('scene')==='preview'});")
  write(p,"sdk.ts",f"""const fixture={{calls:[] as any[],resolve:null as any}};
  (window as any).__recoveryFixture=fixture;
  export const supabase={{auth:{{resetPasswordForEmail:(email:string,options:any)=>{{fixture.calls.push({{email,options}});return new Promise(resolve=>{{fixture.resolve=(kind:string)=>resolve({{error:kind==='success'?null:kind==='known'?{{message:'Too many requests'}}:{{message:{json.dumps(CANARY)}}}}})}})}}}}}};""")
  translations={lang:json.loads((ROOT/f"messages/{lang}/auth.json").read_text(encoding="utf-8")) for lang in ("tr","en")}
  write(p,"main.tsx",f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import Recovery from {json.dumps((ROOT/'app/auth/forgot-password/page.tsx').as_posix())};import {json.dumps((ROOT/'app/globals.css').as_posix())};const messages={json.dumps(translations,ensure_ascii=False)};const initial=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';
  function Fixture(){{const [locale,setLocale]=useState(initial);document.documentElement.lang=locale;(window as any).__setFixtureLocale=(l:string)=>setLocale(l);return <main id='main-content' style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><NextIntlClientProvider locale={{locale}} messages={{{{auth:messages[locale]}}}} timeZone='UTC'><Recovery/></NextIntlClientProvider><button id='elsewhere'>Synthetic other control</button></main>}}createRoot(document.getElementById('root')!).render(<Fixture/>);""")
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
    with sync_playwright() as pw:
     browser=pw.chromium.launch(headless=True,timeout=45000,executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--disable-component-update"])
     rows=[]
     try:
      for lang in ("tr","en"):
       other="en" if lang=="tr" else "tr"
       t=translations[lang]["forgotPassword"];to=translations[other]["forgotPassword"]
       for width in (320,1366):
        for scene in SCENES:
         ctx=browser.new_context(viewport={"width":width,"height":850},service_workers="block");page=ctx.new_page();page.set_default_timeout(10000)
         errors=[];blocked=[];canary=[];checks={}
         page.on("pageerror",lambda e:errors.append(str(e)))
         page.on("console",lambda m:canary.append(True) if CANARY in m.text else None)
         def guard(route):
          req=route.request
          if not req.url.startswith(origin+"/") or req.method not in ("GET","HEAD","OPTIONS"):blocked.append(req.method);return route.abort()
          return route.continue_()
         ctx.route("**/*",guard)
         try:
          page.clock.install()
          suffix="&error=SYNTHETIC_LINK" if scene=="link-locale" else ""
          page.goto(origin+f"/?lang={lang}&scene={scene}"+suffix,wait_until="domcontentloaded",timeout=45000)
          email=page.locator("#reset-email");btn=page.locator("form button[type=submit]");feedback=page.locator("#status-message");email.wait_for()
          active=lambda:page.evaluate("document.activeElement.id")
          calls=lambda:page.evaluate("window.__recoveryFixture.calls")
          def switch():
           page.evaluate("(lang)=>window.__setFixtureLocale(lang)",other);page.wait_for_function("(lang)=>document.documentElement.lang===lang",arg=other);page.clock.run_for(100);page.wait_for_timeout(70)
          if scene=="link-locale":
           feedback.wait_for();checks["initial_link_error"]=feedback.inner_text()==t["linkError"]
           switch();checks["localized_link_error"]=feedback.inner_text()==to["linkError"];checks["no_calls"]=calls()==[]
          elif scene=="preview":
           email.fill("synthetic-one@example.invalid");checks["preview_disabled"]=btn.is_disabled();checks["no_calls"]=calls()==[]
          elif scene=="validation-focus":
           email.fill("invalid-synthetic");btn.click();feedback.wait_for();page.clock.run_for(100)
           checks["validation"]=feedback.inner_text()==t["invalidEmail"]
           checks["feedback_focused"]=active()=="status-message";checks["no_calls"]=calls()==[]
           email.fill("synthetic-one@example.invalid")
           checks["edited_feedback_cleared"]=feedback.count()==0 and not email.get_attribute("aria-describedby")
          else:
           email.fill("synthetic-one@example.invalid");btn.click();page.wait_for_function("window.__recoveryFixture.calls.length===1")
           checks["one_mock_attempt"]=calls()==[{"email":"synthetic-one@example.invalid","options":{"redirectTo":origin+"/auth/callback?type=recovery"}}]
           checks["pending_disabled"]=email.is_disabled() and btn.is_disabled()
           if scene=="pending-locale":switch()
           if scene=="moved-focus":page.locator("#elsewhere").focus()
           outcome="known" if scene=="known-locale" else "unknown" if scene=="edit-error" else "success"
           page.evaluate("(kind)=>window.__recoveryFixture.resolve(kind)",outcome);feedback.wait_for();page.clock.run_for(100);page.wait_for_timeout(100)
           expected=translations[lang]["errors"]["rateLimit"] if outcome=="known" else t["failureDefault"] if outcome=="unknown" else to["sent"] if scene=="pending-locale" else t["sent"]
           checks["current_feedback"]=feedback.inner_text()==expected
           checks["generic_no_identity"]=("synthetic-one@" not in feedback.inner_text() and CANARY not in feedback.inner_text())
           if scene=="moved-focus":checks["no_focus_steal"]=active()=="elsewhere"
           else:checks["feedback_focused"]=active()=="status-message"
           if scene in ("edit-success","edit-error"):
            email.fill("synthetic-two@example.invalid");page.wait_for_timeout(70)
            checks["edited_feedback_cleared"]=feedback.count()==0 and not email.get_attribute("aria-describedby")
            email.fill("synthetic-one@example.invalid");page.wait_for_timeout(50);checks["no_stale_revival"]=feedback.count()==0
           if scene in ("completed-locale","known-locale"):
            switch();checks["localized_completed"]=feedback.inner_text()==(translations[other]["errors"]["rateLimit"] if outcome=="known" else to["sent"])
           if scene=="cooldown":
            checks["cooldown_retained"]=btn.is_disabled() and ("60" in btn.inner_text() or "59" in btn.inner_text())
            email.fill("synthetic-two@example.invalid");checks["cooldown_after_edit"]=btn.is_disabled() and len(calls())==1
          checks["no_raw_console_or_ui"]=not canary and CANARY not in page.locator("body").inner_text()
          checks["no_page_errors"]=not errors;checks["no_external_or_mutation"]=not blocked
          checks["reflow"]=page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
          row={"locale":lang,"width":width,"scene":scene,"checks":checks,"pass":all(checks.values())}
         except Exception as e:row={"locale":lang,"width":width,"scene":scene,"checks":checks,"error":str(e),"page_errors":errors,"blocked":blocked,"pass":False}
         finally:ctx.close()
         rows.append(row);print(json.dumps(row),flush=True)
      print(json.dumps({"count":len(rows),"passed":sum(r["pass"] for r in rows),"checks":sum(len(r["checks"]) for r in rows)}))
      if not all(r["pass"] for r in rows):raise AssertionError("Recovery feedback identity")
     finally:browser.close()
   finally:
    server.terminate()
    try:server.wait(timeout=10)
    except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
