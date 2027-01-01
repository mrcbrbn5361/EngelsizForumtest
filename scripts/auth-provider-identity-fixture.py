"""Actual AuthProvider in isolated Chromium with deferred synthetic client.
No real Supabase URL, credentials, account, query, storage, provider or network.
"""
import json, os, shutil, socket, subprocess, tempfile, time, urllib.request, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):
    (root/name).write_text(text,encoding="utf-8")
def main():
    with tempfile.TemporaryDirectory(prefix="ef-auth-identity-") as work:
        path=Path(work)
        (path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        aliases=[{"find":"@/lib/supabase","replacement":str(path/"synthetic-client.ts")},{"find":"@","replacement":str(ROOT)}]
        write(path,"vite.config.mts",f"""import {{defineConfig}} from 'vite';
export default defineConfig({{
 oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},
 server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/"node_modules").resolve()),str(path)])}}}}}
}});
""")
        write(path,"index.html",'<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"synthetic-client.ts","""const w=window as any;
const actor=(index:number)=>({id:'10000000-0000-4000-8000-'+String(index).padStart(12,'0'),email:'synthetic'+index+'@example.invalid',user_metadata:{}});
const row=(index:number,version='fresh')=>({id:actor(index).id,username:'synthetic_'+index+'_'+version,full_name:'Synthetic '+index,avatar_url:'',role:'user',xp:0,level:1,created_at:'2027-01-01T00:00:00Z'});
const sessions:any[]=[],reads:any[]=[],inserts:any[]=[],channels:any[]=[],writes:any[]=[];
let listener:any=null;
function deferred(list:any[],id?:string){return new Promise(resolve=>list.push({id,resolve}));}
export const isSupabaseConfigured=true;
export const supabase={
 auth:{
  getSession:()=>deferred(sessions),
  onAuthStateChange:(cb:any)=>{listener=cb;return {data:{subscription:{unsubscribe(){if(listener===cb)listener=null;}}}};},
  signOut:async()=>({error:null})
 },
 from:(table:string)=>{if(table!=='profiles')throw Error('unexpected synthetic table');return {
  select:()=>({eq:(_key:string,id:string)=>({maybeSingle:()=>deferred(reads,id)})}),
  insert:(rows:any[])=>{writes.push({kind:'insert',id:rows[0]?.id});return {select:()=>({maybeSingle:()=>deferred(inserts,rows[0]?.id)})};},
  update:(_patch:any)=>({eq:(_key:string,id:string)=>{writes.push({kind:'update',id});return Promise.resolve({error:null});}})
 };},
 channel:(name:string)=>{const channel:any={name,removed:false,callback:null,on(_event:any,_filter:any,cb:any){channel.callback=cb;return channel;},subscribe(){channels.push(channel);return channel;}};return channel;},
 removeChannel:(channel:any)=>{channel.removed=true;}
};
w.fixture={
 actor,row,
 state:()=>({sessions:sessions.length,reads:reads.map(r=>r.id),inserts:inserts.map(r=>r.id),channels:channels.map(c=>({name:c.name,removed:c.removed})),writes}),
 session:(index:number|null)=>sessions.shift().resolve({data:{session:index===null?null:{user:actor(index)}},error:null}),
 event:(index:number|null,kind?:string)=>{void listener?.(kind||(index===null?'SIGNED_OUT':'SIGNED_IN'),index===null?null:{user:actor(index)});},
 read:(index:number,version='fresh',result='success',actualIndex?:number)=>{const i=reads.findIndex(r=>r.id===actor(index).id);if(i<0)throw Error('No pending read');const r=reads.splice(i,1)[0];r.resolve({data:result==='missing'||result==='error'?null:row(actualIndex??index,version),error:result==='error'?{message:'Failed to fetch'}:null});},
 readLatest:(index:number,version='fresh')=>{const i=reads.findLastIndex(r=>r.id===actor(index).id);if(i<0)throw Error('No pending read');reads.splice(i,1)[0].resolve({data:row(index,version),error:null});},
 insert:(index:number,ok:boolean,actualIndex?:number)=>{const i=inserts.findIndex(r=>r.id===actor(index).id);if(i<0)throw Error('No pending insert');inserts.splice(i,1)[0].resolve({data:ok?row(actualIndex??index,'created'):null,error:ok?null:{message:'synthetic failure'}});},
 realtime:(channelIndex:number,rowIndex:number)=>{const c=channels[channelIndex];if(!c)throw Error('No channel');c.callback({new:row(rowIndex,'realtime')});}
};
""")
        write(path,"main.tsx",f"""import React from 'react';
import {{createRoot}} from 'react-dom/client';
import {{AuthProvider,useAuth}} from {json.dumps(str(ROOT/"components/providers/auth-provider.tsx"))};
function ProfileProbe(){{const {{user,profile,loading,refreshProfile,signOut}}=useAuth();return <div id="probe" data-user={{user?.id||''}} data-profile={{profile?.id||''}} data-name={{profile?.username||''}} data-loading={{String(loading)}}>
 <button id="refresh" onClick={{()=>void refreshProfile()}}>Refresh</button><button id="signout" onClick={{()=>void signOut()}}>Sign out</button></div>}}
const readOnly=new URLSearchParams(location.search).get('write')!=='true';
createRoot(document.getElementById('root')!).render(<AuthProvider readOnly={{readOnly}}><ProfileProbe/></AuthProvider>);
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
                        cases=["old-profile","late-session","signout","realtime","wrong-id","fake-insert","same-account-race"]
                        if "--primary-only" not in sys.argv:cases += ["refresh","created","preview-missing","switch-clears","stale-missing","wrong-insert","stale-insert","recovery","same-account-realtime"]
                        for scenario in cases:
                            context=browser.new_context()
                            context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                            page=context.new_page();errors=[]
                            page.on("pageerror",lambda err:errors.append(str(err)))
                            try:
                                page.goto(origin+"/?write="+("true" if scenario in ("fake-insert","created","stale-missing","wrong-insert","stale-insert") else "false"),wait_until="domcontentloaded")
                                page.wait_for_function("window.fixture?.state().sessions===1")
                                js=lambda source,args=None:page.evaluate(source,args) if args is not None else page.evaluate(source)
                                wait=lambda expr:page.wait_for_function(expr)
                                id1=js("fixture.actor(1).id");id2=js("fixture.actor(2).id")
                                def read_wait(index,count=1):
                                    wait(f"fixture.state().reads.filter(id=>id===fixture.actor({index}).id).length==={count}")
                                def profile_wait(index):
                                    wait(f"document.querySelector('#probe').dataset.profile===fixture.actor({index}).id")
                                def data():
                                    return js("({...document.querySelector('#probe').dataset})")
                                if scenario=="late-session":
                                    js("fixture.event(2)");read_wait(2);js("fixture.read(2)");profile_wait(2)
                                    js("fixture.session(1)");page.wait_for_timeout(100)
                                    # The baseline invokes the stale read. Resolve it to expose the wrong actor.
                                    if js("fixture.state().reads.includes(fixture.actor(1).id)"):js("fixture.read(1)")
                                    page.wait_for_timeout(80);success=data()["user"]==id2 and data()["profile"]==id2
                                else:
                                    js("fixture.session(1)");read_wait(1)
                                    if scenario=="old-profile":
                                        js("fixture.event(2)");read_wait(2);js("fixture.read(2)");profile_wait(2);js("fixture.read(1)");page.wait_for_timeout(80);success=data()["profile"]==id2 and data()["user"]==id2
                                    elif scenario=="signout":
                                        page.locator("#signout").click();wait("document.querySelector('#probe').dataset.user===''");js("fixture.read(1)");page.wait_for_timeout(80);success=data()["profile"]=="" and data()["user"]==""
                                    elif scenario=="wrong-id":
                                        js("fixture.read(1,'fresh','success',2)");page.wait_for_timeout(80);success=data()["user"]==id1 and data()["profile"]==""
                                    elif scenario in ("fake-insert","created","preview-missing"):
                                        js("fixture.read(1,'fresh','missing')")
                                        if scenario!="preview-missing":
                                            wait("fixture.state().inserts.length===1");js(f"fixture.insert(1,{str(scenario=='created').lower()})")
                                        page.wait_for_timeout(80)
                                        success=data()["profile"]==(id1 if scenario=="created" else "") and (scenario!="preview-missing" or not js("fixture.state().writes.length"))
                                    elif scenario=="stale-missing":
                                        js("fixture.event(2)");read_wait(2);js("fixture.read(2)");profile_wait(2)
                                        js("fixture.read(1,'fresh','missing')");page.wait_for_timeout(80)
                                        success=data()["profile"]==id2 and not js("fixture.state().writes.some(w=>w.kind==='insert')")
                                    elif scenario=="wrong-insert":
                                        js("fixture.read(1,'fresh','missing')");wait("fixture.state().inserts.length===1")
                                        js("fixture.insert(1,true,2)");page.wait_for_timeout(80);success=data()["profile"]=="" and data()["user"]==id1
                                    elif scenario=="stale-insert":
                                        js("fixture.read(1,'fresh','missing')");wait("fixture.state().inserts.length===1")
                                        js("fixture.event(2)");read_wait(2);js("fixture.read(2)");profile_wait(2)
                                        js("fixture.insert(1,true)");page.wait_for_timeout(80);success=data()["profile"]==id2
                                    elif scenario=="recovery":
                                        js("history.replaceState(null,'','/auth/reset-password');fixture.event(1,'PASSWORD_RECOVERY')")
                                        wait("document.querySelector('#probe').dataset.user===''")
                                        js("fixture.read(1)");page.wait_for_timeout(150)
                                        success=data()["profile"]=="" and data()["user"]=="" and js("sessionStorage.getItem('password_recovery_active')")== "true"
                                    elif scenario=="same-account-realtime":
                                        wait("fixture.state().channels.length===1");js("fixture.realtime(0,1)");profile_wait(1)
                                        js("fixture.read(1,'oldest')");page.wait_for_timeout(80);success=data()["name"]=="synthetic_1_realtime"
                                    elif scenario=="same-account-race":
                                        page.locator("#refresh").click();read_wait(1,2)
                                        js("fixture.readLatest(1,'newest')");profile_wait(1);js("fixture.read(1,'oldest')");page.wait_for_timeout(80);success=data()["name"]=="synthetic_1_newest"
                                    elif scenario=="refresh":
                                        js("fixture.read(1)");profile_wait(1);page.locator("#refresh").click();read_wait(1);js("fixture.read(1,'refreshed')");wait("document.querySelector('#probe').dataset.name==='synthetic_1_refreshed'");success=data()["profile"]==id1
                                    elif scenario in ("realtime","switch-clears"):
                                        js("fixture.read(1)");profile_wait(1);wait("fixture.state().channels.length===1")
                                        js("fixture.event(2)");read_wait(2);page.wait_for_timeout(30);cleared=data()["profile"]==""
                                        js("fixture.read(2)");profile_wait(2);wait("fixture.state().channels.length>=2")
                                        if scenario=="realtime":
                                            js("fixture.realtime(0,1)");page.wait_for_timeout(80);stale_ignored=data()["profile"]==id2
                                            js("fixture.realtime(1,1)");page.wait_for_timeout(80);wrong_ignored=data()["profile"]==id2
                                            js("fixture.realtime(1,2)");page.wait_for_timeout(80);success=stale_ignored and wrong_ignored and data()["name"]=="synthetic_2_realtime"
                                        else:success=cleared and data()["profile"]==id2
                                row={"scenario":scenario,"result":data(),"success":bool(success)}
                                results.append(row);print(json.dumps(row),flush=True)
                                if not success:failures.append(row)
                                assert not errors,errors
                            finally:context.close()
                        print(json.dumps({"results":results,"failures":failures}))
                        if failures:raise AssertionError("Stale or fabricated profile context")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
