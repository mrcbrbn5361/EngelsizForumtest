"""Actual AccessibilityProvider and topic reader hook with synthetic client, local Chromium only."""
import json, os, shutil, socket, subprocess, tempfile, time, urllib.request, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-accessibility-sync-") as work:
        path=Path(work);(path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find": "@/components/providers/auth-provider","replacement":str(path/"auth.tsx")},{"find":"./auth-provider","replacement":str(path/"auth.tsx")},{"find":"next/navigation","replacement":str(path/"navigation.ts")},{"find":"@/lib/supabase","replacement":str(path/"synthetic.ts")},{"find":"@","replacement":str(ROOT)}]
        write(path,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps({"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),str(path)]}}})+");")
        write(path,"index.html",'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"navigation.ts","export const usePathname=()=>'/synthetic';")
        write(path,"auth.tsx","""import React,{createContext,useContext,useState} from 'react';
const Auth=createContext<any>(null);
export function AuthFixture({children}:any){const [actor,setActor]=useState<number|null>(1),[readOnly,setPreview]=useState(new URLSearchParams(location.search).has('preview'));(window as any).setActor=setActor;(window as any).setPreview=setPreview;
return <Auth.Provider value={{user:actor===null?null:{id:'synthetic-'+actor},readOnly}}>{children}</Auth.Provider>}
export const useAuth=()=>useContext(Auth);""")
        write(path,"synthetic.ts","""const w=window as any,reads:any[]=[],writes:any[]=[],tracks:any[]=[];
function pending(list:any[],v:any){return new Promise(resolve=>list.push({...v,resolve}));}
export const isSupabaseConfigured=true;
export const supabase={from:(table:string)=>{if(table!=='profiles')throw Error('unexpected synthetic table');return{
 select:(fields:string)=>({eq:(_key:string,id:string)=>({maybeSingle:()=>pending(reads,{id,fields})})}),
 update:(patch:any)=>({eq:(_k:string,id:string)=>({select:(fields:string)=>({maybeSingle:()=>pending(writes,{id,fields,patch})})})})};},
 channel:(_name:string,options:any)=>{const key=options.config.presence.key;const c:any={on(){return c;},subscribe(cb:any){cb('SUBSCRIBED');return c;},track(meta:any){tracks.push({key,meta});},untrack(){},presenceState(){return {}}};return c;},removeChannel:()=>{}};
w.fixture={state:()=>({reads:reads.map(({resolve,...r})=>r),writes:writes.map(({resolve,...r})=>r),tracks}),
 read:(id:string,prefs:any,actualId?:string,error=false)=>{const i=reads.findIndex(r=>r.id===id);if(i<0)throw Error('missing read');const r=reads.splice(i,1)[0];r.resolve({data:{id:actualId??id,accessibility_prefs:prefs},error:error?{message:'synthetic failure'}:null});},
 save:(id:string,result:'exact'|'wrong'|'mismatch'|'missing'|'error'='exact')=>{const i=writes.findIndex(r=>r.id===id);if(i<0)throw Error('missing write');const r=writes.splice(i,1)[0];r.resolve({data:result==='missing'?null:{id:result==='wrong'?'synthetic-other':id,accessibility_prefs:result==='mismatch'?{...r.patch.accessibility_prefs,showReadingPresence:!r.patch.accessibility_prefs.showReadingPresence}:r.patch.accessibility_prefs},error:result==='error'?{message:'synthetic failure'}:null});}};
""")
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{AuthFixture,useAuth}} from './auth';
import {{AccessibilityProvider,useAccessibility}} from {json.dumps(str(ROOT/"components/providers/accessibility-provider.tsx"))};import {{useTopicReaders}} from {json.dumps(str(ROOT/"hooks/use-topic-readers.ts"))};import {{AccessibilitySyncStatus}} from {json.dumps(str(ROOT/"components/accessibility/sync-status.tsx"))};
function Probe(){{const a=useAccessibility(),{{user,readOnly}}=useAuth();const allowed=(a as any).readingPresenceAllowed??a.showReadingPresence;
useTopicReaders(readOnly?undefined:'synthetic-topic',user?{{userId:user.id,username:user.id}}:null,!allowed);
return <main id="probe" data-status={{a.syncStatus}} data-show={{String(a.showReadingPresence)}} data-allowed={{String(allowed)}} data-contrast={{String(a.highContrast)}} data-font={{a.fontSize}}><AccessibilitySyncStatus/><button id="contrast" onClick={{()=>a.updateSettings({{highContrast:true}})}}>Contrast</button><button id="show" onClick={{()=>a.updateSettings({{showReadingPresence:true}})}}>Show</button><button id="hide" onClick={{()=>a.updateSettings({{showReadingPresence:false}})}}>Hide</button><button id="retry" onClick={{a.retrySync}}>Retry</button></main>}}
const locale=new URLSearchParams(location.search).get('lang')||'en';createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{a11y:{{provider:{{visualAlertLabel:'Synthetic'}}}}}}}}><AuthFixture><AccessibilityProvider><Probe/></AccessibilityProvider></AuthFixture></NextIntlClientProvider>);""")
        env={"PATH":os.environ["PATH"],"HOME":work,"CI":"1","NODE_ENV":"development"}
        with open(path/"vite.log","w") as log:
            server=subprocess.Popen([str(ROOT/"node_modules/.bin/vite"),"--config",str(path/"vite.config.mts")],cwd=path,env=env,stdout=log,stderr=subprocess.STDOUT)
            try:
                for _ in range(60):
                    try:urllib.request.urlopen(origin,timeout=1).close();break
                    except Exception:
                        if server.poll() is not None:raise RuntimeError((path/"vite.log").read_text())
                        time.sleep(.5)
                else:raise RuntimeError("fixture not ready")
                with sync_playwright() as p:
                    browser=p.chromium.launch(headless=True,executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
                    try:
                        results=[]
                        cases=["private-before-load","edit-during-load","wrong-read","wrong-write","mismatch-write","switch-read","switch-write","valid-show","valid-hide","null-private","preview-local","failure-private"]
                        extra=["retry-after-mismatch","concurrent-save","aba-read","null-opt-in"]
                        cases=extra if "--extra-only" in sys.argv else cases+extra
                        for lang in ["en","tr"]:
                            for scenario in cases:
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    page.add_init_script("localStorage.setItem('engelsiz_a11y_prefs',JSON.stringify({showReadingPresence:true,fontSize:'lg'}));")
                                    page.goto(origin+"/?lang="+lang+("&preview" if scenario=="preview-local" else ""),wait_until="domcontentloaded")
                                    js=page.evaluate;wait=page.wait_for_function
                                    wait("document.querySelector('#probe')&&window.fixture")
                                    data=lambda:js("({...document.querySelector('#probe').dataset})")
                                    state=lambda:js("fixture.state()")
                                    readwait=lambda aid:wait(f"fixture.state().reads.some(r=>r.id==='{aid}')")
                                    writewait=lambda aid:wait(f"fixture.state().writes.some(r=>r.id==='{aid}')")
                                    status=lambda st:wait(f"document.querySelector('#probe').dataset.status==='{st}'")
                                    click=lambda id:page.locator("#"+id).click()
                                    hidden=lambda:all(x["meta"].get("userId") is None for x in state()["tracks"])
                                    if scenario=="preview-local":
                                        click("contrast");page.wait_for_timeout(500);success=not state()["reads"] and not state()["writes"] and data()["contrast"]=="true" and data()["font"]=="lg"
                                    else:
                                        readwait("synthetic-1")
                                        if scenario=="private-before-load":
                                            before=hidden();js("fixture.read('synthetic-1',{showReadingPresence:false})");status("synced");success=before and hidden() and data()["allowed"]=="false"
                                        elif scenario=="edit-during-load":
                                            click("contrast");js("fixture.read('synthetic-1',{showReadingPresence:false,fontSize:'xl'})");writewait("synthetic-1")
                                            patch=state()["writes"][0]["patch"]["accessibility_prefs"]
                                            js("fixture.save('synthetic-1')");status("synced");success=patch["showReadingPresence"] is False and patch["fontSize"]=="xl" and patch["highContrast"] is True and hidden()
                                        elif scenario=="wrong-read":
                                            js("fixture.read('synthetic-1',{showReadingPresence:true},'synthetic-2')");page.wait_for_timeout(120);success=data()["status"]=="error" and hidden()
                                        elif scenario in ("wrong-write","mismatch-write"):
                                            js("fixture.read('synthetic-1',{showReadingPresence:false})");status("synced");click("show");writewait("synthetic-1");before=hidden();js(f"fixture.save('synthetic-1','{'wrong' if scenario=='wrong-write' else 'mismatch'}')");page.wait_for_timeout(100)
                                            success=before and hidden() and data()["status"]=="error" and data()["allowed"]=="false"
                                        elif scenario=="switch-read":
                                            js("setActor(2)");readwait("synthetic-2");js("fixture.read('synthetic-2',{showReadingPresence:false,fontSize:'xl'})");status("synced");js("fixture.read('synthetic-1',{showReadingPresence:true,fontSize:'sm'})");page.wait_for_timeout(100)
                                            success=data()["font"]=="xl" and hidden() and data()["allowed"]=="false"
                                        elif scenario=="switch-write":
                                            js("fixture.read('synthetic-1',{showReadingPresence:false})");status("synced");click("show");writewait("synthetic-1");js("setActor(2)");readwait("synthetic-2");js("fixture.read('synthetic-2',{showReadingPresence:false,fontSize:'xl'})");status("synced");js("fixture.save('synthetic-1')");page.wait_for_timeout(100);success=hidden() and data()["font"]=="xl" and data()["allowed"]=="false"
                                        elif scenario=="valid-show":
                                            js("fixture.read('synthetic-1',{showReadingPresence:false})");status("synced");click("show");writewait("synthetic-1");before=hidden();js("fixture.save('synthetic-1')");status("synced");wait("fixture.state().tracks.some(x=>x.meta.userId==='synthetic-1')");success=before and data()["allowed"]=="true"
                                        elif scenario=="valid-hide":
                                            js("fixture.read('synthetic-1',{showReadingPresence:true})");status("synced");wait("fixture.state().tracks.some(x=>x.meta.userId==='synthetic-1')");click("hide");writewait("synthetic-1");before=state()["tracks"][-1]["meta"].get("hidden") is True;js("fixture.save('synthetic-1')");status("synced");success=before and data()["allowed"]=="false"
                                        elif scenario=="null-private":
                                            js("fixture.read('synthetic-1',null)");status("device");page.wait_for_timeout(500);success=hidden() and data()["show"]=="false" and data()["font"]=="lg" and not state()["writes"]
                                        elif scenario=="retry-after-mismatch":
                                            js("fixture.read('synthetic-1',{showReadingPresence:false})");status("synced");click("show");writewait("synthetic-1");js("fixture.save('synthetic-1','mismatch')");status("error");before=hidden()
                                            click("retry");readwait("synthetic-1");js("fixture.read('synthetic-1',{showReadingPresence:false,fontSize:'xl'})");writewait("synthetic-1")
                                            patch=state()["writes"][0]["patch"]["accessibility_prefs"];js("fixture.save('synthetic-1')");status("synced");success=before and patch["fontSize"]=="xl" and patch["showReadingPresence"] and data()["allowed"]=="true"
                                        elif scenario=="concurrent-save":
                                            js("fixture.read('synthetic-1',{showReadingPresence:false})");status("synced");click("contrast");writewait("synthetic-1");click("show");before=hidden();js("fixture.save('synthetic-1')");writewait("synthetic-1")
                                            patch=state()["writes"][0]["patch"]["accessibility_prefs"];js("fixture.save('synthetic-1')");status("synced");success=before and patch["highContrast"] and patch["showReadingPresence"] and data()["allowed"]=="true"
                                        elif scenario=="aba-read":
                                            js("setActor(2)");readwait("synthetic-2");js("setActor(1)");wait("fixture.state().reads.filter(r=>r.id==='synthetic-1').length===2")
                                            js("fixture.read('synthetic-1',{showReadingPresence:true,fontSize:'sm'})");page.wait_for_timeout(80);before=hidden() and data()["status"]=="loading"
                                            js("fixture.read('synthetic-1',{showReadingPresence:false,fontSize:'xl'})");status("synced");js("fixture.read('synthetic-2',{showReadingPresence:true,fontSize:'lg'})");page.wait_for_timeout(80);success=before and hidden() and data()["font"]=="xl"
                                        elif scenario=="null-opt-in":
                                            click("show");js("fixture.read('synthetic-1',null)");writewait("synthetic-1");before=hidden();patch=state()["writes"][0]["patch"]["accessibility_prefs"];js("fixture.save('synthetic-1')");status("synced");success=before and patch["showReadingPresence"] and patch["fontSize"]=="lg" and data()["allowed"]=="true"
                                        elif scenario=="failure-private":
                                            js("fixture.read('synthetic-1',null,'synthetic-1',true)");status("error");success=hidden() and data()["allowed"]=="false"
                                    row={"scenario":scenario,"locale":lang,"success":bool(success),"result":data()};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Synthetic preference sync boundary failure")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
