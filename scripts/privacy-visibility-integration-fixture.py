"""Actual PreferencesPage -> loopback HTTP -> actual visibility actions; synthetic account only."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-privacy-visibility-") as work:
        path=Path(work);(path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True);shutil.copyfile(ROOT/"postcss.config.mjs",path/"postcss.config.mjs")
        with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find":name,"replacement":str(path/file)} for name,file in [("next/link","link.tsx"),("next/navigation","nav.ts"),("next/dynamic","dynamic.ts"),("next/headers","headers.ts"),("next/cache","cache.ts"),("@supabase/ssr","ssr.ts"),("@/lib/supabase-server","service.ts"),("@/lib/supabase","browser-db.ts"),("@/components/providers/auth-provider","auth.ts"),("@/components/forum/classic-sidebar","sidebar.tsx"),("@/components/providers/accessibility-provider","access.ts"),("@/components/personal-feed/preferences","personal.tsx"),("@/components/ui/bionic-markdown","markdown.tsx"),("@/app/actions","proxy.ts")]]
        aliases.append({"find":"@","replacement":str(ROOT)})
        config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),str(path)]}}}
        plugin=f"""function bridge(){{return {{name:'synthetic-privacy-bridge',configureServer(server:any){{server.middlewares.use(async(req:any,res:any,next:any)=>{{
const url=new URL(req.url,'http://127.0.0.1');if(!url.pathname.startsWith('/__fixture/')&&url.pathname!=='/api/generate-alt-text')return next();
res.setHeader('content-type','application/json');const json=(x:any)=>res.end(JSON.stringify(x));
try{{if(url.pathname==='/api/generate-alt-text')return json({{enabled:false}});
const svc=await server.ssrLoadModule({json.dumps(str(path/"service.ts"))});const fx=svc.fixture;const action=await server.ssrLoadModule({json.dumps(str(ROOT/"app/actions.ts"))});
let body:any={{}};if(req.method==='POST'){{let raw='';for await(const chunk of req){{raw+=chunk;if(raw.length>4096)throw Error('synthetic request too large');}}body=JSON.parse(raw||'{{}}');}}
if(url.pathname==='/__fixture/reset'){{fx.reset();return json({{ok:true}});}}
if(url.pathname==='/__fixture/state')return json(fx.state);
if(url.pathname==='/__fixture/mode'){{fx.state.mode=body.mode;return json({{ok:true}});}}
if(url.pathname==='/__fixture/actor'){{fx.state.actor=body.actor;return json({{ok:true}});}}
if(url.pathname==='/__fixture/preferences')return json(await action.getPreferencesAction(body.actor));
if(url.pathname==='/__fixture/remote'){{Object.assign(fx.state.row,body);return json({{ok:true}});}}
if(url.pathname==='/__fixture/publish'){{fx.state.calls.push(body);return json(body.visibilityIntent?await action.updateProfileVisibilityAction(body.visibilityIntent,body.actor):body.intent?await action.updateNotificationPreferenceAction(body.intent,body.actor):await action.updatePreferencesAction(body.patch,body.actor));}}
res.statusCode=404;return json({{success:false}});
}}catch(e){{res.statusCode=500;return json({{fixtureError:String(e)}});}}
}})}}}}}}"""
        write(path,"vite.config.mts","import {defineConfig} from 'vite';"+plugin+"\nexport default defineConfig({ ..."+json.dumps(config)+",plugins:[bridge()]});")
        write(path,"index.html",'<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"service.ts",f"""import {{createPrivacyFixture,OTHER}} from {json.dumps(str(ROOT/"scripts/fixtures/privacy-visibility-db.ts"))};export {{OTHER}};export const fixture=createPrivacyFixture();export const supabaseServer=fixture.db;export const getSupabaseServer=()=>{{throw Error('Unexpected privileged client')}};""")
        write(path,"ssr.ts","import {fixture} from './service';export const createServerClient=()=>fixture.db;")
        write(path,"headers.ts","export const cookies=async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}});")
        write(path,"cache.ts","export const revalidatePath=()=>{};")
        write(path,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
        write(path,"nav.ts","const router={push:(path:string)=>{(window as any).__topicPath=path},refresh:()=>{}};export const useRouter=()=>router;export const useSearchParams=()=>new URLSearchParams(location.search);")
        write(path,"dynamic.ts","export default function dynamic(){return ()=>null;}")
        write(path,"auth.ts","""const actor='00000000-0000-4000-8000-000000000121';export const useAuth=()=>({user:{id:actor},profile:{id:actor,username:'synthetic_user',role:'user',account_status:'active'},loading:false,readOnly:new URLSearchParams(location.search).has('preview')});""")
        write(path,"browser-db.ts","""export const isSupabaseConfigured=true;export const supabase={from:()=>({select:()=>({order:async()=>({data:[{id:'00000000-0000-4000-8000-000000000073',name:'Synthetic category',slug:'synthetic-category',parent_id:null,is_private:false}],error:null})})})};""")
        write(path,"sidebar.tsx","export default function Sidebar(){return null;}")
        write(path,"access.ts","export const useAccessibility=()=>({showReadingPresence:false,readingPresenceAllowed:false,updateSettings:()=>{},syncStatus:'idle',retrySync:()=>{}});")
        write(path,"personal.tsx","export default function PersonalFeedPreferences(){return null;}")
        write(path,"markdown.tsx","import React from 'react';export function BionicMarkdown({content}:any){return <p>{content}</p>}")
        write(path,"proxy.ts","""const post=async(path:string,body:any)=>{const res=await fetch('/__fixture/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return res.json()};export const getPreferencesAction=(actor:string)=>post('preferences',{actor});export const updatePreferencesAction=(patch:any,actor:string)=>post('publish',{patch,actor});export const updateNotificationPreferenceAction=(intent:any,actor:string)=>post('publish',{intent,actor});export const updateProfileVisibilityAction=(visibilityIntent:any,actor:string)=>post('publish',{visibilityIntent,actor});""")
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{Toaster}} from 'sonner';import Page from {json.dumps(str(ROOT/"app/tercihler/page.tsx"))};import en from {json.dumps(str(ROOT/"messages/en/discussions.json"))};import tr from {json.dumps(str(ROOT/"messages/tr/discussions.json"))};import {json.dumps(str(ROOT/"app/globals.css"))};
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
                            for scenario in ["normal","unknown-object","unknown-null-field","malformed-root","legacy-null","unknown-keys","already-desired","race","stale-unknown","preview"]:
                                api("reset",{"mode":"normal"})
                                legacy={"note":"Synthetic, (legacy) \"quoted\"","keep":True}
                                if scenario in ("unknown-object","stale-unknown"):api("remote",{"privacy_prefs":{"profileVisibility":"unknown","legacy":legacy}})
                                if scenario=="unknown-null-field":api("remote",{"privacy_prefs":{"profileVisibility":None,"legacy":legacy}})
                                if scenario=="malformed-root":api("remote",{"privacy_prefs":["synthetic legacy value"]})
                                if scenario=="legacy-null":api("remote",{"privacy_prefs":None})
                                if scenario=="unknown-keys":api("remote",{"privacy_prefs":{"profileVisibility":"members","legacy":legacy}})
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    page.goto(origin+"/?lang="+lang+("&preview" if scenario=="preview" else ""),wait_until="domcontentloaded")
                                    import re
                                    section=page.locator("section[aria-labelledby='pref-privacy']")
                                    everyone=section.get_by_role("button",name=re.compile("^"+("Herkes" if lang=="tr" else "Everyone")))
                                    members=section.get_by_role("button",name=re.compile("^"+("Yalnızca üyeler" if lang=="tr" else "Members only")))
                                    everyone.wait_for(timeout=20000);members.wait_for(timeout=20000)
                                    if scenario=="preview":success=everyone.is_disabled() and members.is_disabled() and not api("state")["writes"]
                                    elif scenario=="malformed-root":
                                        success=everyone.is_disabled() and members.is_disabled() and everyone.get_attribute("aria-pressed")=="false" and members.get_attribute("aria-pressed")=="false" and not api("state")["writes"]
                                    else:
                                        unknown=scenario in ("unknown-object","unknown-null-field","stale-unknown")
                                        before=everyone.get_attribute("aria-pressed")=="false" and members.get_attribute("aria-pressed")=="false" if unknown else True
                                        if scenario=="already-desired":api("remote",{"privacy_prefs":{"profileVisibility":"everyone","legacy":legacy}})
                                        if scenario=="stale-unknown":api("remote",{"privacy_prefs":{"profileVisibility":"members","legacy":legacy}})
                                        if scenario=="race":api("mode",{"mode":"race"})
                                        target=members if scenario=="legacy-null" else everyone
                                        if not target.is_disabled():target.click()
                                        for _ in range(80):
                                            if api("state")["calls"] and (target.count()==0 or not target.is_disabled()):break
                                            if unknown and not before and not api("state")["calls"]:break
                                            page.wait_for_timeout(50)
                                        page.wait_for_timeout(100);state=api("state");raw=state["row"]["privacy_prefs"]
                                        if scenario in ("race","stale-unknown"):
                                            first=not state["writes"] and raw.get("profileVisibility")==("unknown" if scenario=="race" else "members") and page.get_by_role("alert").count()>0 and everyone.count()==0
                                            if first:
                                                api("mode",{"mode":"normal"});page.get_by_role("button",name="Tekrar dene" if lang=="tr" else "Retry",exact=True).click();everyone.wait_for()
                                                reloaded=everyone.get_attribute("aria-pressed")=="false" and members.get_attribute("aria-pressed")==("false" if scenario=="race" else "true")
                                                everyone.click()
                                                for _ in range(100):
                                                    if api("state")["writes"] and not everyone.is_disabled():break
                                                    page.wait_for_timeout(50)
                                                state=api("state");success=before and reloaded and len(state["writes"])==1 and state["row"]["privacy_prefs"]["profileVisibility"]=="everyone" and state["row"]["privacy_prefs"]["legacy"]==({"keep":"Synthetic remote"} if scenario=="race" else legacy)
                                            else:success=False
                                        else:
                                            desired="members" if scenario=="legacy-null" else "everyone"
                                            success=before and target.get_attribute("aria-pressed")=="true" and raw.get("profileVisibility")==desired
                                            if scenario in ("unknown-object","unknown-null-field","unknown-keys","already-desired"):success=success and raw.get("legacy")==legacy
                                            if scenario=="already-desired":success=success and len(state["writes"])==0
                                            if scenario=="legacy-null":success=success and state["attempts"][0]["nullFilter"]==["privacy_prefs"]
                                    state=api("state");success=success and state["row"]["notification_prefs"]["types"]["message"]==False
                                    row={"scenario":scenario,"locale":lang,"success":bool(success),"calls":len(state["calls"]),"writes":len(state["writes"]),"privacy":state["row"]["privacy_prefs"]};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Privacy visibility review mismatch")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
