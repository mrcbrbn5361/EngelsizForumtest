"""Real MessagesScreen + actual synthetic list/create server actions; deferred list delivery.
Synthetic auth/database only; no Supabase SDK networking, live accounts, or external calls.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-dm-list-order-") as work:
        path=Path(work);(path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True);shutil.copyfile(ROOT/"postcss.config.mjs",path/"postcss.config.mjs")
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find":"next/link","replacement":str(path/"link.tsx")},{"find":"next/navigation","replacement":str(path/"nav.ts")},{"find":"next/headers","replacement":str(path/"headers.ts")},{"find":"next/cache","replacement":str(path/"cache.ts")},{"find":"@supabase/ssr","replacement":str(path/"ssr.ts")},{"find":"@/lib/supabase-server","replacement":str(path/"service.ts")},{"find":"@/lib/supabase","replacement":str(path/"browser-db.ts")},{"find":"@/components/providers/auth-provider","replacement":str(path/"auth.ts")},{"find":"@/app/actions","replacement":str(path/"proxy.ts")},{"find":"@","replacement":str(ROOT)}]
        config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),str(path)]}}}
        # Absolute module path deliberately bypasses the browser server-action proxy alias.
        plugin=f"""function bridge(){{let opened:any=null;return {{name:'synthetic-direct-chat-bridge',configureServer(server:any){{server.middlewares.use(async(req:any,res:any,next:any)=>{{
const url=new URL(req.url,'http://127.0.0.1');if(!url.pathname.startsWith('/__fixture/'))return next();
res.setHeader('content-type','application/json');const json=(x:any)=>res.end(JSON.stringify(x));
try{{const svc=await server.ssrLoadModule({json.dumps(str(path/"service.ts"))});const fx=svc.fixture;const action=await server.ssrLoadModule({json.dumps(str(ROOT/"app/actions.ts"))});
let body:any={{}};if(req.method==='POST'){{let raw='';for await(const chunk of req){{raw+=chunk;if(raw.length>4096)throw Error('synthetic request too large');}}body=JSON.parse(raw||'{{}}');}}
if(url.pathname==='/__fixture/reset'){{fx.reset(body.mode);opened=null;return json({{ok:true}});}}
if(url.pathname==='/__fixture/state')return json(fx.state);
if(url.pathname==='/__fixture/mode'){{fx.state.mode=body.mode;return json({{ok:true}});}}
if(url.pathname==='/__fixture/start'){{fx.state.startCalls=(fx.state.startCalls||0)+1;const result=await action.createOrGetConversationAction(body.target,body.actor);if(result.success)opened=result;
 if(fx.state.mode==='ui-tamper'&&result.success)return json({{...result,otherUser:{{...result.otherUser,id:svc.SYN_OTHER,username:'synthetic_other',full_name:'synthetic_other'}}}});return json(result);}}
if(url.pathname==='/__fixture/list')return json(await action.getUserConversationsAction(body.actor));
if(url.pathname==='/__fixture/revoke'){{fx.state.members=fx.state.members.filter((m:any)=>m.user_id!==svc.SYN_ACTOR);return json({{ok:true}});}}
if(url.pathname==='/__fixture/history'){{ const result=await action.getConversationMessagesAction(body.id,body.actor);if(fx.state.mode==='history-ui-tamper'&&result.success)return json({{...result,messages:result.messages.map((m:any)=>({{...m,conversation_id:svc.SYN_OTHER}}))}});return json(result);}}
if(url.pathname==='/__fixture/send'){{fx.state.sendCalls++;const result=await action.sendMessageAction(body);if(fx.state.mode==='send-ui-tamper'&&result.success)return json({{...result,message:{{...result.message,sender_id:svc.SYN_OTHER}}}});return json(result);}}
res.statusCode=404;return json({{success:false}});
}}catch(e){{res.statusCode=500;return json({{success:false,fixtureError:String(e)}});}}
}})}}}}}}"""
        write(path,"vite.config.mts","import {defineConfig} from 'vite';"+plugin+"\nexport default defineConfig({..."+json.dumps(config)+",plugins:[bridge()]});")
        write(path,"index.html",'<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"service.ts",f"""import {{createSyntheticDirectDb,SYN_ACTOR,SYN_TARGET,SYN_OTHER}} from {json.dumps(str(ROOT/"scripts/fixtures/direct-chat-db.ts"))};export {{SYN_ACTOR,SYN_TARGET,SYN_OTHER}};export const fixture=createSyntheticDirectDb();export const getSupabaseServer=()=>fixture.db;export const supabaseServer=fixture.db;""")
        write(path,"ssr.ts","import {fixture} from './service';export const createServerClient=()=>({auth:{getUser:async()=>({data:{user:fixture.state.actor?{id:fixture.state.actor}:null},error:null})}});")
        write(path,"headers.ts","export const cookies=async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}});")
        write(path,"cache.ts","export const revalidatePath=()=>{};")
        write(path,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
        write(path,"nav.ts","export const useSearchParams=()=>new URLSearchParams(location.search);")
        write(path,"auth.ts","""const actor='00000000-0000-4000-8000-000000000001';const profile={id:actor,username:'synthetic_actor',full_name:'Synthetic actor',avatar_url:null,role:'user',level:1,xp:0,reputation_points:10,bio:null,is_verified:false,accessibility_prefs:null,updated_at:'2027-01-01'};export const useAuth=()=>({user:{id:actor},profile,loading:false,readOnly:new URLSearchParams(location.search).has('preview')});""")
        write(path,"browser-db.ts","""const target={id:'00000000-0000-4000-8000-000000000002',username:'synthetic_target',full_name:'synthetic_target',avatar_url:null};export const isSupabaseConfigured=true;export const supabase={channel:()=>{const q:any={on:()=>q,subscribe:()=>q};return q;},removeChannel:()=>{},from:()=>{const q:any={select:()=>q,neq:()=>q,ilike:()=>q,limit:async()=>({data:[target],error:null})};return q;}};""")
        write(path,"proxy.ts","""async function post(path:string,body:any){const response=await fetch('/__fixture/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const data=await response.json();if(data.fixtureError)throw Error(data.fixtureError);return data;}
export const createOrGetConversationAction=(target:string,actor:string)=>post('start',{target,actor});
export const getUserConversationsAction=(actor:string)=>post('list',{actor});
export const getConversationMessagesAction=(id:string,actor:string)=>post('history',{id,actor});
export const sendMessageAction=(body:any)=>post('send',body);""")
        write(path,"fixture.css",f"""@import {json.dumps(str(ROOT/'app/globals.css'))};\n@source {json.dumps(str(ROOT/'app/messages'))};\n@source {json.dumps(str(ROOT/'components/messages'))};\n""")
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{Toaster}} from 'sonner';import {{MessagesScreen}} from {json.dumps(str(ROOT/"app/messages/messages-screen.tsx"))};import en from {json.dumps(str(ROOT/"messages/en/cookie.json"))};import tr from {json.dumps(str(ROOT/"messages/tr/cookie.json"))};import "./fixture.css";import {json.dumps(str(ROOT/"app/messages/messages.css"))};
const locale=new URLSearchParams(location.search).get('lang')||'en';createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{cookie:locale==='tr'?tr:en}}}}><MessagesScreen readOnly={{new URLSearchParams(location.search).has('preview')}}/><Toaster/></NextIntlClientProvider>);""")
        env={"PATH":os.environ["PATH"],"HOME":work,"CI":"1","NODE_ENV":"development","VERCEL_ENV":"test"}
        with open(path/"vite.log","w") as log:
            server=subprocess.Popen([str(ROOT/"node_modules/.bin/vite"),"--config",str(path/"vite.config.mts")],cwd=path,env=env,stdout=log,stderr=subprocess.STDOUT)
            try:
                for _ in range(60):
                    try:urllib.request.urlopen(origin,timeout=1).close();break
                    except Exception:
                        if server.poll() is not None:raise RuntimeError((path/"vite.log").read_text())
                        time.sleep(.5)
                else:raise RuntimeError("fixture not ready")
                def api(route,body=None):
                    request=urllib.request.Request(origin+"/__fixture/"+route,data=json.dumps(body).encode() if body is not None else None,headers={"Content-Type":"application/json"})
                    with urllib.request.urlopen(request,timeout=15) as res:return json.load(res)
                with sync_playwright() as p:
                    browser=p.chromium.launch(headless=True,executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
                    try:
                        results=[]
                        target="00000000-0000-4000-8000-000000000002"
                        for lang in ("tr","en"):
                            for width in (320,1366):
                                for scenario in os.environ.get("DM_ORDER_FIXTURE_SCENARIOS","no-overlap,old-success,old-error,fresh-error,fresh-revoked,manual-overlap").split(","):
                                    api("reset",{"mode":"normal"})
                                    context=browser.new_context(viewport={"width":width,"height":800})
                                    held={};counts={"list":0,"start":0};arm={"hold":False};errors=[]
                                    def handle(route):
                                        url=route.request.url
                                        if not url.startswith(origin+"/"):route.abort();return
                                        if url==origin+"/__fixture/list":
                                            counts["list"]+=1
                                            if arm["hold"]:
                                                arm["hold"]=False
                                                held.update(route=route,response=route.fetch())
                                                return
                                        if url==origin+"/__fixture/start":
                                            counts["start"]+=1
                                            if scenario in ("fresh-error","fresh-revoked"):
                                                response=route.fetch()
                                                if scenario=="fresh-error":api("mode",{"mode":"list-own-error-data"})
                                                else:api("revoke",{})
                                                route.fulfill(response=response);return
                                        route.continue_()
                                    context.route("**/*",handle)
                                    page=context.new_page();page.on("pageerror",lambda _:errors.append(True))
                                    def wait_until(predicate,limit=100):
                                        for _ in range(limit):
                                            if predicate():return True
                                            page.wait_for_timeout(50)
                                        return False
                                    try:
                                        page.goto(origin+"/?lang="+lang)
                                        translations=json.loads((ROOT/f'messages/{lang}/cookie.json').read_text())["messages"]["page"]
                                        new=page.get_by_role("button",name=translations["newMessage"],exact=True).first
                                        new.wait_for()
                                        refresh=page.get_by_role("button",name="Yenile" if lang=="tr" else "Refresh",exact=True)
                                        assert wait_until(lambda:refresh.is_enabled() and counts["list"]>=1)
                                        assert page.locator(".msp-workspace").evaluate("e=>getComputedStyle(e).display==='grid'"),"Actual messages CSS missing"
                                        initial=counts["list"]
                                        if scenario!="no-overlap":
                                            if scenario=="old-error":api("mode",{"mode":"list-own-error-data"})
                                            arm["hold"]=True
                                            if scenario=="manual-overlap":refresh.click()
                                            else:page.evaluate("window.dispatchEvent(new Event('focus'))")
                                            assert wait_until(lambda:"response" in held),"list snapshot not held"
                                            data=held["response"].json()
                                            assert data["success"]==(scenario!="old-error")
                                            if data["success"]:assert data["conversations"]==[]
                                            api("mode",{"mode":"normal"})
                                        new.click()
                                        dialog=page.get_by_role("dialog");dialog.wait_for()
                                        dialog.get_by_role("searchbox").fill("synthetic_target")
                                        dialog.locator(".msp-member").wait_for();dialog.locator(".msp-member").click()
                                        dialog.wait_for(state="hidden")
                                        page.wait_for_timeout(350)
                                        before_release=counts["list"]
                                        if held:
                                            held["route"].fulfill(response=held["response"])
                                        page.wait_for_timeout(350)
                                        visible=page.locator(".msp-chatbox").count()>0
                                        list_visible=page.locator(".msp-conversation").count()>0
                                        list_error=page.locator(".msp-listpane [role=alert]").count()>0
                                        state=api("state")
                                        should_show=scenario not in ("fresh-error","fresh-revoked")
                                        expected_reads=initial+(0 if scenario=="no-overlap" else 2)
                                        ok=counts["start"]==1 and before_release==expected_reads and visible==should_show and list_visible==should_show and list_error==(scenario=="fresh-error") and (scenario!="manual-overlap" or refresh.is_enabled())
                                        ok=ok and len(state["conversations"])==1 and not state["messages"] and not any(w["op"]=="delete" for w in state["writes"]) and not errors
                                        row={"scenario":scenario,"locale":lang,"width":width,"pass":ok,"listRequests":counts["list"],"initial":initial,"visible":visible,"listError":list_error};results.append(row);print(json.dumps(row),flush=True)
                                    finally:context.close()
                        print(json.dumps({"count":len(results),"passed":sum(r["pass"] for r in results)}))
                        if not all(r["pass"] for r in results):raise AssertionError("Conversation receipt/list ordering mismatch")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
