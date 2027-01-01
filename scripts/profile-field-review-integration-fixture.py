"""Actual ProfileManagementPage -> loopback HTTP -> actual updateProfileServerAction; synthetic auth/DB only."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-profile-field-") as work:
        path=Path(work);(path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True);shutil.copyfile(ROOT/"postcss.config.mjs",path/"postcss.config.mjs")
        with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find":name,"replacement":str(path/file)} for name,file in [("next/link","link.tsx"),("next/navigation","nav.ts"),("next/dynamic","dynamic.ts"),("next/headers","headers.ts"),("next/cache","cache.ts"),("@supabase/ssr","ssr.ts"),("@/lib/supabase-server","service.ts"),("@/lib/supabase","browser-db.ts"),("@/components/providers/auth-provider","auth.ts"),("@/components/forum/classic-sidebar","sidebar.tsx"),("@/components/profile/avatar-uploader","avatar.tsx"),("@/components/profile/change-password-card","password.tsx"),("@/components/ui/bionic-markdown","markdown.tsx"),("@/app/actions","proxy.ts")]]
        aliases.append({"find":"@","replacement":str(ROOT)})
        config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),str(path)]}}}
        plugin=f"""function bridge(){{return {{name:'synthetic-profile-bridge',configureServer(server:any){{server.middlewares.use(async(req:any,res:any,next:any)=>{{
const url=new URL(req.url,'http://127.0.0.1');if(!url.pathname.startsWith('/__fixture/')&&url.pathname!=='/api/generate-alt-text')return next();
res.setHeader('content-type','application/json');const json=(x:any)=>res.end(JSON.stringify(x));
try{{if(url.pathname==='/api/generate-alt-text')return json({{enabled:false}});
const svc=await server.ssrLoadModule({json.dumps(str(path/"service.ts"))});const fx=svc.fixture;const action=await server.ssrLoadModule({json.dumps(str(ROOT/"app/actions.ts"))});
let body:any={{}};if(req.method==='POST'){{let raw='';for await(const chunk of req){{raw+=chunk;if(raw.length>4096)throw Error('synthetic request too large');}}body=JSON.parse(raw||'{{}}');}}
if(url.pathname==='/__fixture/reset'){{fx.reset();return json({{ok:true}});}}
if(url.pathname==='/__fixture/state')return json(fx.state);
if(url.pathname==='/__fixture/mode'){{fx.state.mode=body.mode;return json({{ok:true}});}}
if(url.pathname==='/__fixture/actor'){{fx.state.actor=body.actor;return json({{ok:true}});}}
if(url.pathname==='/__fixture/profile')return json(fx.state.rows.find((p:any)=>p.id===fx.state.actor)||null);
if(url.pathname==='/__fixture/remote'){{Object.assign(fx.state.rows.find((p:any)=>p.id===fx.state.actor),body);return json({{ok:true}});}}
if(url.pathname==='/__fixture/publish'){{fx.state.calls.push(body);return json(await action.updateProfileServerAction(body.patch,body.actor,body.review));}}
res.statusCode=404;return json({{success:false}});
}}catch(e){{res.statusCode=500;return json({{fixtureError:String(e)}});}}
}})}}}}}}"""
        write(path,"vite.config.mts","import {defineConfig} from 'vite';"+plugin+"\nexport default defineConfig({ ..."+json.dumps(config)+",plugins:[bridge()]});")
        write(path,"index.html",'<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"service.ts",f"""import {{createProfileFieldFixture,OTHER}} from {json.dumps(str(ROOT/"scripts/fixtures/profile-field-db.ts"))};export {{OTHER}};export const fixture=createProfileFieldFixture();export const supabaseServer=fixture.db;export const getSupabaseServer=()=>{{throw Error('Unexpected privileged client')}};""")
        write(path,"ssr.ts","import {fixture} from './service';export const createServerClient=()=>fixture.db;")
        write(path,"headers.ts","export const cookies=async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}});")
        write(path,"cache.ts","export const revalidatePath=()=>{};")
        write(path,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
        write(path,"nav.ts","const router={push:(path:string)=>{(window as any).__topicPath=path},refresh:()=>{}};export const useRouter=()=>router;export const useSearchParams=()=>new URLSearchParams(location.search);")
        write(path,"dynamic.ts","export default function dynamic(){return ()=>null;}")
        write(path,"auth.ts","""import {useSyncExternalStore,useEffect} from 'react';let current:any=null;const listeners=new Set<()=>void>();const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn)}};const refreshProfile=async()=>{const res=await fetch('/__fixture/profile');current=await res.json();for(const fn of listeners)fn()};(window as any).__refreshProfile=refreshProfile;export const useAuth=()=>{const p=useSyncExternalStore(subscribe,()=>current);useEffect(()=>{if(!current)void refreshProfile()},[]);return {user:p?{id:p.id,email:'synthetic@example.invalid'}:null,profile:p,loading:!p,refreshProfile,readOnly:new URLSearchParams(location.search).has('preview')}};""")
        write(path,"browser-db.ts","""export const isSupabaseConfigured=true;export const supabase={from:()=>({select:()=>({order:async()=>({data:[{id:'00000000-0000-4000-8000-000000000073',name:'Synthetic category',slug:'synthetic-category',parent_id:null,is_private:false}],error:null})})})};""")
        write(path,"sidebar.tsx","export default function Sidebar(){return null;}")
        write(path,"avatar.tsx","export function AvatarUploader(){return null;}")
        write(path,"password.tsx","export function ChangePasswordCard(){return null;}")
        write(path,"markdown.tsx","import React from 'react';export function BionicMarkdown({content}:any){return <p>{content}</p>}")
        write(path,"proxy.ts","""export const updateProfileServerAction=async(patch:any,actor:string,review:any)=>{const res=await fetch('/__fixture/publish',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({patch,actor,review})});return res.json()};""")
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{Toaster}} from 'sonner';import Page from {json.dumps(str(ROOT/"app/profile/page.tsx"))};import en from {json.dumps(str(ROOT/"messages/en/discussions.json"))};import tr from {json.dumps(str(ROOT/"messages/tr/discussions.json"))};import {json.dumps(str(ROOT/"app/globals.css"))};
const locale=new URLSearchParams(location.search).get('lang')||'en';createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='tr'?tr:en}}}}><Page/><Toaster/></NextIntlClientProvider>);""")
        env={"PATH":os.environ["PATH"],"HOME":work,"CI":"1","NODE_ENV":"development","VERCEL_ENV":"test"}
        with open(path/"vite.log","w") as log:
            server=subprocess.Popen([str(ROOT/"node_modules/.bin/vite"),"--config",str(path/"vite.config.mts")],cwd=path,env=env,stdout=log,stderr=subprocess.STDOUT)
            try:
                for _ in range(60):
                    try:urllib.request.urlopen(origin,timeout=1).close();break
                    except Exception:
                        if server.poll() is not None:raise RuntimeError((path/"vite.log").read_text())
                        time.sleep(.5)
                else:raise RuntimeError("fixture not ready")
                def api(route,body=None):
                    request=urllib.request.Request(origin+"/__fixture/"+route,data=json.dumps(body).encode() if body is not None else None,headers={"Content-Type":"application/json"})
                    with urllib.request.urlopen(request,timeout=15) as res:return json.load(res)
                with sync_playwright() as p:
                    browser=p.chromium.launch(headless=True,executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
                    try:
                        results=[]
                        for lang in ["en","tr"]:
                            for scenario in ["normal","clean-refresh","dirty-refresh","unseen-conflict","race","null-prior","preview"]:
                                api("reset",{"mode":"normal"})
                                if scenario=="null-prior":api("remote",{"bio":None})
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    page.goto(origin+"/?lang="+lang+("&preview" if scenario=="preview" else ""),wait_until="domcontentloaded")
                                    bio=page.get_by_label("Biyografi" if lang=="tr" else "Biography",exact=True)
                                    name=page.get_by_label("Ad soyad" if lang=="tr" else "Full name",exact=True)
                                    bio.wait_for(timeout=20000);bio.fill("My synthetic bio")
                                    submit=page.get_by_role("button",name="Değişiklikleri kaydet" if lang=="tr" else "Save changes",exact=True)
                                    if scenario=="preview":
                                        success=submit.is_disabled() and not api("state")["writes"]
                                    elif scenario=="clean-refresh":
                                        api("remote",{"full_name":"Remote synthetic name"});page.evaluate("window.__refreshProfile()");page.wait_for_timeout(150)
                                        before=name.input_value()=="Remote synthetic name";submit.click()
                                        for _ in range(100):
                                            if api("state")["calls"] and not bio.is_disabled():break
                                            page.wait_for_timeout(50)
                                        state=api("state");success=before and state["rows"][0]["full_name"]=="Remote synthetic name" and state["rows"][0]["bio"]=="My synthetic bio" and "fullName" not in state["calls"][0]["patch"]
                                    elif scenario in ("dirty-refresh","unseen-conflict","race"):
                                        if scenario=="race":api("mode",{"mode":"race"})
                                        else:api("remote",{"bio":"Remote synthetic bio"})
                                        if scenario=="dirty-refresh":page.evaluate("window.__refreshProfile()");page.wait_for_timeout(150)
                                        keep=page.get_by_role("button",name="Düzenlemelerimi koru" if lang=="tr" else "Keep my edits",exact=True)
                                        if not submit.is_disabled():
                                            submit.click()
                                            for _ in range(100):
                                                if api("state")["calls"] and not bio.is_disabled():break
                                                page.wait_for_timeout(50)
                                            page.wait_for_timeout(100)
                                        state=api("state");first=not state["writes"] and bio.input_value()=="My synthetic bio" and keep.count()==1 and submit.is_disabled()
                                        if first:
                                            api("mode",{"mode":"normal"});keep.click();submit.click()
                                            for _ in range(100):
                                                if api("state")["writes"] and not bio.is_disabled():break
                                                page.wait_for_timeout(50)
                                            state=api("state");success=len(state["writes"])==1 and state["rows"][0]["bio"]=="My synthetic bio"
                                        else:success=False
                                    else:
                                        submit.click()
                                        for _ in range(100):
                                            if api("state")["calls"] and not bio.is_disabled():break
                                            page.wait_for_timeout(50)
                                        state=api("state");success=len(state["writes"])==1 and state["rows"][0]["bio"]=="My synthetic bio"
                                        if scenario=="null-prior":success=success and state["attempts"][0]["filters"].get("bio","missing") is None
                                    state=api("state");row={"scenario":scenario,"locale":lang,"success":bool(success),"calls":len(state["calls"]),"writes":len(state["writes"]),"bio":state["rows"][0]["bio"],"name":state["rows"][0]["full_name"]};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Profile field review mismatch")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
