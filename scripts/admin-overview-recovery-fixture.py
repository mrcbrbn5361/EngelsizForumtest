"""Actual admin page JSX rendered in local browser fixture; synthetic staff/query contracts only."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
SCENES=("normal","report-reject","verified-reject","badge-reject","ordinary-reject","no-service","denied","role-switch")
def write(p,n,s):(p/n).write_text(s,encoding="utf-8")
def main():
 (ROOT/"_qa_tmp").mkdir(exist_ok=True)
 with tempfile.TemporaryDirectory(prefix="ef-admin-overview-",dir=ROOT/"_qa_tmp") as work:
  p=Path(work);shutil.copyfile(ROOT/"postcss.config.mjs",p/"postcss.config.mjs")
  with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
  origin=f"http://127.0.0.1:{port}"
  aliases=[{"find":n,"replacement":(p/f).as_posix()} for n,f in [("next/link","link.tsx"),("next-intl/server","locale.ts"),("@/lib/admin-access","access.ts"),("@/lib/supabase/server","client.ts"),("@/lib/supabase-server","service.ts")]]
  aliases.append({"find":"@","replacement":ROOT.as_posix()})
  config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"define":{"process.env.SUPABASE_SERVICE_ROLE_KEY":"(new URLSearchParams(window.location.search).get('scene')!=='no-service')"},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),work]}}}
  write(p,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps(config)+");")
  write(p,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={href} {...props}>{children}</a>}")
  write(p,"locale.ts","export const getLocale=async()=>new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';")
  write(p,"access.ts","export const getStaffAccess=async()=>{const f=(window as any).__adminFixture;return f.role==='denied'?null:{id:'synthetic-staff',role:f.role}}")
  write(p,"client.ts","export const createClient=async()=>({from:(table:string)=>({select:(field:string,opts:any)=>{const f=(window as any).__adminFixture;f.calls.push(['ordinary',table,field,opts]);if(f.scene==='ordinary-reject'&&table==='topics')return Promise.reject(Error('Synthetic count rejected'));return Promise.resolve({count:({profiles:11,topics:22,comments:33,categories:44} as any)[table],error:null})}})})")
  write(p,"service.ts","""export const supabaseServer={from:(table:string)=>({select:(field:string,opts:any)=>{
   const finish=(filter:any=null)=>{const f=(window as any).__adminFixture;f.calls.push(['service',table,field,opts,filter]);const tag=table==='reports'?'report':table==='profiles'?'verified':'badge';if(f.scene===tag+'-reject')return Promise.reject(Error('Synthetic privileged count rejected'));return Promise.resolve({count:({reports:55,profiles:66,badges:77} as any)[table],error:null})};
   return table==='badges'?finish():{eq:(field:string,value:any)=>finish([field,value])};
  }})};""")
  write(p,"main.tsx",f"""import React,{{useEffect,useState}} from 'react';import {{createRoot}} from 'react-dom/client';import Admin from {json.dumps((ROOT/'app/admin/page.tsx').as_posix())};import {json.dumps((ROOT/'app/globals.css').as_posix())};
  const q=new URLSearchParams(location.search);document.documentElement.lang=q.get('lang')||'tr';const scene=q.get('scene');const f=(window as any).__adminFixture={{role:scene==='denied'?'denied':q.get('role'),scene,calls:[],serviceConfigured:scene!=='no-service'}};
  function Fixture(){{const [result,setResult]=useState<React.ReactNode>(null),[state,setState]=useState('loading');const run=async()=>{{setResult(null);setState('loading');try{{const view=await Admin();setResult(view);setState('ready')}}catch{{setState('error')}}}};(window as any).__switchRole=async(role:string)=>{{f.role=role;f.calls=[];await run()}};useEffect(()=>{{void run()}},[]);return <main id='main-content' data-state={{state}} style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}>{{result}}</main>}}createRoot(document.getElementById('root')!).render(<Fixture/>);""")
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
       for width in (320,1366):
        for role in ("admin","moderator"):
         for scene in SCENES:
          if os.environ.get("EF_FIXTURE_SMOKE")=="1" and (lang,width,role,scene)!=("tr",320,"admin","normal"):continue
          ctx=browser.new_context(viewport={"width":width,"height":850},service_workers="block");page=ctx.new_page();page.set_default_timeout(10000)
          errors=[];blocked=[];checks={}
          page.on("pageerror",lambda e:errors.append(str(e)))
          def guard(route):
           req=route.request
           if not req.url.startswith(origin+"/") or req.method not in ("GET","HEAD","OPTIONS"):blocked.append(req.method);return route.abort()
           return route.continue_()
          ctx.route("**/*",guard)
          try:
           page.goto(origin+f"/?lang={lang}&role={role}&scene={scene}",wait_until="domcontentloaded",timeout=45000)
           page.wait_for_function("document.querySelector('main')?.dataset.state!=='loading'&&!!document.querySelector('main')")
           calls=page.evaluate("window.__adminFixture.calls");metrics=page.locator("dl.ef-staff-metrics dd span").all_inner_texts()
           checks["rendered"]=page.locator("main").get_attribute("data-state")=="ready"
           if scene=="denied":
            checks["denied_no_queries"]=calls==[];checks["denied_empty"]=not metrics
           else:
            expect=["11","22","33","44","55"]+(["66","77"] if role=="admin" else [])
            if scene=="report-reject":expect[4]="—"
            if scene=="ordinary-reject":expect[1]="—"
            if scene=="verified-reject" and role=="admin":expect[5]="—"
            if scene=="badge-reject" and role=="admin":expect[6]="—"
            if scene=="no-service":expect[4:]=["—"]*(len(expect)-4)
            checks["independent_counts"]=metrics==expect
            checks["ordinary_exact_projection"]=[c[1] for c in calls if c[0]=="ordinary"]==["profiles","topics","comments","categories"] and all(c[2]=="id" and c[3]=={"head":True,"count":"exact"} for c in calls if c[0]=="ordinary")
            service=[c for c in calls if c[0]=="service"]
            checks["role_specific_queries"]=[c[1] for c in service]==([] if scene=="no-service" else ["reports","profiles","badges"] if role=="admin" else ["reports"])
            checks["service_exact_projection"]=all(c[2]=="id" and c[3]=={"head":True,"count":"exact"} and c[4]=={"reports":["status","pending"],"profiles":["is_verified",True],"badges":None}[c[1]] for c in service)
            checks["role_specific_links"]=(page.locator('a[href="/admin/users"]').count()>0)==(role=="admin") and (page.locator('a[href="/admin/categories"]').count()>0)==(role=="admin")
            checks["moderation_link"]=page.locator('a[href="/admin/content"]').count()>=1
            checks["unknown_not_zero"]=page.get_by_role("status").count()==(1 if "—" in expect else 0) and page.locator('dl [aria-label="'+("Veri alınamadı" if lang=="tr" else "Data unavailable")+'"]').count()==expect.count("—")
            if scene=="role-switch":
             page.evaluate("window.__switchRole('denied')");page.wait_for_function("document.querySelector('main')?.dataset.state==='ready'")
             checks["revoked_empty"]=page.locator("dl.ef-staff-metrics").count()==0 and page.evaluate("window.__adminFixture.calls")==[]
           checks["no_errors"]=not errors;checks["no_external_or_mutation"]=not blocked
           checks["reflow"]=page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
           row={"locale":lang,"width":width,"role":role,"scene":scene,"checks":checks,"pass":all(checks.values())}
          except Exception as e:row={"locale":lang,"width":width,"role":role,"scene":scene,"checks":checks,"error":str(e),"page_errors":errors,"blocked":blocked,"body":page.locator("body").inner_text()[:160],"pass":False}
          finally:ctx.close()
          rows.append(row);print(json.dumps(row),flush=True)
      print(json.dumps({"count":len(rows),"passed":sum(r["pass"] for r in rows)}))
      if not all(r["pass"] for r in rows):raise AssertionError("Admin overview count boundary")
     finally:browser.close()
   finally:
    server.terminate()
    try:server.wait(timeout=10)
    except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
