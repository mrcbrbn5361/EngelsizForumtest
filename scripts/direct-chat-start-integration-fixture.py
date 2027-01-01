"""Real MessagesScreen -> local HTTP bridge -> actual createOrGetConversationAction.
Synthetic auth/database only; no Supabase SDK networking, live accounts, or external calls.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-direct-chat-integration-") as work:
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
if(url.pathname==='/__fixture/list'&&(fx.state.mode.startsWith('list-')||fx.state.mode.startsWith('history-')||fx.state.mode.startsWith('send-')))return json(await action.getUserConversationsAction(body.actor));
if(url.pathname==='/__fixture/list')return json({{success:true,conversations:opened?[{{id:opened.conversationId,other_user:opened.otherUser,updated_at:'2027-01-01T00:00:00Z',last_message:null,unread_count:0}}]:[]}});
if(url.pathname==='/__fixture/history'){{ const result=await action.getConversationMessagesAction(body.id,body.actor);if(fx.state.mode==='history-ui-tamper'&&result.success)return json({{...result,messages:result.messages.map((m:any)=>({{...m,conversation_id:svc.SYN_OTHER}}))}});return json(result);}}
if(url.pathname==='/__fixture/send'){{fx.state.sendCalls++;const result=await action.sendMessageAction(body);if(fx.state.mode==='send-ui-tamper'&&result.success)return json({{...result,message:{{...result.message,sender_id:svc.SYN_OTHER}}}});return json(result);}}
res.statusCode=404;return json({{success:false}});
}}catch(e){{res.statusCode=500;return json({{success:false,fixtureError:String(e)}});}}
}})}}}}}}"""
        write(path,"vite.config.mts","import {defineConfig} from 'vite';"+plugin+"\nexport default defineConfig({..."+json.dumps(config)+",plugins:[bridge()]});")
        write(path,"index.html",'<!doctype html><html data-theme="dark"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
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
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{Toaster}} from 'sonner';import {{MessagesScreen}} from {json.dumps(str(ROOT/"app/messages/messages-screen.tsx"))};import en from {json.dumps(str(ROOT/"messages/en/cookie.json"))};import tr from {json.dumps(str(ROOT/"messages/tr/cookie.json"))};import {json.dumps(str(ROOT/"app/globals.css"))};import {json.dumps(str(ROOT/"app/messages/messages.css"))};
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
                        if "--send" in sys.argv:
                            for lang in ["en","tr"]:
                                for scenario in ["send-valid","send-revoked-before","send-member-error-before","send-revoked-after","send-lost-revoked","send-lost","send-zero","send-preview","send-ui-tamper"]:
                                    api("reset",{"mode":"send-valid" if scenario=="send-preview" else scenario})
                                    context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                    context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                    page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                    try:
                                        page.goto(origin+"/?lang="+lang+("&preview" if scenario=="send-preview" else ""),wait_until="domcontentloaded")
                                        page.locator(".msp-listpane .msp-conversation").wait_for(timeout=20000)
                                        page.locator(".msp-listpane .msp-conversation").click()
                                        history=page.locator(".msp-history");history.wait_for()
                                        for _ in range(100):
                                            if history.get_attribute("aria-busy")=="false":break
                                            page.wait_for_timeout(50)
                                        composer=page.locator(".msp-composer textarea")
                                        if scenario=="send-preview":
                                            state=api("state");success=composer.count()==0 and state["sendCalls"]==0 and not state["writes"]
                                        else:
                                            composer.fill("Synthetic unsent text")
                                            sendButton=page.get_by_role("button",name="Mesaj Gönder" if lang=="tr" else "Send message",exact=True)
                                            sendButton.click()
                                            for _ in range(100):
                                                state=api("state")
                                                if state["sendCalls"]>0 and not composer.is_disabled():break
                                                page.wait_for_timeout(60)
                                            page.wait_for_timeout(200)
                                            state=api("state");initialRows=len(state["messages"]);initialWrites=len([w for w in state["writes"] if w["table"]=="messages"])
                                            initialEffects=len([w for w in state["writes"] if w["table"]!="messages"])
                                            draftRetained=composer.input_value()=="Synthetic unsent text"
                                            good=scenario in ("send-valid","send-lost")
                                            expectedRows=1 if scenario in ("send-revoked-after","send-lost-revoked","send-ui-tamper") else 0
                                            expectedAttempts=1 if scenario in ("send-revoked-after","send-lost-revoked","send-ui-tamper","send-zero") else 0
                                            if good:
                                                success=not draftRetained and initialRows==1 and initialWrites==1 and history.get_by_text("Synthetic unsent text",exact=True).count()==1
                                                if scenario=="send-valid":success=success and len(state["notifications"])==1
                                                else:success=success and initialEffects==0
                                            else:
                                                success=draftRetained and initialRows==expectedRows and initialWrites==expectedAttempts
                                                if scenario!="send-ui-tamper":success=success and initialEffects==0
                                                # Retry only if failure observed, with exact same explicit draft.
                                                if draftRetained:
                                                    previousId=next((w["rows"][0]["id"] for w in state["writes"] if w["table"]=="messages"),None)
                                                    api("mode",{"mode":"send-valid"});sendButton.click()
                                                    for _ in range(100):
                                                        state=api("state")
                                                        if state["sendCalls"]==2 and not composer.is_disabled():break
                                                        page.wait_for_timeout(60)
                                                    page.wait_for_timeout(200)
                                                    state=api("state");success=success and composer.input_value()=="" and len(state["messages"])==1 and history.get_by_text("Synthetic unsent text",exact=True).count()==1
                                                    if previousId:success=success and state["messages"][0]["id"]==previousId
                                            success=success and not any(w["op"]=="delete" for w in state["writes"])
                                        row={"scenario":scenario,"locale":lang,"success":bool(success),"sendCalls":state["sendCalls"],"stored":len(state["messages"]),"notifications":len(state["notifications"])};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                    finally:context.close()
                            if not all(r["success"] for r in results):raise AssertionError("Send membership verification mismatch")
                            return
                        if "--history" in sys.argv:
                            for lang in ["en","tr"]:
                                for scenario in ["history-valid","history-group","history-owner-error","history-wrong-owner","history-message-wrong-conv","history-message-wrong-sender","history-message-capped","history-ui-tamper","history-refresh-error"]:
                                    api("reset",{"mode":"history-valid" if scenario=="history-refresh-error" else scenario})
                                    context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                    context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                    page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                    try:
                                        page.goto(origin+"/?lang="+lang,wait_until="domcontentloaded")
                                        page.locator(".msp-listpane .msp-conversation").wait_for(timeout=20000)
                                        page.locator(".msp-listpane .msp-conversation").click()
                                        history=page.locator(".msp-history")
                                        history.wait_for()
                                        for _ in range(100):
                                            if history.get_attribute("aria-busy")=="false":break
                                            page.wait_for_timeout(50)
                                        if scenario=="history-refresh-error":
                                            history.get_by_text("Synthetic history message",exact=True).wait_for(timeout=10000)
                                            page.locator(".msp-composer textarea").fill("Synthetic unsent draft")
                                            api("mode",{"mode":"history-owner-error"})
                                            page.get_by_role("button",name="Mesajları yenile" if lang=="tr" else "Refresh messages",exact=True).click()
                                            page.wait_for_timeout(350)
                                        message=history.get_by_text("Synthetic history message",exact=True).count()>0
                                        alert=page.locator(".msp-chatbox [role=alert]").count()>0
                                        good=scenario in ("history-valid","history-group")
                                        success=(message and not alert) if good else (not message and alert)
                                        if scenario=="history-refresh-error" and success:
                                            api("mode",{"mode":"history-valid"})
                                            history.get_by_role("button",name="Tekrar Dene" if lang=="tr" else "Try again",exact=True).click()
                                            history.get_by_text("Synthetic history message",exact=True).wait_for(timeout=10000)
                                            success=history.locator("[role=alert]").count()==0 and page.locator(".msp-composer textarea").input_value()=="Synthetic unsent draft"
                                        state=api("state");success=success and not state["writes"] and state["startCalls"]==0
                                        row={"scenario":scenario,"locale":lang,"success":bool(success),"alert":alert,"messageVisible":message};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                    finally:context.close()
                            if not all(r["success"] for r in results):raise AssertionError("History identity verification mismatch")
                            return
                        if "--list" in sys.argv:
                            for lang in ["en","tr"]:
                                for scenario in ["list-valid","list-group","list-no-actor","list-wrong-owner","list-wrong-profile","list-wrong-message-conv","list-wrong-message-sender","list-capped-conversations","list-refresh-error"]:
                                    api("reset",{"mode":"list-valid" if scenario=="list-refresh-error" else scenario})
                                    context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                    context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                    page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                    try:
                                        page.goto(origin+"/?lang="+lang,wait_until="domcontentloaded")
                                        page.locator(".msp-page").wait_for()
                                        for _ in range(100):
                                            if page.locator(".msp-listpane .msp-list-content").count():break
                                            page.wait_for_timeout(50)
                                        pane=page.locator(".msp-listpane")
                                        if scenario=="list-refresh-error":
                                            pane.get_by_text("Synthetic verified message",exact=True).wait_for(timeout=10000)
                                            pane.locator(".msp-conversation").click()
                                            page.locator(".msp-chat-header h2").wait_for(timeout=10000)
                                            api("mode",{"mode":"list-own-error-data"})
                                            page.get_by_role("button",name="Yenile" if lang=="tr" else "Refresh",exact=True).click()
                                            pane.locator("[role=alert]").wait_for()
                                        text=pane.inner_text();alert=pane.locator("[role=alert]").count()
                                        good=scenario in ("list-valid","list-group")
                                        success=("Synthetic verified message" in text and "synthetic_target" in text and alert==0) if good else ("Synthetic verified message" not in text and "synthetic_target" not in text and "synthetic_other" not in text and alert>0)
                                        if scenario=="list-refresh-error":
                                            success=success and page.locator(".msp-chat-header h2").count()==0
                                            api("mode",{"mode":"list-valid"})
                                            pane.get_by_role("button",name="Tekrar dene" if lang=="tr" else "Retry",exact=True).click()
                                            pane.get_by_text("Synthetic verified message",exact=True).wait_for(timeout=10000)
                                            success=success and pane.locator("[role=alert]").count()==0 and page.locator(".msp-chat-header h2").count()==0
                                        state=api("state");success=success and not state["writes"] and state["startCalls"]==0
                                        row={"scenario":scenario,"locale":lang,"success":bool(success),"alert":alert,"messageVisible":"Synthetic verified message" in text};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                    finally:context.close()
                            if not all(r["success"] for r in results):raise AssertionError("Conversation list verification mismatch")
                            return
                        for lang in ["en","tr"]:
                            for scenario in ["normal","username","existing","wrong-target","uuid-fallback","own-error","zero-members","final-pair-missing","ui-tamper","preview","manual","manual-failure","retry"]:
                                api("reset",{"mode":"normal" if scenario in ("username","preview","manual") else "wrong-target" if scenario=="manual-failure" else "zero-members" if scenario=="retry" else scenario})
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    requested="synthetic_target" if scenario=="username" else "00000000-0000-4000-8000-000000000009" if scenario=="uuid-fallback" else target
                                    page.goto(origin+"/?lang="+lang+("" if scenario in ("manual","manual-failure") else "&userId="+requested)+("&preview" if scenario=="preview" else ""),wait_until="domcontentloaded")
                                    page.locator(".msp-page").wait_for()
                                    if scenario in ("manual","manual-failure"):
                                        page.get_by_role("button",name="Yeni Mesaj" if lang=="tr" else "New message",exact=True).click()
                                        dialog=page.locator("dialog.msp-dialog[open]");dialog.wait_for()
                                        dialog.get_by_role("searchbox").fill("synthetic_target")
                                        dialog.get_by_role("button",name=__import__('re').compile("synthetic_target")).click()
                                    if scenario=="preview":page.wait_for_timeout(200)
                                    else:
                                        # Wait for real local bridge completion, allowing either old or repaired UI outcome.
                                        for _ in range(100):
                                            if api("state").get("startCalls",0)>0 and page.locator(".msp-chat-header h2").count() or page.locator("[role=alert]").count() or page.locator("[data-sonner-toast]").count():break
                                            page.wait_for_timeout(60)
                                        page.wait_for_timeout(100)
                                    state=api("state");heading=page.locator(".msp-chat-header h2").all_inner_texts()
                                    opened=bool(heading);write_count=len(state["writes"]);expected=scenario in ("normal","username","existing","manual")
                                    if expected:
                                        success=heading==["synthetic_target"] and state.get("startCalls",0)>=1 and write_count==(0 if scenario=="existing" else 2)
                                    elif scenario=="preview":success=not opened and state.get("startCalls",0)==0 and write_count==0
                                    elif scenario=="retry":
                                        first=not opened and page.locator("[role=alert]").count()>0 and write_count==2
                                        api("mode",{"mode":"normal"})
                                        page.get_by_role("button",name="Tekrar dene" if lang=="tr" else "Retry",exact=True).click()
                                        page.locator(".msp-chat-header h2").wait_for(timeout=10000);state=api("state");heading=page.locator(".msp-chat-header h2").all_inner_texts();write_count=len(state["writes"])
                                        success=first and heading==["synthetic_target"] and write_count==4 and state.get("startCalls")==2 and not any(r["op"]=="delete" for r in state["writes"])
                                    else:
                                        success=not opened and page.locator("[role=alert]").count()>0 and not any(r["op"]=="delete" for r in state["writes"])
                                        if scenario in ("wrong-target","uuid-fallback","own-error","manual-failure"):success=success and write_count==0
                                        if scenario=="manual-failure":success=success and page.locator("dialog.msp-dialog[open]").count()==1
                                    row={"scenario":scenario,"locale":lang,"success":bool(success),"heading":heading,"writes":write_count,"startCalls":state.get("startCalls",0)};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Direct conversation verification mismatch")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
