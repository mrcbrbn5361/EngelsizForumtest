"""Actual CategoryManagementView/native dialog, synthetic category actions and hierarchy, local Chromium only."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-category-privacy-") as work:
        path=Path(work);(path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find":"next/link","replacement":str(path/"link.tsx")},{"find":"next/navigation","replacement":str(path/"nav.ts")},{"find":"@/components/providers/auth-provider","replacement":str(path/"auth.ts")},{"find":"@/app/admin/actions","replacement":str(path/"actions.ts")},{"find":"@/components/layout/confirm-action","replacement":str(path/"confirm.ts")},{"find":"@","replacement":str(ROOT)}]
        write(path,"vite.config.mts","import {defineConfig} from 'vite';export default defineConfig("+json.dumps({"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),str(path)]}}})+");")
        write(path,"index.html",'<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
        write(path,"nav.ts","const router={refresh:()=>{}};export const useRouter=()=>router;")
        write(path,"auth.ts","export const useAuth=()=>({user:{id:'synthetic-staff'},loading:false,readOnly:new URLSearchParams(location.search).has('preview')});")
        write(path,"confirm.ts","export const useConfirmAction=()=>({confirmAction:async()=>true,confirmationDialog:null});")
        write(path,"actions.ts","""import {publicCategoryIds} from '@/lib/public-category-boundary';
const w=window as any,p=new URLSearchParams(location.search),id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const parent=id(3),target=id(2),child=id(4),pub=id(5);
const base=(id:string,name:string,slug:string,parent_id:string|null,is_private:any)=>({id,name,slug,parent_id,is_private,description:'Fixture',icon:'FolderTree',sort_order:1});
let rows=[base(parent,'Synthetic restricted parent','synthetic-parent',null,!p.has('public')),
 base(target,'Synthetic target','synthetic-target',parent,p.has('explicit-private')?true:p.has('null')?null:false),
 base(child,'Synthetic descendant','synthetic-descendant',target,false),base(pub,'Synthetic public root','synthetic-public-root',null,false)];
if(p.has('unknown'))delete rows.find(r=>r.id===target)!.is_private;
const calls:any[]=[],eligible=()=>publicCategoryIds(rows.map(r=>({...r,is_private:r.is_private===null?false:r.is_private})));
let reads=0,writes=0;
export const listCategoriesAdminAction=async(id:string)=>{if(id!=='synthetic-staff')throw Error('actor mismatch');reads++;return {ok:true,categories:rows.map(r=>({...r}))}};
export const saveCategoryAction=async(input:any,actor:string,observed?:any)=>{
 if(actor!=='synthetic-staff')throw Error('actor mismatch');calls.push({input,observed});
 const row=rows.find(r=>r.id===input.id);
 // Models old hierarchy-only edit when no observed value, and verified hierarchy contract when supplied.
 if(row&&observed!==undefined){
  if(row.parent_id!==observed.parent_id||row.is_private!==observed.is_private)return {ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'};
  if(row.is_private!==true&&!eligible().has(row.id))return {ok:false,error:'VISIBILITY_CHANGE_RESTRICTED'};
 }
 writes++;if(row)rows=rows.map(r=>r.id===row.id?{...r,...input}:r);else rows.push({...input,id:id(99),is_private:false});
 return {ok:true};
};
w.fixture={state:()=>({rows,reads,writes,calls,public:[...eligible()]}),target,child,pub,parent,set:(patch:any)=>{rows=rows.map(r=>r.id===target?{...r,...patch}:r)}};
""")
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{CategoryManagementView}} from {json.dumps(str(ROOT/"components/admin/category-management.tsx"))};
const locale=new URLSearchParams(location.search).get('lang')||'en';createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{}}}}><CategoryManagementView expectedStaffId="synthetic-staff" readOnly={{false}}/></NextIntlClientProvider>);""")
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
                            for scenario in ["inherited-private","legacy-private","public-move","explicit-private","stale-review","new-public","preview","new-safe","unknown-review","stale-reopen"]:
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    flags={"legacy-private":"&null","public-move":"&public","explicit-private":"&explicit-private","stale-review":"&public","new-public":"&public","preview":"&preview","unknown-review":"&unknown","stale-reopen":"&public"}
                                    page.goto(origin+"/?lang="+lang+flags.get(scenario,""),wait_until="domcontentloaded")
                                    js=page.evaluate;wait=page.wait_for_function;state=lambda:js("fixture.state()")
                                    target=page.locator("li.ef-admin-record").filter(has_text="/synthetic-target");target.wait_for();target_id=js("fixture.target");child_id=js("fixture.child")
                                    initial_link=target.locator("a[href='/category/synthetic-target']").count()
                                    if scenario in ("new-public","new-safe"):
                                        page.get_by_role("button",name="Yeni kategori" if lang=="tr" else "New category").click()
                                    else:
                                        target.get_by_role("button",name=("İncele" if lang=="tr" else "Review") if scenario=="preview" else ("Düzenle" if lang=="tr" else "Edit")).click()
                                    dialog=page.locator("dialog[open]");dialog.wait_for()
                                    parent=dialog.get_by_role("combobox",name="Üst kategori" if lang=="tr" else "Parent category")
                                    save=dialog.get_by_role("button",name="Kaydet" if lang=="tr" else "Save")
                                    if scenario in ("preview","unknown-review"):
                                        success=save.is_disabled() and not state()["calls"] and (scenario=="preview" or initial_link==0)
                                    else:
                                        private_option_absent=True
                                        if scenario in ("new-public","new-safe"):
                                            dialog.get_by_label("Ad" if lang=="tr" else "Name",exact=True).fill("Synthetic new category")
                                            if scenario=="new-safe":
                                                options=parent.locator("option").evaluate_all("(opts)=>opts.map(o=>o.value)")
                                                private_option_absent=not any(x in options for x in [js("fixture.parent"),target_id,child_id])
                                        if scenario in ("stale-review","stale-reopen"):js("fixture.set({is_private:true})")
                                        parent.select_option(js("fixture.pub") if scenario in ("public-move","new-public","new-safe") else "")
                                        save.click();wait("fixture.state().calls.length>=1");page.wait_for_timeout(150);current=state()
                                        if scenario in ("inherited-private","legacy-private"):
                                            expected="gizliliği" if lang=="tr" else "privacy"
                                            success=initial_link==0 and current["writes"]==0 and target_id not in current["public"] and child_id not in current["public"] and dialog.get_by_role("alert").count()==1 and expected in dialog.get_by_role("alert").inner_text().lower()
                                        elif scenario in ("stale-review","stale-reopen"):
                                            success=current["writes"]==0 and dialog.get_by_role("alert").count()==1 and target_id not in current["public"]
                                            if scenario=="stale-reopen":
                                                dialog.get_by_role("button",name="Kapat" if lang=="tr" else "Close").click()
                                                target.get_by_role("button",name="Düzenle" if lang=="tr" else "Edit").click()
                                                dialog.wait_for();parent.select_option("");save.click();wait("fixture.state().writes===1")
                                                page.wait_for_timeout(100)
                                                success=success and target_id not in state()["public"] and state()["calls"][-1]["observed"]["is_private"] is True
                                        elif scenario=="explicit-private":
                                            success=current["writes"]==1 and target_id not in current["public"] and child_id not in current["public"] and not page.locator("dialog[open]").count()
                                        elif scenario=="public-move":
                                            success=current["writes"]==1 and target_id in current["public"] and current["calls"][0].get("observed")=={"parent_id":js("fixture.parent"),"is_private":False} and not page.locator("dialog[open]").count()
                                        else:
                                            success=private_option_absent and current["writes"]==1 and any(r["slug"]=="synthetic-new-category" and r["id"] in current["public"] for r in current["rows"]) and not page.locator("dialog[open]").count()
                                    row={"scenario":scenario,"locale":lang,"success":bool(success),"initialPublicLink":initial_link,"state":state()};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Category visibility mismatch")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
