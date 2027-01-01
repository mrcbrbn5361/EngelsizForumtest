"""Actual Chromium authentication feedback focus regression using LoginPage.
Real shared auth controls and translations/CSS, synthetic deferred localhost
auth responses with no actual Supabase auth, credentials or network.
"""
import json, os, shutil, socket, subprocess, tempfile, time, urllib.request, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):
    (root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-login-focus-") as work:
        path=Path(work)
        (path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[
            {"find":"next/navigation","replacement":str(path/"router.tsx")},
            {"find":"next/link","replacement":str(path/"link.tsx")},
            {"find":"@/lib/supabase","replacement":str(path/"synthetic-auth.ts")},
            {"find":"@/components/providers/auth-provider","replacement":str(path/"auth-provider.ts")},
            {"find":"@","replacement":str(ROOT)}
        ]
        write(path,"vite.config.mts",f"""import {{defineConfig}} from 'vite';
export default defineConfig({{
 oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},
 server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/"node_modules").resolve()),str(path)])}}}}}
}});
""")
        write(path,"postcss.config.mjs",(ROOT/"postcss.config.mjs").read_text())
        write(path,"index.html",'<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"router.tsx","""import React,{createContext,useContext,useMemo,useState} from 'react';
const Context=createContext<any>(null);
export function FixtureRouter({children}:any){const [params,setParams]=useState(()=>new URLSearchParams(location.search));const router=useMemo(()=>({replace(path:string){history.replaceState(null,'',path);setParams(new URLSearchParams(location.search));}}),[]);return <Context.Provider value={{router,params}}>{children}</Context.Provider>}
export function useRouter(){return useContext(Context).router}
export function useSearchParams(){return useContext(Context).params}
""")
        write(path,"link.tsx","""import React from 'react';
export default function Link({href,children,...rest}:any){return <a href={href} {...rest}>{children}</a>;}
""")
        write(path,"auth-provider.ts","""export function useAuth(){return {user:null,loading:false,readOnly:false};}
""")
        write(path,"synthetic-auth.ts","""function deferred(){(window as any).__authRequests=((window as any).__authRequests||0)+1;return new Promise(resolve=>{(window as any).__finishSyntheticAuth=(result:any)=>{delete (window as any).__finishSyntheticAuth;resolve(result);};});}
export const supabase={auth:{signInWithPassword:deferred,signInWithOAuth:deferred,resend:()=>Promise.resolve({error:null})}};
""")
        write(path,"main.tsx",f"""import React from 'react';
import {{createRoot}} from 'react-dom/client';
import {{NextIntlClientProvider}} from 'next-intl';
import {{FixtureRouter}} from './router';
import LoginPage from {json.dumps(str(ROOT/"app/login/page.tsx"))};
import en from {json.dumps(str(ROOT/"messages/en/auth.json"))};
import tr from {json.dumps(str(ROOT/"messages/tr/auth.json"))};
import {json.dumps(str(ROOT/"app/globals.css"))};
const locale=new URLSearchParams(location.search).get('locale')==='en'?'en':'tr';document.documentElement.lang=locale;
createRoot(document.getElementById('root')!).render(<FixtureRouter><NextIntlClientProvider locale={{locale}} messages={{{{auth:locale==='en'?en:tr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><LoginPage/></main></NextIntlClientProvider></FixtureRouter>);
""")
        env={"PATH":os.environ["PATH"],"HOME":work,"CI":"1","NODE_ENV":"development"}
        with open(path/"vite.log","w") as log:
            server=subprocess.Popen([str(ROOT/"node_modules/.bin/vite"),"--config",str(path/"vite.config.mts")],cwd=path,env=env,stdout=log,stderr=subprocess.STDOUT)
            try:
                for _ in range(60):
                    try:urllib.request.urlopen(origin,timeout=1).close();break
                    except Exception:
                        if server.poll() is not None:raise RuntimeError((path/"vite.log").read_text())
                        time.sleep(.5)
                else:raise RuntimeError("Fixture server not ready")
                with sync_playwright() as playwright:
                    browser=playwright.chromium.launch(headless=True,executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
                    try:
                        results=[];failures=[]
                        cases=[(locale,width,height,kind) for locale in ("tr","en") for width,height in ((320,640),(390,850),(1366,768)) for kind in ("invalid","unconfirmed")]
                        if "--primary-only" not in sys.argv:cases += [("en",390,850,kind) for kind in ("moved","google","callback","invalid-code")]
                        for locale,width,height,kind in cases:
                            context=browser.new_context(viewport={"width":width,"height":height})
                            context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                            page=context.new_page();errors=[]
                            page.on("pageerror",lambda err:errors.append(str(err)))
                            try:
                                page.goto(origin+"/?locale="+locale+("&error=synthetic" if kind=="callback" else ""),wait_until="domcontentloaded")
                                email=page.locator("#login-email");password=page.locator("#login-password");email.wait_for()
                                if kind=="callback":
                                    alert=page.locator("#login-error");alert.wait_for()
                                    success=not alert.evaluate("e=>e===document.activeElement") and page.evaluate("!window.__authRequests")
                                    row={"locale":locale,"viewport":[width,height],"kind":kind,"success":success}
                                    results.append(row);print(json.dumps(row),flush=True)
                                    if not success:failures.append(row)
                                    continue
                                if kind=="google":
                                    button=page.locator(".ef-auth-body > button").last;button.focus();page.keyboard.press("Enter")
                                else:
                                    email.fill("synthetic@example.invalid");password.fill("synthetic-only");password.focus();page.keyboard.press("Enter")
                                page.wait_for_function("typeof window.__finishSyntheticAuth==='function'")
                                pending_focus=page.evaluate("document.activeElement.tagName")
                                if kind=="moved":
                                    outside=page.locator("a[href^='/register']").first;outside.focus()
                                code="email_not_confirmed" if kind=="unconfirmed" else "invalid_credentials"
                                message="Email not confirmed" if kind=="unconfirmed" else "PRIVATE_SYNTHETIC_PROVIDER_IDENTITY" if kind=="invalid-code" else "Invalid login credentials"
                                page.evaluate("arg=>window.__finishSyntheticAuth({error:arg})",{"code":code,"message":message})
                                feedback=page.locator("section[aria-labelledby='verify-email-title']") if kind=="unconfirmed" else page.locator("#login-error")
                                feedback.wait_for(state="visible");page.wait_for_timeout(50)
                                active=page.evaluate("({tag:document.activeElement.tagName,id:document.activeElement.id||'',role:document.activeElement.getAttribute('role')})")
                                feedback_focused=feedback.evaluate("e=>e===document.activeElement")
                                if kind=="moved":success=outside.evaluate("e=>e===document.activeElement") and not feedback_focused
                                else:success=feedback_focused
                                row={"locale":locale,"viewport":[width,height],"kind":kind,"pendingFocus":pending_focus,"finalFocus":active,"feedbackFocused":feedback_focused,"success":success}
                                if success and kind not in ("moved","callback"):
                                    page.keyboard.press("Tab")
                                    if kind=="unconfirmed":assert feedback.get_by_role("button").evaluate("e=>e===document.activeElement")
                                    else:assert email.evaluate("e=>e===document.activeElement")
                                    row["keyboardNext"]=True
                                assert "synthetic-only" not in feedback.inner_text()
                                assert "PRIVATE_SYNTHETIC_PROVIDER_IDENTITY" not in feedback.inner_text()
                                assert page.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+2")
                                assert not errors,errors
                                results.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
                                if not success:failures.append(row)
                            finally:context.close()
                        print(json.dumps({"results":results,"failures":failures},ensure_ascii=False))
                        if failures:raise AssertionError("Authentication failure feedback did not receive keyboard focus")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
