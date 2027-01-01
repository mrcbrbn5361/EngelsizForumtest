"""Real Chromium regression for actual SearchPage's disappearing clear controls.
Imports site CSS, React and TR/EN messages; router, sidebar and read results are
synthetic. The browser only accesses a loopback test server; no real account or DB.
"""
import json, os, shutil, socket, subprocess, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):
    (root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-search-focus-") as work:
        path=Path(work)
        (path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[
            {"find":"next/navigation","replacement":str(path/"router.tsx")},
            {"find":"next/link","replacement":str(path/"link.tsx")},
            {"find":"@/components/forum/classic-sidebar","replacement":str(path/"sidebar.tsx")},
            {"find":"@/components/forum/classic-thread-row","replacement":str(path/"thread.tsx")},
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
        write(path,"sidebar.tsx","""export default function Sidebar(){return <aside aria-label="Synthetic sidebar"/>;}
""")
        write(path,"thread.tsx","""export default function Thread(){return <p>Synthetic thread</p>;}
""")
        write(path,"main.tsx",f"""import React from 'react';
import {{createRoot}} from 'react-dom/client';
import {{NextIntlClientProvider}} from 'next-intl';
import {{FixtureRouter}} from './router';
import SearchPage from {json.dumps(str(ROOT/"app/search/page.tsx"))};
import en from {json.dumps(str(ROOT/"messages/en/discussions.json"))};
import tr from {json.dumps(str(ROOT/"messages/tr/discussions.json"))};
import {json.dumps(str(ROOT/"app/globals.css"))};
const locale=new URLSearchParams(location.search).get('locale')==='en'?'en':'tr';document.documentElement.lang=locale;
createRoot(document.getElementById('root')!).render(<FixtureRouter><NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='en'?en:tr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><SearchPage/></main></NextIntlClientProvider></FixtureRouter>);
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
                        for locale in ("tr","en"):
                            for width,height in ((320,640),(390,850),(1366,768)):
                                for control in ("form","empty-results"):
                                    context=browser.new_context(viewport={"width":width,"height":height})
                                    def route_handler(route):
                                        from urllib.parse import urlparse,parse_qs
                                        url=urlparse(route.request.url)
                                        if not route.request.url.startswith(origin+"/"):return route.abort()
                                        if url.path=="/api/search":
                                            mode=parse_qs(url.query).get("mode",[""])[0]
                                            data={"categories":[]} if mode=="categories" else {"results":[],"truncated":False}
                                            return route.fulfill(status=200,content_type="application/json",body=json.dumps(data))
                                        return route.continue_()
                                    context.route("**/*",route_handler)
                                    page=context.new_page();errors=[]
                                    page.on("pageerror",lambda err:errors.append(str(err)))
                                    try:
                                        query="&q=synthetic" if control=="empty-results" else ""
                                        page.goto(origin+"/?locale="+locale+query,wait_until="domcontentloaded")
                                        field=page.locator("#forum-search-query");field.wait_for()
                                        if control=="form":
                                            field.fill("draft search")
                                            button=page.locator("form[role=search] button").filter(has=page.locator("svg.lucide-x"))
                                        else:
                                            button=page.locator(".ef-panel .ef-state button").filter(has_text="Clear" if locale=="en" else "Temizle")
                                        button.wait_for(state="visible")
                                        button.focus();page.keyboard.press("Enter");button.wait_for(state="hidden")
                                        page.wait_for_timeout(50)
                                        active=page.evaluate("({tag:document.activeElement.tagName,id:document.activeElement.id||''})")
                                        focused=field.evaluate("e=>e===document.activeElement")
                                        cleared=field.input_value()==""
                                        results.append({"locale":locale,"viewport":[width,height],"control":control,"focus":active,"queryCleared":cleared,"queryFocused":focused})
                                        if not focused or not cleared:
                                            failures.append(results[-1]);continue
                                        page.keyboard.type("next query");assert field.input_value()=="next query"
                                        page.keyboard.press("Enter");page.wait_for_url("**/search?q=next+query")
                                        assert page.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+2")
                                        assert not errors,errors
                                        results[-1]['typedAndSubmitted']=True
                                        print(json.dumps(results[-1],ensure_ascii=False),flush=True)
                                    finally:context.close()
                        print(json.dumps({"results":results,"failures":failures},ensure_ascii=False))
                        if failures:raise AssertionError("Clear action lost keyboard focus")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
