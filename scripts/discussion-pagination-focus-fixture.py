"""Actual Chromium regression for forum pagination focus.
Real DiscussionsPage and ClassicThreadRow, CSS and TR/EN messages; synthetic
Next router/sidebar and delayed local read-only responses; no live API/auth.
"""
import json, os, shutil, socket, subprocess, tempfile, time, urllib.request, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):
    (root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-pagination-focus-") as work:
        path=Path(work)
        (path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[
            {"find":"next/navigation","replacement":str(path/"router.tsx")},
            {"find":"next/link","replacement":str(path/"link.tsx")},
            {"find":"@/components/forum/classic-sidebar","replacement":str(path/"sidebar.tsx")},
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
        write(path,"main.tsx",f"""import React from 'react';
import {{createRoot}} from 'react-dom/client';
import {{NextIntlClientProvider}} from 'next-intl';
import {{FixtureRouter}} from './router';
import DiscussionsPage from {json.dumps(str(ROOT/"app/discussions/page.tsx"))};
import en from {json.dumps(str(ROOT/"messages/en/discussions.json"))};
import tr from {json.dumps(str(ROOT/"messages/tr/discussions.json"))};
import forumEn from {json.dumps(str(ROOT/"messages/en/forum.json"))};
import forumTr from {json.dumps(str(ROOT/"messages/tr/forum.json"))};
import {json.dumps(str(ROOT/"app/globals.css"))};
const locale=new URLSearchParams(location.search).get('locale')==='en'?'en':'tr';document.documentElement.lang=locale;
createRoot(document.getElementById('root')!).render(<FixtureRouter><NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='en'?en:tr,forum:locale==='en'?forumEn:forumTr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><DiscussionsPage/></main></NextIntlClientProvider></FixtureRouter>);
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
                        def topic(n):
                            return {"id":"10000000-0000-4000-8000-"+str(n).zfill(12),"title":f"Synthetic topic {n}","created_at":"2027-01-01T00:00:00Z","replyCount":0,"viewCount":0}
                        first=[topic(1),topic(2)];second=[topic(3),topic(4)]
                        cases=[(locale,width,height,"final") for locale in ("tr","en") for width,height in ((320,640),(390,850),(1366,768))]
                        if "--primary-only" not in sys.argv:
                            cases += [("en",390,850,scenario) for scenario in ("more-remains","retry","moved","duplicates","filtered")]
                        for locale,width,height,scenario in cases:
                            context=browser.new_context(viewport={"width":width,"height":height})
                            pending=[]
                            def route_handler(route):
                                from urllib.parse import urlparse,parse_qs
                                url=urlparse(route.request.url)
                                if not route.request.url.startswith(origin+"/"):return route.abort()
                                if url.path=="/api/search":
                                    q=parse_qs(url.query)
                                    if q.get("mode",[""])[0]=="categories":return route.fulfill(status=200,content_type="application/json",body='{"categories":[]}')
                                    if q.get("page",["1"])[0]=="1":return route.fulfill(status=200,content_type="application/json",body=json.dumps({"results":[topic(5)] if q.get("filter",[""])[0]=="solved" else first,"hasMore":q.get("filter",[""])[0]!="solved"}))
                                    pending.append(route);return
                                return route.continue_()
                            context.route("**/*",route_handler)
                            page=context.new_page();errors=[]
                            page.on("pageerror",lambda err:errors.append(str(err)))
                            def focus():
                                return page.evaluate("({tag:document.activeElement.tagName,id:document.activeElement.id||'',text:document.activeElement.textContent.trim().slice(0,70)})")
                            def wait_pending():
                                for _ in range(40):
                                    if pending:return
                                    page.wait_for_timeout(50)
                                raise AssertionError("No synthetic pagination request")
                            def finish(rows,more,status=200):
                                route=pending.pop(0);route.fulfill(status=status,content_type="application/json",body=json.dumps({"results":rows,"hasMore":more}))
                            try:
                                page.goto(origin+"/?locale="+locale,wait_until="domcontentloaded")
                                more=page.get_by_role("button",name="Show More" if locale=="en" else "Daha Fazla Göster",exact=True)
                                more.wait_for(state="visible")
                                # Stable control reference during loading; aria label may change.
                                control=page.locator(".ef-panel .ef-state button").last
                                control.focus();page.keyboard.press("Enter");wait_pending()
                                loading=focus();focus_loading=control.evaluate("e=>e===document.activeElement")
                                duplicate_guard=False
                                if "--primary-only" not in sys.argv:
                                    assert control.get_attribute("aria-disabled")=="true"
                                    page.keyboard.press("Enter");page.wait_for_timeout(80)
                                    assert len(pending)==1,"Duplicate pagination request"
                                    duplicate_guard=True
                                if scenario=="filtered":
                                    filter_button=page.get_by_role("button",name="Solved",exact=True)
                                    filter_button.focus();page.keyboard.press("Enter")
                                    page.get_by_role("link",name="Synthetic topic 5",exact=True).wait_for(state="visible")
                                    try:finish(second,False)
                                    except Exception:pass  # old request may already be aborted by the real page
                                    page.wait_for_timeout(100)
                                    final=focus()
                                    success=filter_button.evaluate("e=>e===document.activeElement") and page.get_by_role("link",name="Synthetic topic 3",exact=True).count()==0
                                    row={"locale":locale,"viewport":[width,height],"scenario":scenario,"loadingFocus":loading,"retainedWhileLoading":focus_loading,"finalFocus":final,"duplicateGuard":duplicate_guard,"success":bool(success and focus_loading)}
                                    results.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
                                    if not row["success"]:failures.append(row)
                                    assert not errors,errors
                                    continue
                                if scenario=="moved":
                                    page.locator(".ef-topic-link").first.focus();moved=focus()
                                if scenario=="retry":
                                    finish([],True,500);more.wait_for(state="visible")
                                    assert control.evaluate("e=>e===document.activeElement"),focus()
                                    page.keyboard.press("Enter");wait_pending()
                                rows=first if scenario=="duplicates" else second
                                finish(rows,scenario=="more-remains")
                                page.wait_for_function("document.querySelector('section[aria-busy]')?.getAttribute('aria-busy')==='false'")
                                page.wait_for_timeout(60)
                                final=focus()
                                expected="Synthetic topic 3"
                                if scenario=="moved":success=final==moved
                                elif scenario=="duplicates":success=final["tag"]=="H2"
                                else:success=final["tag"]=="A" and final["text"]==expected
                                row={"locale":locale,"viewport":[width,height],"scenario":scenario,"loadingFocus":loading,"retainedWhileLoading":focus_loading,"finalFocus":final,"duplicateGuard":duplicate_guard,"success":bool(success and focus_loading)}
                                results.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
                                if not row["success"]:failures.append(row)
                                assert page.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+2")
                                assert not errors,errors
                            finally:context.close()
                        print(json.dumps({"results":results,"failures":failures},ensure_ascii=False))
                        if failures:raise AssertionError("Pagination lost keyboard focus")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
