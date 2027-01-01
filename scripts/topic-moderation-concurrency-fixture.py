"""Actual ContentModerationView with synthetic conditional-update action contract, loopback Chromium only."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-topic-flags-") as work:
        path=Path(work);(path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find":"next/link","replacement":str(path/"link.tsx")},{"find":"next/navigation","replacement":str(path/"nav.ts")},{"find":"@/components/providers/auth-provider","replacement":str(path/"auth.ts")},{"find":"@/app/admin/actions","replacement":str(path/"actions.ts")},{"find":"@/app/actions","replacement":str(path/"delete.ts")},{"find":"@/components/layout/confirm-action","replacement":str(path/"confirm.ts")},{"find":"@","replacement":str(ROOT)}]
        write(path,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps({"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),str(path)]}}})+");")
        write(path,"index.html",'<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
        write(path,"nav.ts","const router={refresh:()=>{}};export const useRouter=()=>router;")
        write(path,"auth.ts","export const useAuth=()=>({user:{id:'synthetic-staff'},loading:false,readOnly:new URLSearchParams(location.search).has('preview')});")
        write(path,"confirm.ts","export const useConfirmAction=()=>({confirmAction:async()=>false,confirmationDialog:null});")
        write(path,"delete.ts","export const deleteTopicAction=async()=>{throw Error('unexpected synthetic destructive action')};")
        write(path,"actions.ts","""const w=window as any,p=new URLSearchParams(location.search);
let row:any={id:'synthetic-topic',title:'Synthetic topic',is_locked:p.has('null')?null:false,is_pinned:false,views_count:0,comments_count:0,created_at:'2027-01-01T00:00:00Z'};
if(p.has('unknown'))delete row.is_locked;
let reads=0,writes=0;const calls:any[]=[],pending:Array<()=>void>=[];
export const listTopicModerationAction=async(id:string)=>{if(id!=='synthetic-staff')throw Error('actor mismatch');reads++;return {ok:true,topics:[{...row}]}};
export const updateTopicModerationAction=async(id:string,patch:any,staff:string,observed?:any)=>{
 if(id!==row.id||staff!=='synthetic-staff')throw Error('actor/target mismatch');calls.push({id,patch,staff,observed});
 if(p.has('deferred'))await new Promise<void>(resolve=>pending.push(resolve));
 // Models the old unconditional action when no observed values are provided, and the
 // new exact compare-and-set state contract when the real component supplies them.
 if(observed!==undefined&&Object.entries(observed).some(([k,v])=>row[k]!==v))return {ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'};
 writes++;row={...row,...patch};
 if(p.has('wrong-response'))return {ok:true,topic:{id:row.id,is_locked:false,is_pinned:row.is_pinned}};
 return observed===undefined?{ok:true}:{ok:true,topic:{id:row.id,is_locked:row.is_locked,is_pinned:row.is_pinned}};
};
w.fixture={set:(patch:any)=>{row={...row,...patch}},state:()=>({row,reads,writes,calls,pending:pending.length}),release:()=>pending.shift()?.()};""")
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{ContentModerationView}} from {json.dumps(str(ROOT/"components/admin/content-moderation.tsx"))};
const locale=new URLSearchParams(location.search).get('lang')||'en';createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{}}}}><ContentModerationView expectedStaffId="synthetic-staff" readOnly={{false}}/></NextIntlClientProvider>);""")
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
                        for lang in ["en","tr"]:
                            for scenario in ["stale-lock","sibling","legacy-null","valid-pin","unknown","preview","deferred-conflict","duplicate","stale-retry","wrong-response"]:
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    flags={"legacy-null":"&null","unknown":"&unknown","preview":"&preview","deferred-conflict":"&deferred","duplicate":"&deferred","wrong-response":"&wrong-response"}
                                    page.goto(origin+"/?lang="+lang+flags.get(scenario,""),wait_until="domcontentloaded")
                                    js=page.evaluate;wait=page.wait_for_function
                                    pin=page.get_by_role("button",name=("Sabitleme durumunu değiştir" if lang=="tr" else "Change pinned status")+" Synthetic topic")
                                    lock=page.get_by_role("button",name=("Kilit durumunu değiştir" if lang=="tr" else "Change locked status")+" Synthetic topic")
                                    pin.wait_for();lock.wait_for();state=lambda:js("fixture.state()")
                                    if scenario in ("unknown","preview"):
                                        success=lock.is_disabled() and (scenario=="preview" or pin.is_disabled()) and not state()["calls"]
                                    else:
                                        if scenario in ("stale-lock","stale-retry"):js("fixture.set({is_locked:true})")
                                        if scenario=="sibling":js("fixture.set({is_pinned:true})")
                                        button=pin if scenario in ("valid-pin","duplicate") else lock
                                        button.click()
                                        wait("fixture.state().calls.length>=1")
                                        if scenario in ("deferred-conflict","duplicate"):
                                            wait("fixture.state().pending===1")
                                            if scenario=="deferred-conflict":js("fixture.set({is_locked:true})")
                                            else:
                                                # A second click attempt while the first request is pending.
                                                button.evaluate("(b)=>b.click()")
                                            js("fixture.release()")
                                        page.wait_for_timeout(150)
                                        current=state()
                                        if scenario in ("stale-lock","deferred-conflict","stale-retry"):
                                            success=current["writes"]==0 and current["reads"]==2 and lock.get_attribute("aria-pressed")=="true" and page.get_by_role("alert").count()==1
                                            if scenario=="stale-retry":
                                                lock.click();wait("fixture.state().writes===1");page.wait_for_timeout(100)
                                                success=success and lock.get_attribute("aria-pressed")=="false" and state()["calls"][-1].get("observed")=={"is_locked":True}
                                        elif scenario=="wrong-response":
                                            success=current["writes"]==1 and current["reads"]==2 and lock.get_attribute("aria-pressed")=="true" and page.get_by_role("alert").count()==1
                                        elif scenario=="sibling":
                                            success=current["writes"]==1 and lock.get_attribute("aria-pressed")=="true" and pin.get_attribute("aria-pressed")=="true" and current["calls"][0].get("observed")=={"is_locked":False}
                                        elif scenario=="legacy-null":
                                            success=current["writes"]==1 and lock.get_attribute("aria-pressed")=="true" and current["calls"][0].get("observed")=={"is_locked":None}
                                        else:
                                            success=current["writes"]==1 and len(current["calls"])==1 and pin.get_attribute("aria-pressed")=="true" and current["calls"][0].get("observed")=={"is_pinned":False}
                                    row={"scenario":scenario,"locale":lang,"success":bool(success),"pin":pin.get_attribute("aria-pressed"),"lock":lock.get_attribute("aria-pressed"),"state":state()};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Topic moderation state mismatch")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
