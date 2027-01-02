"""Actual seven calculator pages: draft/locale/reset/reflow; synthetic values, no formula/servicedata change."""
import json,os,re,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CASES=[
 ("balthazard","input[type=number]","100","25","max"),
 ("engelli-ayligi","#calc-engelli-ayligi-form-householdSize","21","5","max"),
 ("erken-emeklilik","#calc-erken-emeklilik-form-startDate-label","1800-01-01","2007-08-20","min"),
 ("evde-bakim","#calc-evde-bakim-form-householdSize","0","6","min"),
 ("kidem-ihbar","#calc-service-months","12","8","max"),
 ("otv","#calc-otv-form-priceLabel","-1","1450001","min"),
 ("vergi-indirimi","#calc-vergi-indirimi-form-grossLabel","1000001","45001","max"),
]
def write(p,n,s):(p/n).write_text(s,encoding="utf-8")
def main():
 with tempfile.TemporaryDirectory(prefix="ef-calculator-locale-",dir=ROOT/"_qa_tmp") as work:
  p=Path(work);shutil.copyfile(ROOT/"postcss.config.mjs",p/"postcss.config.mjs")
  with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
  origin=f"http://127.0.0.1:{port}"
  aliases=[{"find":"next/link","replacement":(p/"link.tsx").as_posix()},{"find":"@","replacement":ROOT.as_posix()}]
  config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),work]}}}
  write(p,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps(config)+");")
  write(p,"link.tsx","import React from 'react';export default function Link({href,children,prefetch,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
  imports=[];entries=[]
  for i,(slug,*_) in enumerate(CASES):
   imports.append(f"import Page{i} from {json.dumps((ROOT/f'app/hesaplama/{slug}/page.tsx').as_posix())};");entries.append(json.dumps(slug)+f":Page{i}")
  msgs={}
  for lang in ("tr","en"):
   msgs[lang]={n:json.loads((ROOT/f"messages/{lang}/{n}.json").read_text(encoding="utf-8")) for n in ("calcAylik","calcBalthazard","calcEmeklilik","calcVergi","calcHub")}
  write(p,"main.tsx",f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';{''.join(imports)}import {json.dumps((ROOT/'app/globals.css').as_posix())};const pages={{{','.join(entries)}}};const messages={json.dumps(msgs,ensure_ascii=False)};const q=new URLSearchParams(location.search);const Page=pages[q.get('slug') as keyof typeof pages];function App(){{const [locale,setLocale]=useState(q.get('lang')==='en'?'en':'tr');document.documentElement.lang=locale;(window as any).__setCalcLocale=setLocale;return <NextIntlClientProvider locale={{locale}} messages={{messages[locale]}} timeZone='UTC'><main id='main-content' style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><Page/></main></NextIntlClientProvider>}}createRoot(document.getElementById('root')!).render(<App/>);""")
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
       target="en" if lang=="tr" else "tr"
       for width in (320,1366):
        for slug,selector,invalid,edit,kind in CASES:
         print(f"Case {lang}/{width}/{slug}",flush=True)
         ctx=browser.new_context(viewport={"width":width,"height":900},service_workers="block");page=ctx.new_page();page.set_default_timeout(10000)
         errors=[];blocked=[];checks={};frames=[]
         page.on("pageerror",lambda e:errors.append(str(e)))
         def guard(route):
          req=route.request
          if not req.url.startswith(origin+"/") or req.method not in ("GET","HEAD","OPTIONS"):blocked.append({"method":req.method,"url":req.url});return route.abort()
          return route.continue_()
         ctx.route("**/*",guard)
         try:
          page.goto(origin+"/?slug="+slug+"&lang="+lang,wait_until="domcontentloaded",timeout=45000)
          root=page.locator(".ef-calc-detail");field=root.locator(".ef-calc-fields "+selector).first;field.wait_for()
          initial=field.input_value();summary=root.locator("[data-calculation-summary]");issue=root.locator(".ef-calc-field-issues li").first
          def locale(value):
           page.evaluate("v=>window.__setCalcLocale(v)",value);page.wait_for_function("v=>document.documentElement.lang===v",arg=value);page.wait_for_timeout(150)
          def message(locale,reason):
           if locale=="en":return {"max":"Maximum value:","min":"Minimum value:","empty":"Fill in this field."}[reason]
           return {"max":"En y\u00fcksek de\u011fer:","min":"En d\u00fc\u015f\u00fck de\u011fer:","empty":"Bu alan\u0131 doldurun."}[reason]
          def invalid_state():
           return field.get_attribute("aria-invalid")=="true" and root.locator(".ef-calc-pending").count()==1 and summary.count()==0 and root.locator("[data-calculation-announcement]").inner_text()==""
          locale(target);target_summary=summary.inner_text();locale(lang)
          field.fill(invalid);issue.wait_for();checks["initial_invalid_guard"]=invalid_state() and field.input_value()==invalid and message(lang,kind) in issue.inner_text()
          locale(target);checks["localized_issue_with_draft"]=invalid_state() and field.input_value()==invalid and message(target,kind) in issue.inner_text() and issue.inner_text().startswith(field.get_attribute("aria-label")+":")
          field.fill("");issue.wait_for();checks["required_error_localized"]=invalid_state() and message(target,"empty") in issue.inner_text()
          locale(lang);checks["required_error_switch"]=invalid_state() and field.input_value()=="" and message(lang,"empty") in issue.inner_text()
          locale(target);field.fill(edit);root.locator(".ef-calc-pending").wait_for(state="hidden");checks["valid_edit"]=field.input_value()==edit and field.get_attribute("aria-invalid") is None and summary.count()==1
          field.fill(invalid);issue.wait_for()
          frames=page.evaluate("""async(selector)=>{const root=document.querySelector('.ef-calc-detail');const reset=root.querySelector('.ef-calc-reset');reset.click();const rows=[];for(let i=0;i<8;i++){await new Promise(requestAnimationFrame);const field=root.querySelector('.ef-calc-fields '+selector);rows.push({value:field.value,invalid:field.getAttribute('aria-invalid')==='true',result:!!root.querySelector('[data-calculation-summary]'),pending:!!root.querySelector('.ef-calc-pending')});}return rows;}""",selector)
          root.locator(".ef-calc-pending").wait_for(state="hidden");page.wait_for_timeout(150)
          checks["reset_settled"]=field.input_value()==initial and field.get_attribute("aria-invalid") is None and summary.inner_text()==target_summary
          checks["no_stale_result_frame"]=all(not x["result"] or (x["value"]==initial and not x["invalid"]) for x in frames)
          if slug=="vergi-indirimi":
           custom=root.locator("#calc-custom-discount");custom.fill("1234.755");issue.wait_for();text=issue.inner_text()
           checks["decimal_error_not_whole_number"]=custom.get_attribute("aria-invalid")=="true" and "whole number" not in text and "tam say\u0131" not in text and ("increments of" in text if target=="en" else "art\u0131\u015f aral\u0131\u011f\u0131" in text)
           locale(lang);checks["decimal_draft_survives_locale"]=custom.input_value()=="1234.755" and custom.get_attribute("aria-invalid")=="true" and summary.count()==0 and ("increments of" in issue.inner_text() if lang=="en" else "art\u0131\u015f aral\u0131\u011f\u0131" in issue.inner_text())
           custom.fill("1234.75");root.locator(".ef-calc-pending").wait_for(state="hidden");checks["valid_decimal"]=custom.input_value()=="1234.75" and custom.get_attribute("aria-invalid") is None and summary.count()==1
           custom.fill("");root.locator(".ef-calc-pending").wait_for(state="hidden");checks["optional_empty_valid"]=custom.input_value()=="" and custom.get_attribute("aria-invalid") is None and summary.count()==1
          if slug=="balthazard":
           rows=root.locator(".ef-calc-fields input[type=number]");second=rows.nth(1);surviving_id=second.get_attribute("id");second.fill("100");issue.wait_for()
           root.locator(".ef-calc-remove-rate").first.focus();page.keyboard.press("Enter");survivor=root.locator("#"+surviving_id);issue.wait_for()
           checks["surviving_row_relabelled"]=survivor.input_value()=="100" and survivor.get_attribute("aria-invalid")=="true" and issue.inner_text().startswith(survivor.get_attribute("aria-label")+":") and survivor.evaluate("e=>document.activeElement===e")
           root.locator(".ef-calc-fields button:has(svg.lucide-plus)").first.focus();page.keyboard.press("Enter");issue.wait_for();checks["add_preserves_invalid_row"]=survivor.input_value()=="100" and survivor.get_attribute("aria-invalid")=="true" and summary.count()==0
           root.locator(".ef-calc-remove-rate").first.focus();page.keyboard.press("Enter");root.locator(".ef-calc-pending").wait_for(state="hidden");checks["remove_invalid_row_clears_only_its_issue"]=summary.count()==1 and root.locator(".ef-calc-field-issues li").count()==0
          if slug=="otv":
           presets=root.locator(".ef-calc-fields button[aria-pressed]");field.fill("-1");issue.wait_for();checks["invalid_preset_not_pressed"]=presets.locator("[aria-pressed=true]").count()==0 and all(x=="false" for x in presets.evaluate_all("es=>es.map(e=>e.getAttribute('aria-pressed'))"))
           presets.nth(1).click();root.locator(".ef-calc-pending").wait_for(state="hidden");checks["same_value_preset_repairs_draft"]=field.input_value()==initial and field.get_attribute("aria-invalid") is None and presets.nth(1).get_attribute("aria-pressed")=="true" and summary.inner_text()==target_summary
          checks["reflow"]=page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
          checks["no_external_or_mutation"]=not blocked;checks["no_page_errors"]=not errors
          row={"locale":lang,"width":width,"slug":slug,"checks":checks,"frames":frames,"blocked":blocked,"errors":errors,"pass":all(checks.values())}
         except Exception as e:row={"locale":lang,"width":width,"slug":slug,"checks":checks,"frames":frames,"blocked":blocked,"errors":errors,"error":str(e),"pass":False}
         finally:ctx.close()
         results.append(row);print(json.dumps(row),flush=True)
      print(json.dumps({"count":len(results),"passed":sum(r["pass"] for r in results),"frames":sum(len(r["frames"]) for r in results)}))
      if not all(r["pass"] for r in results):raise AssertionError("Calculator locale/reset regression")
     finally:browser.close()
   finally:
    server.terminate()
    try:server.wait(timeout=10)
    except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()