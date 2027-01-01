"""Actual UserManagementView and native confirmation with synthetic member state, loopback browser only."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-member-review-") as work:
        path=Path(work);(path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True);shutil.copyfile(ROOT/"postcss.config.mjs",path/"postcss.config.mjs")
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find":"next/link","replacement":str(path/"link.tsx")},{"find":"next/navigation","replacement":str(path/"nav.ts")},{"find":"@/components/providers/auth-provider","replacement":str(path/"auth.ts")},{"find":"@/app/admin/actions","replacement":str(path/"actions.ts")},{"find":"@","replacement":str(ROOT)}]
        write(path,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps({"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),str(path)]}}})+");")
        write(path,"index.html",'<!doctype html><html data-theme="dark"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
        write(path,"nav.ts","const router={refresh:()=>{}};export const useRouter=()=>router;")
        write(path,"auth.ts","export const useAuth=()=>({user:{id:'synthetic-staff'},loading:false,readOnly:new URLSearchParams(location.search).has('preview')});")
        write(path,"actions.ts","""const w=window as any,p=new URLSearchParams(location.search);
let member:any={id:'synthetic-member',username:'synthetic_member',full_name:'Synthetic member',avatar_url:null,role:'user',account_status:'active',is_verified:p.has('verified'),level:1,xp:0,reputation_points:10};
if(p.has('legacy')){member={...member,username:null,role:null,account_status:null,is_verified:null};}
if(p.has('missing'))delete member.account_status;
let reads=0,writes=0;const calls:any[]=[];
const snapshot=()=>({id:member.id,username:member.username,role:member.role,account_status:member.account_status,is_verified:member.is_verified});
export const listMemberDashboardAction=async(actor:string)=>{if(actor!=='synthetic-staff')throw Error('actor mismatch');reads++;if(p.has('reverse')&&reads>1)member.is_verified=false;return {ok:true,members:[{...member}],badges:[],awards:[],count:1}};
export const updateMemberAction=async(id:string,patch:any,actor:string,observed?:any)=>{
 if(id!==member.id||actor!=='synthetic-staff')throw Error('scope mismatch');calls.push({id,patch,actor,observed});
 // Old unconditional behavior when the actual component passes no observed tuple;
 // prospective compare-and-set response when it supplies exact reviewed fields.
 if(observed!==undefined&&Object.entries(observed).some(([k,v])=>member[k]!==v))return {ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'};
 const changed=member.is_verified!==patch.is_verified;writes++;member={...member,is_verified:patch.is_verified};
 if(p.has('wrong-response'))return {ok:true,changed:true,member:{...snapshot(),role:'unexpected'}};
 return observed===undefined?{ok:true}:{ok:true,changed,member:snapshot()};
};
export const createBadgeAction=async()=>{throw Error('unexpected badge mutation')};
export const setBadgeAwardAction=async()=>{throw Error('unexpected badge mutation')};
w.fixture={state:()=>({member,reads,writes,calls}),set:(patch:any)=>{member={...member,...patch}}};
""")
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{UserManagementView}} from {json.dumps(str(ROOT/"components/admin/user-management.tsx"))};import {json.dumps(str(ROOT/"app/globals.css"))};import {json.dumps(str(ROOT/"app/admin/staff-workspace.css"))};
const locale=new URLSearchParams(location.search).get('lang')||'en';createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{}}}}><UserManagementView expectedStaffId="synthetic-staff" readOnly={{false}}/></NextIntlClientProvider>);""")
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
                            for scenario in ["stale-role","stale-status","stale-name","stale-verification","valid-verify","valid-unverify","legacy-null","missing-review","wrong-response","refresh-reversal","preview","cancel","stale-retry"]:
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    flags={"valid-unverify":"&verified","legacy-null":"&legacy","missing-review":"&missing","wrong-response":"&wrong-response","refresh-reversal":"&reverse","preview":"&preview"}
                                    page.goto(origin+"/?lang="+lang+flags.get(scenario,""),wait_until="domcontentloaded")
                                    js=page.evaluate;wait=page.wait_for_function;state=lambda:js("fixture.state()")
                                    page.get_by_role("button",name="Üyeyi yönet" if lang=="tr" else "Manage member").click()
                                    modal=page.locator('dialog.ef-admin-modal[open]');modal.wait_for()
                                    verify_button=lambda:modal.get_by_role("button",name=__import__('re').compile("^(Doğrula|Doğrulamayı kaldır|Verify member|Remove verification)$"))
                                    def confirm_action(patch=None,accept=True):
                                        verify_button().click()
                                        dialog=page.locator('dialog.ef-confirm-modal[open]');dialog.wait_for()
                                        if patch is not None:js("patch=>fixture.set(patch)",patch)
                                        buttons=dialog.locator(".ef-confirm-actions button")
                                        buttons.nth(0 if not accept else 1).click()
                                    if scenario in ("preview","missing-review"):
                                        success=verify_button().is_disabled() and not state()["calls"]
                                    elif scenario=="cancel":
                                        confirm_action(accept=False);page.wait_for_timeout(100);success=not state()["calls"]
                                    else:
                                        stale={"stale-role":{"role":"moderator"},"stale-status":{"account_status":"suspended"},"stale-name":{"username":"synthetic_renamed"},"stale-verification":{"is_verified":True},"stale-retry":{"role":"moderator","account_status":"suspended"}}
                                        confirm_action(stale.get(scenario));wait("fixture.state().calls.length===1");wait("fixture.state().reads>=2");page.wait_for_timeout(120);current=state()
                                        if scenario in stale:
                                            success=current["writes"]==0 and modal.get_by_role("alert").count()==1 and not modal.get_by_role("status").count()
                                            if scenario=="stale-retry" and success:
                                                confirm_action();wait("fixture.state().writes===1");wait("fixture.state().reads>=3");page.wait_for_timeout(80)
                                                success=success and state()["calls"][-1]["observed"]["role"]=="moderator" and state()["calls"][-1]["observed"]["account_status"]=="suspended" and verify_button().get_attribute("aria-pressed")=="true"
                                        elif scenario in ("wrong-response","refresh-reversal"):
                                            success=current["writes"]==1 and modal.get_by_role("alert").count()==1 and not modal.get_by_role("status").count()
                                        else:
                                            expected=("Üye doğrulandı." if scenario!="valid-unverify" else "Üye doğrulaması kaldırıldı.") if lang=="tr" else ("Member verified." if scenario!="valid-unverify" else "Member verification removed.")
                                            prior={"username":None,"role":None,"account_status":None,"is_verified":None} if scenario=="legacy-null" else {"username":"synthetic_member","role":"user","account_status":"active","is_verified":scenario=="valid-unverify"}
                                            success=current["writes"]==1 and current["calls"][0].get("observed")==prior and expected in modal.get_by_role("status").all_inner_texts() and verify_button().get_attribute("aria-pressed")==str(scenario!="valid-unverify").lower()
                                    row={"scenario":scenario,"locale":lang,"success":bool(success),"state":state()};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Member verification review mismatch")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
