"""Proposed recovery regression for deferred SearchPage URL commits and newer drafts.
Imports site CSS, React and TR/EN messages; router, sidebar and read results are
synthetic. The browser only accesses a loopback test server; no real account or DB.
"""
import json, os, shutil, socket, subprocess, tempfile, time, urllib.request
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):
    (root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-search-draft-recovery-", dir=ROOT/"_qa_tmp") as work:
        path=Path(work)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[
            {"find":"next/navigation","replacement":(path/"router.tsx").as_posix()},
            {"find":"next/link","replacement":(path/"link.tsx").as_posix()},
            {"find":"@/components/forum/classic-sidebar","replacement":(path/"sidebar.tsx").as_posix()},
            {"find":"@/components/forum/classic-thread-row","replacement":(path/"thread.tsx").as_posix()},
            {"find":"@","replacement":ROOT.as_posix()}
        ]
        write(path,"vite.config.mts",f"""import {{defineConfig}} from 'vite';
export default defineConfig({{
 oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},
 server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([ROOT.as_posix(),str((ROOT/"node_modules").resolve()),str(path)])}}}}}
}});
""")
        write(path,"postcss.config.mjs",(ROOT/"postcss.config.mjs").read_text())
        write(path,"index.html",'<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"router.tsx","""import React,{createContext,useContext,useMemo,useState} from 'react';
const Context=createContext<any>(null);
export function FixtureRouter({children}:any){
 const [params,setParams]=useState(()=>new URLSearchParams(location.search));
 const router=useMemo(()=>{
  const pending:string[]=[];
  const commit=(path:string,pop=false)=>{history.replaceState(null,'',path);if(pop)window.dispatchEvent(new PopStateEvent('popstate'));setParams(new URLSearchParams(location.search));};
  (window as any).__searchDraft={pending,commit(index:number){if(!pending[index])throw Error('Missing synthetic navigation');commit(pending[index]);},history(path:string){commit(path,true)}};
  return {replace(path:string){pending.push(path)}};
 },[]);
 return <Context.Provider value={{router,params}}>{children}</Context.Provider>
}
export function useRouter(){return useContext(Context).router}
export function useSearchParams(){return useContext(Context).params}
""")
        write(path,"link.tsx","""import React from 'react';
export default function Link({href,children,...rest}:any){return <a href={href} {...rest}>{children}</a>;}
""")
        write(path,"sidebar.tsx","""export default function Sidebar(){return <aside aria-label="Synthetic sidebar"/>;}
""")
        write(path,"thread.tsx","""export default function Thread({topic}:any){return <p data-synthetic-result>{topic.title}</p>;}
""")
        write(path,"main.tsx",f"""import React from 'react';
import {{createRoot}} from 'react-dom/client';
import {{NextIntlClientProvider}} from 'next-intl';
import {{FixtureRouter}} from './router';
import SearchPage from {json.dumps((ROOT/"app/search/page.tsx").as_posix())};
import en from {json.dumps((ROOT/"messages/en/discussions.json").as_posix())};
import tr from {json.dumps((ROOT/"messages/tr/discussions.json").as_posix())};
import {json.dumps((ROOT/"app/globals.css").as_posix())};
const locale=new URLSearchParams(location.search).get('locale')==='en'?'en':'tr';document.documentElement.lang=locale;
createRoot(document.getElementById('root')!).render(<FixtureRouter><NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='en'?en:tr}}}} timeZone="UTC"><main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}><SearchPage/></main></NextIntlClientProvider></FixtureRouter>);
""")
        env={k:os.environ[k] for k in ("PATH","SystemRoot","WINDIR","COMSPEC","PATHEXT","TEMP","TMP") if k in os.environ}; env.update({"HOME":work,"USERPROFILE":work,"CI":"1","NODE_ENV":"development"})
        with open(path/"vite.log","w") as log:
            server=subprocess.Popen([shutil.which("node"),str(ROOT/"node_modules/vite/bin/vite.js"),"--config",str(path/"vite.config.mts")],cwd=path,env=env,stdout=log,stderr=subprocess.STDOUT)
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
                        results=[]
                        for locale in ("tr","en"):
                            for width,height in ((320,640),(390,850),(1366,768)):
                                for scenario in ("query","category","clear","clear-current","two-intents","history","same","independent"):
                                    context=browser.new_context(viewport={"width":width,"height":height},service_workers="block")
                                    api=[];blocked=[]
                                    def route_handler(route):
                                        from urllib.parse import urlparse,parse_qs
                                        req=route.request;url=urlparse(req.url)
                                        if not req.url.startswith(origin+"/") or req.method not in ("GET","HEAD","OPTIONS"):
                                            blocked.append({"path":url.path,"method":req.method});return route.abort()
                                        if url.path=="/api/search":
                                            args=parse_qs(url.query);mode=args.get("mode",[""])[0]
                                            if mode=="categories":data={"categories":[{"id":"00000000-0000-4000-8000-000000000001","name":"Synthetic A","slug":"synthetic-a"},{"id":"00000000-0000-4000-8000-000000000002","name":"Synthetic B","slug":"synthetic-b"}]}
                                            else:
                                                q=args.get("q",[""])[0];cat=args.get("category",[""])[0];api.append([q,cat])
                                                data={"results":[{"id":"00000000-0000-4000-8000-000000000003","title":f"Receipt {q}|{cat}"}],"truncated":False}
                                            return route.fulfill(status=200,content_type="application/json",body=json.dumps(data))
                                        return route.continue_()
                                    context.route("**/*",route_handler)
                                    page=context.new_page();errors=[]
                                    page.on("pageerror",lambda err:errors.append(str(err)))
                                    checks={}
                                    try:
                                        initial="" if scenario=="clear-current" else "&q=initial&category=synthetic-a"
                                        page.goto(origin+"/search?locale="+locale+initial,wait_until="domcontentloaded")
                                        field=page.locator("#forum-search-query");select=page.locator("#forum-search-category")
                                        field.wait_for();page.wait_for_function("!document.querySelector('#forum-search-category').disabled")
                                        if initial:page.get_by_text("Receipt initial|synthetic-a",exact=True).wait_for()
                                        def submit():page.locator("form[role=search] button[type=submit]").click()
                                        def commit(index):
                                            page.evaluate("i=>window.__searchDraft.commit(i)",index)
                                            page.wait_for_timeout(100)
                                        def queue():return page.evaluate("window.__searchDraft.pending")
                                        def visible(q,cat):
                                            page.get_by_text(f"Receipt {q}|{cat}",exact=True).wait_for(timeout=5000)
                                            return [q,cat] in api
                                        if scenario=="same":
                                            before=len(api);submit();page.wait_for_timeout(200)
                                            checks["same_url_read"]=len(api)==before+1 and len(queue())==0 and field.input_value()=="initial"
                                        elif scenario=="history":
                                            field.fill("pending");submit();field.fill("local draft")
                                            page.evaluate("window.__searchDraft.history('/search?q=back&category=synthetic-b')")
                                            checks["external_history"]=visible("back","synthetic-b") and field.input_value()=="back" and select.input_value()=="synthetic-b"
                                        elif scenario in ("clear","clear-current"):
                                            field.fill("pending");submit();clear=page.locator("form[role=search] button").filter(has=page.locator("svg.lucide-x"))
                                            clear.focus();page.keyboard.press("Enter")
                                            checks["clear_focus"]=field.evaluate("e=>e===document.activeElement")
                                            checks["clear_supersedes"]=len(queue())==2 and queue()[-1]=="/search"
                                            commit(0)
                                            checks["stale_commit_preserves_clear"]=field.input_value()=="" and select.input_value()==""
                                            if len(queue())>1:commit(1)
                                            checks["final_clear"]=field.input_value()=="" and select.input_value()=="" and urlparse(page.url).query==""
                                            checks["no_old_receipt_after_clear"]=page.locator("[data-synthetic-result]").count()==0
                                        elif scenario=="category":
                                            select.select_option("synthetic-b");submit();select.select_option("synthetic-a");commit(0)
                                            checks["newer_category_draft"]=select.input_value()=="synthetic-a"
                                            checks["url_results"]=visible("initial","synthetic-b")
                                        elif scenario=="two-intents":
                                            field.fill("first");submit();field.fill("second");select.select_option("synthetic-b");submit();field.fill("third");commit(0)
                                            checks["superseded_commit_keeps_draft"]=field.input_value()=="third" and select.input_value()=="synthetic-b"
                                            checks["first_url_results"]=visible("first","synthetic-a")
                                            commit(1);checks["latest_commit_keeps_draft"]=field.input_value()=="third" and select.input_value()=="synthetic-b"
                                            checks["second_url_results"]=visible("second","synthetic-b")
                                        elif scenario=="independent":
                                            field.fill("  submitted  ");select.select_option("synthetic-b");submit();select.select_option("synthetic-a");commit(0)
                                            checks["untouched_query_normalized"]=field.input_value()=="submitted"
                                            checks["newer_category_preserved"]=select.input_value()=="synthetic-a"
                                            checks["url_results"]=visible("submitted","synthetic-b")
                                        else:
                                            field.fill("submitted");submit();field.fill("newer draft");commit(0)
                                            checks["newer_query_preserved"]=field.input_value()=="newer draft" and select.input_value()=="synthetic-a"
                                            checks["url_results"]=visible("submitted","synthetic-a")
                                        checks["reflow"]=page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
                                        checks["no_external_or_mutation"]=not blocked
                                        checks["no_page_errors"]=not errors
                                        row={"locale":locale,"width":width,"scenario":scenario,"checks":checks,"api":api,"blocked":blocked,"errors":errors,"pass":all(checks.values())}
                                    except Exception as e:
                                        row={"locale":locale,"width":width,"scenario":scenario,"checks":checks,"api":api,"error":str(e),"errors":errors,"blocked":blocked,"pass":False}
                                    finally:context.close()
                                    results.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
                        print(json.dumps({"count":len(results),"passed":sum(r["pass"] for r in results)}))
                        if not all(r["pass"] for r in results):raise AssertionError("Search draft navigation regression")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
