"""Actual DiscussionDetailClient -> loopback HTTP -> actual createCommentAction; synthetic auth/DB only."""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-reply-publication-") as work:
        path=Path(work);(path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True);shutil.copyfile(ROOT/"postcss.config.mjs",path/"postcss.config.mjs")
        with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find":name,"replacement":str(path/file)} for name,file in [("next/link","link.tsx"),("next/navigation","nav.ts"),("next/dynamic","dynamic.ts"),("next/headers","headers.ts"),("next/cache","cache.ts"),("@supabase/ssr","ssr.ts"),("@/lib/supabase-server","service.ts"),("@/lib/supabase","browser-db.ts"),("@/components/providers/auth-provider","auth.ts"),("@/components/forum/classic-sidebar","sidebar.tsx"),("@/components/providers/accessibility-provider","access.ts"),("@/hooks/use-topic-readers","readers.ts"),("@/components/forum/topic-readers","topic-readers.tsx"),("@/components/forum/related-public-topics","related.tsx"),("@/components/accessibility/voice-input","voice.tsx"),("@/app/discussions/solution-actions","solution.ts"),("@/components/layout/confirm-action","confirm.ts"),("@/components/ui/bionic-markdown","markdown.tsx"),("@/app/actions","proxy.ts")]]
        aliases.append({"find":"@","replacement":str(ROOT)})
        config={"oxc":{"jsx":{"runtime":"automatic"}},"resolve":{"alias":aliases,"dedupe":["react","react-dom"]},"server":{"host":"127.0.0.1","port":port,"strictPort":True,"fs":{"allow":[str(ROOT),str((ROOT/"node_modules").resolve()),str(path)]}}}
        plugin=f"""function bridge(){{return {{name:'synthetic-reply-bridge',configureServer(server:any){{server.middlewares.use(async(req:any,res:any,next:any)=>{{
const url=new URL(req.url,'http://127.0.0.1');if(!url.pathname.startsWith('/__fixture/')&&url.pathname!=='/api/generate-alt-text')return next();
res.setHeader('content-type','application/json');const json=(x:any)=>res.end(JSON.stringify(x));
try{{if(url.pathname==='/api/generate-alt-text')return json({{enabled:false}});
const svc=await server.ssrLoadModule({json.dumps(str(path/"service.ts"))});const fx=svc.fixture;const action=await server.ssrLoadModule({json.dumps(str(ROOT/"app/actions.ts"))});
let body:any={{}};if(req.method==='POST'){{let raw='';for await(const chunk of req){{raw+=chunk;if(raw.length>4096)throw Error('synthetic request too large');}}body=JSON.parse(raw||'{{}}');}}
if(url.pathname==='/__fixture/reset'){{fx.reset(body.mode);return json({{ok:true}});}}
if(url.pathname==='/__fixture/state')return json(fx.state);
if(url.pathname==='/__fixture/mode'){{fx.state.mode=body.mode;return json({{ok:true}});}}
if(url.pathname==='/__fixture/actor'){{fx.state.actor=body.actor;return json({{ok:true}});}}
if(url.pathname==='/__fixture/effect'){{fx.state.effects.push(body);return json({{data:null,error:null}});}}
if(url.pathname==='/__fixture/publish'){{fx.state.calls.push(body);const result=await action.createCommentAction(body);
if(fx.state.mode==='transport-lost'&&result.success)return json({{success:false}});
if(fx.state.mode==='transport-wrong'&&result.success)return json({{...result,commentId:svc.OTHER,comment:{{...result.comment,id:svc.OTHER,author_id:svc.OTHER}}}});return json(result);}}
res.statusCode=404;return json({{success:false}});
}}catch(e){{res.statusCode=500;return json({{fixtureError:String(e)}});}}
}})}}}}}}"""
        write(path,"vite.config.mts","import {defineConfig} from 'vite';"+plugin+"\nexport default defineConfig({ ..."+json.dumps(config)+",plugins:[bridge()]});")
        write(path,"index.html",'<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"service.ts",f"""import {{createReplyFixture,OTHER}} from {json.dumps(str(ROOT/"scripts/fixtures/reply-publication-db.ts"))};export {{OTHER}};export const fixture=createReplyFixture();export const supabaseServer=fixture.db;export const getSupabaseServer=()=>{{throw Error('Unexpected privileged client')}};""")
        write(path,"ssr.ts","import {fixture} from './service';export const createServerClient=()=>fixture.db;")
        write(path,"headers.ts","export const cookies=async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}});")
        write(path,"cache.ts","export const revalidatePath=()=>{};")
        write(path,"link.tsx","import React from 'react';export default function Link({href,children,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
        write(path,"nav.ts","const router={push:(path:string)=>{(window as any).__topicPath=path},refresh:()=>{}};export const useRouter=()=>router;export const useSearchParams=()=>new URLSearchParams(location.search);")
        write(path,"dynamic.ts","export default function dynamic(){return ()=>null;}")
        write(path,"auth.ts","""import {useSyncExternalStore} from 'react';let actor='00000000-0000-4000-8000-000000000081';const listeners=new Set<()=>void>();(window as any).__switchActor=(id:string)=>{actor=id;for(const fn of listeners)fn()};const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn)}};export const useAuth=()=>{const id=useSyncExternalStore(subscribe,()=>actor);return {user:{id},profile:{id,role:'user',username:'synthetic_member',account_status:'active',xp:0,level:1},loading:false,readOnly:new URLSearchParams(location.search).has('preview')}};""")
        write(path,"browser-db.ts","""export const isSupabaseConfigured=true;export const supabase={from:(table:string)=>({update:(patch:any)=>({eq:async(key:string,id:string)=>{const res=await fetch('/__fixture/effect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({table,patch,key,id})});return res.json()}})})};""")
        write(path,"access.ts","export const useAccessibility=()=>({readingPresenceAllowed:false,bionicReading:false});")
        write(path,"readers.ts","export const useTopicReaders=()=>({});")
        write(path,"topic-readers.tsx","export function TopicReaders(){return null;}")
        write(path,"related.tsx","export function RelatedPublicTopics(){return null;}")
        write(path,"voice.tsx","export function VoiceInput(){return null;}")
        write(path,"solution.ts","export const toggleTopicSolutionAction=async()=>{throw Error('Outside synthetic reply flow')};")
        write(path,"sidebar.tsx","export default function Sidebar(){return null;}")
        write(path,"confirm.ts","export const useConfirmAction=()=>({confirmAction:async()=>false,confirmationDialog:null});")
        write(path,"markdown.tsx","import React from 'react';export function BionicMarkdown({content}:any){return <p>{content}</p>}")
        write(path,"proxy.ts","""export const getTopicReactionStateAction=async()=>({success:true,reacted:false});export const toggleReactionAction=async()=>({success:false});export const createNotificationAction=async(body:any)=>{const res=await fetch('/__fixture/effect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({table:'notifications',patch:body})});return res.json()};export const createCommentAction=async(body:any)=>{const res=await fetch('/__fixture/publish',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return res.json()};""")
        write(path,"main.tsx",f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{Toaster}} from 'sonner';import Page from {json.dumps(str(ROOT/"app/discussions/[id]/DiscussionDetailClient.tsx"))};import en from {json.dumps(str(ROOT/"messages/en/discussions.json"))};import tr from {json.dumps(str(ROOT/"messages/tr/discussions.json"))};import {json.dumps(str(ROOT/"app/globals.css"))};
const locale=new URLSearchParams(location.search).get('lang')||'en';createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{discussions:locale==='tr'?tr:en}}}}><Page initialTopic={{{{id:'00000000-0000-4000-8000-000000000084',category_id:'00000000-0000-4000-8000-000000000083',community_id:null,author_id:'00000000-0000-4000-8000-000000000082',title:'Synthetic topic',content:'Synthetic topic body',likes_count:0,comments_count:0,views_count:0,is_pinned:false,is_locked:false,is_solved:false,created_at:'2027-01-01T00:00:00Z',category:{{id:'00000000-0000-4000-8000-000000000083',name:'Synthetic category',slug:'synthetic-category'}},author:{{id:'00000000-0000-4000-8000-000000000082',username:'synthetic_topic_owner',full_name:null,avatar_url:null,role:'user',level:1,xp:0}}}}}} initialComments={{[]}}/><Toaster/></NextIntlClientProvider>);""")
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
                        for lang in ["en","tr"]:
                            for scenario in ["normal","lost","transport-lost","zero","wrong-echo","transport-wrong","account-switch","preview","deliberate-repeat"]:
                                api("reset",{"mode":"lost" if scenario=="account-switch" else "normal" if scenario in ("preview","deliberate-repeat") else scenario})
                                context=browser.new_context(viewport={"width":390 if lang=="tr" else 1366,"height":800})
                                context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                                page=context.new_page();errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    page.goto(origin+"/?lang="+lang+("&preview" if scenario=="preview" else ""),wait_until="domcontentloaded")
                                    field=page.locator("#discussion-reply-text");field.wait_for(timeout=20000)
                                    field.fill("Synthetic public reply")
                                    submit=page.locator("#discussion-reply button[type=submit]")
                                    displayed=page.locator("article[id^='comment-']")
                                    if scenario=="preview":
                                        success=submit.is_disabled() and len(api("state")["calls"])==0
                                    else:
                                        submit.click()
                                        for _ in range(100):
                                            if api("state")["calls"] and not field.is_disabled():break
                                            page.wait_for_timeout(60)
                                        page.wait_for_timeout(180)
                                        state=api("state")
                                        if scenario in ("normal","deliberate-repeat"):
                                            success=len(state["comments"])==1 and field.input_value()=="" and displayed.count()==1 and len(state["effects"])==3
                                            if scenario=="deliberate-repeat":
                                                field.fill("Synthetic public reply");submit.click()
                                                for _ in range(100):
                                                    if len(api("state")["calls"])==2 and not field.is_disabled():break
                                                    page.wait_for_timeout(60)
                                                page.wait_for_timeout(180);state=api("state")
                                                success=success and len(state["comments"])==2 and state["comments"][0]["id"]!=state["comments"][1]["id"] and displayed.count()==2 and len(state["effects"])==6
                                        else:
                                            firstStored=1 if scenario in ("lost","transport-lost","transport-wrong","account-switch") else 0
                                            firstOk=field.input_value()=="Synthetic public reply" and displayed.count()==0 and len(state["comments"])==firstStored and len(state["effects"])==0
                                            if firstOk:
                                                api("mode",{"mode":"normal"})
                                                if scenario=="account-switch":
                                                    other="00000000-0000-4000-8000-000000000082";api("actor",{"actor":other});page.evaluate("(x)=>window.__switchActor(x)",other)
                                                    page.wait_for_function("document.querySelector('#discussion-reply-text')?.value===''")
                                                    field.fill("Synthetic public reply")
                                                submit.focus();submit.press("Enter")
                                                for _ in range(100):
                                                    if len(api("state")["calls"])==2 and not field.is_disabled():break
                                                    page.wait_for_timeout(60)
                                                page.wait_for_timeout(180);state=api("state")
                                                if scenario=="account-switch":
                                                    success=len(state["comments"])==2 and state["comments"][1]["author_id"]==other and state["comments"][0]["id"]!=state["comments"][1]["id"] and displayed.count()==1
                                                else:
                                                    success=len(state["comments"])==1 and field.input_value()=="" and displayed.count()==1 and state["calls"][0].get("requestId")==state["calls"][1].get("requestId")==state["comments"][0]["id"] and len(state["effects"])==(0 if firstStored else 3)
                                            else:success=False
                                    state=api("state");row={"scenario":scenario,"locale":lang,"success":bool(success),"stored":len(state["comments"]),"attempts":len(state["attempts"]),"calls":len(state["calls"]),"effects":len(state["effects"])};results.append(row);print(json.dumps(row),flush=True);assert not errors,errors
                                finally:context.close()
                        if not all(r["success"] for r in results):raise AssertionError("Reply publication retry mismatch")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
