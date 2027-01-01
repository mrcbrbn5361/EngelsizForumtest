"""Actual member management and confirmation dialogs; purely synthetic badge state and loopback Chromium."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-badge-receipt-") as work:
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
const member={id:'synthetic-member',username:'synthetic_member',full_name:'Synthetic member',avatar_url:null,role:'user',account_status:'active',is_verified:false,level:1,xp:0,reputation_points:10};
const badge={id:'synthetic-badge',name:'Synthetic badge',slug:'synthetic-badge',description:'Fixture only',icon:'award'};
let awarded=p.has('awarded'),reads=0,writes=0,fail=false;
const calls:any[]=[];
export const listMemberDashboardAction=async(actor:string)=>{if(actor!=='synthetic-staff')throw Error('unexpected actor');reads++;if(p.has('reverse')&&reads>1)awarded=false;return {ok:true,members:[member],badges:[badge],awards:awarded?[{user_id:member.id,badge_id:badge.id}]:[],count:1}};
export const updateMemberAction=async()=>{throw Error('unexpected member mutation')};
export const createBadgeAction=async()=>{throw Error('unexpected badge definition')};
export const setBadgeAwardAction=async(memberId:string,badgeId:string,wanted:boolean,actor:string)=>{
 if(memberId!==member.id||badgeId!==badge.id||actor!=='synthetic-staff')throw Error('incorrect synthetic scope');
 calls.push({memberId,badgeId,wanted,actor});
 if(fail||p.has('unavailable'))return {ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'};
 const changed=awarded!==wanted;if(changed){awarded=wanted;writes++;}
 // The explicit prospective receipt contract, with a missing-field scenario.
 // The old real view ignored the changed distinction and announced mutation.
 return p.has('missing')?{ok:true}:{ok:true,changed};
};
w.fixture={state:()=>({awarded,reads,writes,calls}),set:(value:boolean)=>{awarded=value;},fail:()=>{fail=true}};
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
                            for scenario in ["duplicate-award","duplicate-revoke","valid-award","valid-revoke","missing-receipt","stale-notice","unavailable","preview","cancel","refresh-reversal","reopen-clears"]:
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    flags={"duplicate-revoke":"&awarded","valid-revoke":"&awarded","missing-receipt":"&missing","unavailable":"&unavailable","preview":"&preview","refresh-reversal":"&reverse"}
                                    page.goto(origin+"/?lang="+lang+flags.get(scenario,""),wait_until="domcontentloaded")
                                    js=page.evaluate;wait=page.wait_for_function;state=lambda:js("fixture.state()")
                                    page.get_by_role("button",name="Üyeyi yönet" if lang=="tr" else "Manage member").click()
                                    modal=page.locator('dialog.ef-admin-modal[open]');modal.wait_for()
                                    badge_button=lambda:modal.get_by_role("button",name=__import__('re').compile("Synthetic badge"))
                                    def confirm_action(award,accept=True):
                                        badge_button().click();dialog=page.locator('dialog.ef-confirm-modal[open]');dialog.wait_for()
                                        btn=("Rozet ver" if award else "Rozeti kaldır") if lang=="tr" else ("Award badge" if award else "Revoke badge")
                                        if not accept:btn="İptal" if lang=="tr" else "Cancel"
                                        dialog.get_by_role("button",name=btn,exact=True).click()
                                    if scenario=="preview":success=badge_button().is_disabled() and not state()["calls"]
                                    elif scenario=="cancel":
                                        confirm_action(True,False);page.wait_for_timeout(100);success=not state()["calls"] and not state()["writes"]
                                    else:
                                        award=scenario not in ("duplicate-revoke","valid-revoke")
                                        if scenario=="duplicate-award":js("fixture.set(true)")
                                        if scenario=="duplicate-revoke":js("fixture.set(false)")
                                        confirm_action(award);wait("fixture.state().calls.length===1");wait("fixture.state().reads>=2");page.wait_for_timeout(100)
                                        status=modal.get_by_role("status").all_inner_texts();whole=page.locator("body").inner_text();current=state()
                                        if scenario in ("duplicate-award","duplicate-revoke"):
                                            expected="değişiklik yapılmadı" if lang=="tr" else "no change was made"
                                            success=current["writes"]==0 and current["awarded"]==award and badge_button().get_attribute("aria-pressed")==str(award).lower() and any(expected in x.lower() for x in status) and not ("Badge updated." in whole or "Rozet durumu güncellendi." in whole)
                                        elif scenario in ("valid-award","valid-revoke"):
                                            expected=("Rozet verildi." if award else "Rozet kaldırıldı.") if lang=="tr" else ("Badge awarded." if award else "Badge removed.")
                                            success=current["writes"]==1 and current["awarded"]==award and expected in status
                                        elif scenario in ("missing-receipt","unavailable","refresh-reversal"):
                                            success=modal.get_by_role("alert").count()==1 and not status and not ("Badge updated." in whole or "Rozet durumu güncellendi." in whole)
                                        elif scenario=="reopen-clears":
                                            dialog=modal
                                            dialog.get_by_role("button",name="Kapat" if lang=="tr" else "Close",exact=True).click()
                                            page.get_by_role("button",name="Üyeyi yönet" if lang=="tr" else "Manage member").click()
                                            modal.wait_for()
                                            success=state()["writes"]==1 and not modal.get_by_role("status").count()
                                        else:
                                            # First legitimate award followed by another action which cannot be verified.
                                            js("fixture.fail()");confirm_action(False);wait("fixture.state().calls.length===2");wait("fixture.state().reads>=3");page.wait_for_timeout(100);whole=page.locator("body").inner_text()
                                            success=state()["writes"]==1 and modal.get_by_role("alert").count()==1 and not modal.get_by_role("status").count() and not any(x in whole for x in ("Badge updated.","Rozet durumu güncellendi.","Badge awarded.","Rozet verildi."))
                                    row={"scenario":scenario,"locale":lang,"success":bool(success),"state":state()};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Badge receipt feedback mismatch")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
