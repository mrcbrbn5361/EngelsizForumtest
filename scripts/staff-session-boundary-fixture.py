"""Actual StaffSessionBoundary and ReportQueue in Chromium; synthetic auth and report actions only."""
import json, os, shutil, socket, subprocess, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-staff-session-") as work:
        path=Path(work);(path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find":"next/link","replacement":str(path/"link.tsx")},{"find":"next/navigation","replacement":str(path/"nav.ts")},{"find":"@/components/providers/auth-provider","replacement":str(path/"auth.tsx")},{"find":"@/app/admin/actions","replacement":str(path/"actions.ts")},{"find":"@/components/layout/confirm-action","replacement":str(path/"confirm.ts")},{"find":"@","replacement":str(ROOT)}]
        write(path,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps({"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),str(path)]}}})+");")
        write(path,"index.html",'<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"link.tsx","""import React from 'react';export default function Link({href,children,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}""")
        write(path,"nav.ts","""const router={refresh:()=>{(window as any).refreshes=((window as any).refreshes||0)+1}};export const useRouter=()=>router;export const usePathname=()=>'/admin/content';""")
        write(path,"auth.tsx","""import React,{createContext,useContext,useState} from 'react';
const Auth=createContext<any>(null);
export const role=new URLSearchParams(location.search).get('role')==='moderator'?'moderator':'admin';
const actor='synthetic-staff',row={id:actor,role,account_status:'active'};
const base={user:{id:actor},profile:row,loading:false};
export function AuthFixture({children}:any){const initial=new URLSearchParams(location.search).get('initial');const [state,setState]=useState(initial==='missing'?{...base,profile:null} as any:initial==='suspended'?{...base,profile:{...row,account_status:'suspended'}}:base);
(window as any).authChange=(kind:string)=>{switch(kind){
 case 'suspended':return setState({...base,profile:{...row,account_status:'suspended'}});
 case 'missing-profile':return setState({...base,profile:null} as any);
 case 'wrong-profile':return setState({...base,profile:{...row,id:'synthetic-other'}});
 case 'missing-status':return setState({...base,profile:{id:actor,role}} as any);
 case 'empty-status':return setState({...base,profile:{...row,account_status:''}});
 case 'role-change':return setState({...base,profile:{...row,role:'user'}});
 case 'switch':return setState({...base,user:{id:'synthetic-other'}});
 case 'loading':return setState({...base,loading:true});
 case 'legacy-null':return setState({...base,profile:{...row,account_status:null}} as any);
 case 'signout':return setState({user:null,profile:null,loading:false} as any);
 default:return setState(base);
}};return <Auth.Provider value={state}>{children}</Auth.Provider>}
export const useAuth=()=>useContext(Auth);""")
        write(path,"actions.ts","""const w=window as any;const calls:string[]=[],pending:Array<(v:any)=>void>=[];
const result={ok:true,reports:[{id:'synthetic-report',topic_id:null,reason:'SYNTHETIC STAFF REPORT',status:'pending',created_at:'2027-01-01T00:00:00Z'}]};
export const listReportsAction=(id:string)=>{calls.push(id);return new URLSearchParams(location.search).has('delayed')?new Promise(resolve=>pending.push(resolve)):Promise.resolve(result)};
export const updateReportAction=async()=>{throw Error('unexpected synthetic mutation')};
w.reportFixture={calls:()=>calls,pending:()=>pending.length,release:()=>pending.shift()?.(result)};""")
        write(path,"confirm.ts","export const useConfirmAction=()=>({confirmAction:async()=>false,confirmationDialog:null});")
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{AuthFixture,role}} from './auth';import {{StaffSessionBoundary}} from {json.dumps(str(ROOT/"components/admin/admin-access-notice.tsx"))};import {{ReportQueue}} from {json.dumps(str(ROOT/"components/admin/report-queue.tsx"))};
const locale=new URLSearchParams(location.search).get('lang')||'en';createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{}}}}><AuthFixture><StaffSessionBoundary authorizedUserId="synthetic-staff" authorizedRole={{role}}><ReportQueue expectedStaffId="synthetic-staff"/></StaffSessionBoundary></AuthFixture></NextIntlClientProvider>);""")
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
                        cases=["suspended","missing-profile","wrong-profile","missing-status","empty-status","role-change","switch","loading","signout","legacy-null","active","delayed-suspension","initial-missing","initial-suspended","recheck-reload"]
                        for lang,role in [("en","admin"),("tr","moderator")]:
                            for scenario in cases:
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    page.goto(origin+"/?lang="+lang+"&role="+role+("&delayed" if scenario=="delayed-suspension" else "")+("&initial=missing" if scenario=="initial-missing" else "&initial=suspended" if scenario=="initial-suspended" else ""),wait_until="domcontentloaded")
                                    js=page.evaluate;wait=page.wait_for_function
                                    visible=lambda:page.get_by_text("SYNTHETIC STAFF REPORT",exact=True).count()>0
                                    notice=lambda:page.locator("#staff-access-heading").count()>0
                                    if scenario.startswith("initial-"):
                                        page.locator("#staff-access-heading").wait_for()
                                        success=not visible() and notice() and js("reportFixture.calls().length===0")
                                    elif scenario=="recheck-reload":
                                        page.get_by_text("SYNTHETIC STAFF REPORT",exact=True).wait_for()
                                        js("authChange('missing-profile')");page.locator("#staff-access-heading").wait_for()
                                        with page.expect_navigation(wait_until="domcontentloaded"):
                                            page.get_by_role("button",name="Recheck access" if lang=="en" else "Erişimi yeniden doğrula").click()
                                        page.get_by_text("SYNTHETIC STAFF REPORT",exact=True).wait_for()
                                        success=visible() and not notice() and js("reportFixture.calls().length===1")
                                    else:
                                        if scenario=="delayed-suspension":wait("reportFixture.pending()===1")
                                        else:page.get_by_text("SYNTHETIC STAFF REPORT",exact=True).wait_for()
                                        js("kind=>authChange(kind)",scenario if scenario!="delayed-suspension" else "suspended")
                                        if scenario=="delayed-suspension":js("reportFixture.release()")
                                        # Wait for actual conditional rendering to settle (no server/network).
                                        page.wait_for_timeout(150)
                                        allowed=scenario in ("legacy-null","active")
                                        success=(visible() and not notice()) if allowed else (not visible() and notice() and page.locator("#reports-title").count()==0)
                                    row={"scenario":scenario,"locale":lang,"role":role,"success":bool(success),"reportVisible":visible(),"notice":notice(),"requests":js("reportFixture.calls()")};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Unverified staff content rendered")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
