"""Proposed V147 recovery regression, actual ProfileViewClient in local Vite.
Synthetic actor, public profile props, router and relationship receipts only;
no real auth, Supabase, storage, notifications or writes.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text): (root/name).write_text(text,encoding='utf-8')
def uid(n):return '00000000-0000-4000-8000-'+str(n).zfill(12)
ACTOR,OTHER,TARGET,OTHER_TARGET=(uid(n) for n in (1,2,3,4))
def main():
 with tempfile.TemporaryDirectory(prefix='ef-follow-order-recovery-', dir=ROOT/'_qa_tmp') as work:
  p=Path(work);shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{'find':name,'replacement':(p/file).as_posix()} for name,file in [('next/link','link.tsx'),('next/navigation','nav.ts'),('@/components/providers/auth-provider','auth.ts'),('@/components/ui/user-avatar','avatar.tsx'),('@/app/actions','actions.ts'),('sonner','toast.ts')]]
  aliases.append({'find':'@','replacement':ROOT.as_posix()})
  config={'oxc':{'jsx':{'runtime':'automatic'}},'resolve':{'alias':aliases,'dedupe':['react','react-dom']},'server':{'host':'127.0.0.1','port':port,'strictPort':True,'fs':{'allow':[ROOT.as_posix(),str((ROOT/'node_modules').resolve()),work]}}}
  write(p,'vite.config.mts',"import {defineConfig} from 'vite';export default defineConfig("+json.dumps(config)+");")
  write(p,'link.tsx',"import React from 'react';export default function Link({href,children,prefetch,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
  write(p,'nav.ts',"""const router={refresh(){(window as any).__followFixture.refreshes++},push(path:string){(window as any).__followFixture.paths.push(path)}};export const useRouter=()=>router;""")
  write(p,'toast.ts',"""export const toast={success(text:string){(window as any).__followFixture.toasts.push(text)}};""")
  write(p,'avatar.tsx',"""export function UserAvatar(){return <span aria-hidden="true"/>}""")
  write(p,'auth.ts',f"""import {{useSyncExternalStore}} from 'react';
const listeners=new Set<()=>void>();
const make=(id:string|null,readOnly:boolean)=>({{user:id?{{id}}:null,profile:id?{{id,username:'synthetic_actor',role:'user'}}:null,loading:false,readOnly}});
let current=make({json.dumps(ACTOR)},new URLSearchParams(location.search).get('scenario')==='preview');
(window as any).__setSyntheticActor=(id:string|null,readOnly=false)=>{{current=make(id,readOnly);listeners.forEach(fn=>fn())}};
export const useAuth=()=>useSyncExternalStore(fn=>{{listeners.add(fn);return ()=>listeners.delete(fn)}},()=>current,()=>current);""")
  write(p,'actions.ts',"""const calls:any[]=[],pending:any[]=[];
const fixture={calls,refreshes:0,toasts:[] as string[],paths:[] as string[],finish(index:number,value:any){if(!pending[index])throw Error('Missing synthetic follow request');pending[index].resolve(value)},reject(index:number){if(!pending[index])throw Error('Missing synthetic follow request');pending[index].reject(Error('Synthetic failure'))}};
(window as any).__followFixture=fixture;
export function toggleFollowAction(target:string,actor:string,desired:boolean){calls.push({target,actor,desired});return new Promise(resolve=>{pending.push({resolve,reject:(error:Error)=>resolve({success:false,error:error.message})})})}
""")
  write(p,'main.tsx',f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{ProfileViewClient}} from {json.dumps((ROOT/'components/profile/profile-view-client.tsx').as_posix())};import {json.dumps((ROOT/'app/globals.css').as_posix())};
const q=new URLSearchParams(location.search),locale=q.get('lang')==='en'?'en':'tr',scenario=q.get('scenario');document.documentElement.lang=locale;
const ACTOR={json.dumps(ACTOR)},TARGET={json.dumps(TARGET)};
const person=(id:string)=>({{id,username:'synthetic_target',full_name:'Synthetic target',role:'user' as const,created_at:'2027-01-01T00:00:00Z'}});
function App(){{
const [props,setProps]=useState({{targetProfile:person(TARGET),viewerId:ACTOR,initialFollowing:scenario==='unknown'?null:scenario==='unfollow',stats:{{topicCount:0,commentCount:0}},recentTopics:[]}});
(window as any).__snapshot=(following:boolean|null,viewer?:string,target?:string)=>setProps(old=>({{...old,initialFollowing:following,viewerId:viewer===undefined?old.viewerId:viewer,targetProfile:target===undefined?old.targetProfile:person(target)}}));
return <NextIntlClientProvider locale={{locale}} messages={{{{}}}} timeZone="UTC"><main id="main-content" className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4"><ProfileViewClient {{...props}}/></main></NextIntlClientProvider>
}}
createRoot(document.getElementById('root')!).render(<App/>);""")
  write(p,'index.html','<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  env={k:os.environ[k] for k in ('PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','TEMP','TMP') if k in os.environ}; env.update({'HOME':work,'USERPROFILE':work,'CI':'1','NODE_ENV':'development','VERCEL_ENV':'test'})
  with open(p/'vite.log','w') as log:
   server=subprocess.Popen([shutil.which('node'),str(ROOT/'node_modules/vite/bin/vite.js'),'--config',str(p/'vite.config.mts')],cwd=p,env=env,stdout=log,stderr=subprocess.STDOUT)
   try:
    for _ in range(60):
     try:urllib.request.urlopen(origin,timeout=1).close();break
     except Exception:
      if server.poll() is not None:raise RuntimeError((p/'vite.log').read_text())
      time.sleep(.5)
    else:raise RuntimeError('Fixture server not ready')
    print('Vite ready; starting local Playwright driver',flush=True)
    with sync_playwright() as pw:
     print('Driver ready; launching isolated Chromium',flush=True)
     browser=pw.chromium.launch(headless=True,timeout=45000,executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-component-update'])
     print('Chromium ready; running 48 synthetic scenarios',flush=True)
     results=[]
     try:
      for lang in ('tr','en'):
       for width in (320,1366):
        for scenario in ('follow','unfollow','failure','second-failure','actor','target','viewer-mismatch','unknown','pending-unknown','preview','pending-preview','idle'):
         print(f'Case {lang}/{width}/{scenario}',flush=True)
         ctx=browser.new_context(viewport={'width':width,'height':850},service_workers='block');page=ctx.new_page();errors=[];blocked=[]
         page.on('pageerror',lambda e:errors.append(str(e)))
         def guard(r):
          if not r.request.url.startswith(origin+'/') or r.request.method not in ('GET','HEAD','OPTIONS'):
           blocked.append(r.request.url);return r.abort()
          return r.continue_()
         ctx.route('**/*',guard)
         checks={}
         try:
          page.goto(origin+'/?lang='+lang+'&scenario='+scenario,wait_until='domcontentloaded');button=page.locator('.ef-profile-actions button[aria-pressed]');button.wait_for()
          def state(value):return button.get_attribute('aria-pressed')==str(value).lower()
          def calls(n):return page.evaluate('window.__followFixture.calls.length')==n
          def feedback():return page.get_by_role('alert').count()==1
          def snap(value,viewer=None,target=None):
           if viewer is None and target is None:page.evaluate('v=>window.__snapshot(v)',value)
           else:page.evaluate('([v,viewer,target])=>window.__snapshot(v,viewer,target)',[value,viewer,target])
           page.wait_for_timeout(100)
          def finish(index,value):
           page.evaluate('([index,value])=>window.__followFixture.finish(index,value)',[index,value]);page.wait_for_timeout(100)
          def activate():
           button.focus();page.keyboard.press('Enter')
          if scenario in ('unknown','preview'):
           checks['gate_disabled']=button.is_disabled();button.evaluate('e=>e.click()');checks['no_action']=calls(0)
          elif scenario=='idle':
           snap(True);checks['idle_snapshot_adopted']=state(True) and not button.is_disabled();snap(False);checks['idle_refresh_back']=state(False) and calls(0)
          else:
           was_following=scenario=='unfollow';checks['initial_verified']=state(was_following)
           activate();checks['one_pending']=button.is_disabled() and calls(1)
           checks['exact_actor_target_desire']=page.evaluate('window.__followFixture.calls[0]')=={'target':TARGET,'actor':ACTOR,'desired':not was_following}
           if scenario in ('actor','target','viewer-mismatch','pending-preview'):
            if scenario=='actor':
             page.evaluate('id=>window.__setSyntheticActor(id)',OTHER);snap(False,OTHER,TARGET)
            elif scenario=='target':snap(False,ACTOR,OTHER_TARGET)
            elif scenario=='viewer-mismatch':snap(False,OTHER,TARGET)
            else:page.evaluate('id=>window.__setSyntheticActor(id,true)',ACTOR);page.wait_for_timeout(100)
            gate=scenario in ('viewer-mismatch','pending-preview')
            checks['new_boundary_state']=state(False) and button.is_disabled()==gate
            finish(0,{'success':True,'following':True})
            checks['stale_receipt_ignored']=state(False) and page.evaluate('window.__followFixture.refreshes===0&&window.__followFixture.toasts.length===0') and calls(1)
           elif scenario=='pending-unknown':
            snap(None);checks['unknown_locked']=button.is_disabled() and calls(1)
            finish(0,{'success':True,'following':True});checks['unknown_stays_locked']=button.is_disabled() and state(False) and calls(1)
            snap(True);checks['verified_refresh_unlocks']=not button.is_disabled() and state(True)
           elif scenario=='second-failure':
            finish(0,{'success':True,'following':True});checks['first_canonical']=state(True) and not button.is_disabled()
            # Server prop remained the pre-ack value. A failed second intent
            # with no changed snapshot must not erase the first receipt.
            activate();checks['second_intent']=calls(2) and page.evaluate('window.__followFixture.calls[1].desired') is False
            finish(1,{'success':False});checks['prior_receipt_retained']=state(True) and feedback() and page.evaluate('window.__followFixture.refreshes')==1
           else:
            snap(not was_following)
            checks['same_viewer_pending_preserved']=button.is_disabled() and calls(1)
            button.evaluate('e=>e.click()');checks['no_duplicate']=calls(1)
            if scenario=='failure':
             finish(0,{'success':False});checks['failure_latest_snapshot']=state(True) and feedback() and not button.is_disabled()
             checks['no_false_refresh']=page.evaluate('window.__followFixture.refreshes===0&&window.__followFixture.toasts.length===0')
            else:
             snap(was_following);checks['older_snapshot_pending']=button.is_disabled()
             finish(0,{'success':True,'following':not was_following})
             checks['canonical_receipt']=state(not was_following) and not button.is_disabled() and page.evaluate('window.__followFixture.refreshes===1&&window.__followFixture.toasts.length===1')
             snap(not was_following);checks['matching_snapshot']=state(not was_following);snap(was_following);checks['later_changed_snapshot']=state(was_following)
          checks['reflow']=page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
          checks['no_external_or_mutation']=not blocked;checks['no_page_errors']=not errors
          row={'lang':lang,'width':width,'scenario':scenario,'checks':checks,'errors':errors,'blocked':blocked,'pass':all(checks.values())}
         except Exception as e:row={'lang':lang,'width':width,'scenario':scenario,'checks':checks,'error':str(e),'errors':errors,'blocked':blocked,'pass':False}
         finally:ctx.close()
         results.append(row);print(json.dumps(row),flush=True)
      print(json.dumps({'count':len(results),'passed':sum(r['pass'] for r in results)}),flush=True)
      if not all(r['pass'] for r in results):raise AssertionError('Follow profile refresh ordering fixture failed')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
