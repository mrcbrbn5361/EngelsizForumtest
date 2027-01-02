"""Proposed actual UserManagementView/native nested dialog regression.
Local synthetic staff/member only, all mutation handlers are traps; never confirm.
Not executed during recovery (project packages and Chromium binary unavailable).
"""
import json,os,re,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):(root/name).write_text(text,encoding='utf-8')
def main():
 with tempfile.TemporaryDirectory(prefix='ef-nested-modal-recovery-', dir=ROOT/'_qa_tmp') as work:
  p=Path(work);shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{'find':name,'replacement':(p/file).as_posix()} for name,file in [('next/link','link.tsx'),('next/navigation','nav.ts'),('@/components/providers/auth-provider','auth.ts'),('@/components/ui/user-avatar','avatar.tsx'),('@/app/admin/actions','actions.ts')]]
  aliases.append({'find':'@','replacement':ROOT.as_posix()})
  config={'oxc':{'jsx':{'runtime':'automatic'}},'resolve':{'alias':aliases,'dedupe':['react','react-dom']},'server':{'host':'127.0.0.1','port':port,'strictPort':True,'fs':{'allow':[ROOT.as_posix(),str((ROOT/'node_modules').resolve()),work]}}}
  write(p,'vite.config.mts',"import {defineConfig} from 'vite';export default defineConfig("+json.dumps(config)+");")
  write(p,'link.tsx',"import React from 'react';export default function Link({href,children,...props}:any){return <a href={typeof href==='string'?href:href.pathname} {...props}>{children}</a>}")
  write(p,'nav.ts',"const router={refresh:()=>{}};export const useRouter=()=>router;")
  write(p,'avatar.tsx',"export function UserAvatar(){return <span aria-hidden='true'/>}")
  write(p,'auth.ts',"""import {useSyncExternalStore} from 'react';
const listeners=new Set<()=>void>();
let current={user:{id:'synthetic-staff'},loading:false,readOnly:false};
(window as any).__syntheticActorSwitch=()=>{current={...current,user:{id:'synthetic-different'}};listeners.forEach(fn=>fn())};
export const useAuth=()=>useSyncExternalStore(fn=>{listeners.add(fn);return ()=>listeners.delete(fn)},()=>current,()=>current);""")
  write(p,'actions.ts',"""const member={id:'synthetic-member',username:'synthetic_member',full_name:'Synthetic member',avatar_url:null,role:'user',account_status:'active',is_verified:false,level:1,xp:0,reputation_points:10};
const state={reads:0,mutations:0};(window as any).__syntheticActions=state;
export const listMemberDashboardAction=async(actor:string)=>{if(actor!=='synthetic-staff')throw Error('Synthetic actor mismatch');state.reads++;return {ok:true,members:[member],badges:[],awards:[],count:1}};
const deny=()=>{state.mutations++;throw Error('Forbidden synthetic mutation; cancel only')};
export const updateMemberAction=deny;export const createBadgeAction=deny;export const setBadgeAwardAction=deny;""")
  write(p,'main.tsx',f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import {{UserManagementView}} from {json.dumps((ROOT/'components/admin/user-management.tsx').as_posix())};import {json.dumps((ROOT/'app/globals.css').as_posix())};import {json.dumps((ROOT/'app/admin/staff-workspace.css').as_posix())};
const q=new URLSearchParams(location.search),locale=q.get('lang')==='en'?'en':'tr',preset=q.get('preset');document.documentElement.lang=locale;
if(preset==='auto')document.body.style.setProperty('overflow','auto');
if(preset==='mixed'){{document.body.style.setProperty('overflow-x','scroll','important');document.body.style.setProperty('overflow-y','auto');}}
document.body.style.setProperty('color','rgb(210, 211, 212)');
const read=()=>['overflow-x','overflow-y'].map(k=>[document.body.style.getPropertyValue(k),document.body.style.getPropertyPriority(k)]);
(window as any).__overflowBefore=read();(window as any).__overflowAxes=read;
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{}}}} timeZone="UTC"><main id="main-content" className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4"><UserManagementView expectedStaffId="synthetic-staff" readOnly={{false}}/><div aria-hidden="true" style={{{{height:1300}}}}/></main></NextIntlClientProvider>);""")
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
     print('Chromium ready; running 36 synthetic scenarios',flush=True)
     results=[]
     try:
      for lang in ('tr','en'):
       for width in (320,1366):
        for preset in ('default','auto','mixed'):
         for scenario in ('cancel','escape','actor-switch'):
          print(f'Case {lang}/{width}/{preset}/{scenario}',flush=True)
          ctx=browser.new_context(viewport={'width':width,'height':850},service_workers='block');page=ctx.new_page();errors=[];blocked=[]
          page.on('pageerror',lambda e:errors.append(str(e)))
          def guard(route):
           if not route.request.url.startswith(origin+'/') or route.request.method not in ('GET','HEAD','OPTIONS'):
            blocked.append(route.request.url);return route.abort()
           return route.continue_()
          ctx.route('**/*',guard)
          checks={}
          try:
           page.goto(origin+'/?lang='+lang+'&preset='+preset,wait_until='domcontentloaded')
           opener=page.get_by_role('button',name='Üyeyi yönet' if lang=='tr' else 'Manage member',exact=True);opener.wait_for()
           initial=page.evaluate('window.__overflowBefore')
           def locked():return page.evaluate("window.__overflowAxes().every(([v])=>v==='hidden')")
           def restored():return page.evaluate('JSON.stringify(window.__overflowAxes())===JSON.stringify(window.__overflowBefore)')
           opener.focus();page.keyboard.press('Enter')
           outer=page.locator('dialog.ef-admin-modal[open]');outer.wait_for()
           checks['outer_lock']=locked()
           verify=outer.get_by_role('button',name=re.compile(r'^(Doğrula|Verify member)$'));verify.focus();page.keyboard.press('Enter')
           inner=page.locator('dialog.ef-confirm-modal[open]');inner.wait_for()
           checks['both_modals_locked']=locked() and page.locator('dialog[open]').count()==2
           checks['nested_focus_inside']=inner.evaluate('e=>e.contains(document.activeElement)')
           if scenario=='actor-switch':
            page.evaluate('window.__syntheticActorSwitch()')
            page.wait_for_function("document.querySelectorAll('dialog[open]').length===0")
            checks['revoked_workspace_hidden']=opener.count()==0
           else:
            if scenario=='escape':page.keyboard.press('Escape')
            else:inner.get_by_role('button',name='İptal' if lang=='tr' else 'Cancel',exact=True).click()
            inner.wait_for(state='detached')
            checks['outer_still_open_locked']=outer.count()==1 and locked()
            checks['nested_focus_restore']=verify.evaluate('e=>e===document.activeElement')
            if scenario=='escape':page.keyboard.press('Escape')
            else:outer.get_by_role('button',name='Kapat' if lang=='tr' else 'Close',exact=True).click()
            outer.wait_for(state='detached')
            checks['outer_focus_restore']=opener.evaluate('e=>e===document.activeElement')
           page.wait_for_timeout(100)
           checks['last_release_restores_exact_axes']=restored()
           checks['unrelated_style_preserved']=page.evaluate("document.body.style.getPropertyValue('color')==='rgb(210, 211, 212)'")
           checks['no_mutation']=page.evaluate('window.__syntheticActions.mutations===0')
           checks['no_external_request']=not blocked;checks['no_page_errors']=not errors
           row={'lang':lang,'width':width,'preset':preset,'scenario':scenario,'initial':initial,'final':page.evaluate('window.__overflowAxes()'),'checks':checks,'errors':errors,'blocked':blocked,'pass':all(checks.values())}
          except Exception as e:row={'lang':lang,'width':width,'preset':preset,'scenario':scenario,'checks':checks,'error':str(e),'errors':errors,'blocked':blocked,'pass':False}
          finally:ctx.close()
          results.append(row);print(json.dumps(row),flush=True)
      print(json.dumps({'count':len(results),'passed':sum(r['pass'] for r in results)}),flush=True)
      if not all(r['pass'] for r in results):raise AssertionError('Nested modal scroll ownership failed')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
