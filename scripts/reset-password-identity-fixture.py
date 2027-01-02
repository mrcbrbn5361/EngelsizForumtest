"""Actual reset password page, synthetic SDK session and deferred responses only.
No real accounts, tokens, password requests or non-loopback requests.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-reset-identity-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":"next/link","replacement":str(p/'link.tsx')},{"find":"next/navigation","replacement":str(p/'router.ts')},{"find":"@/lib/supabase","replacement":str(p/'auth.ts')},{"find":"@/components/providers/auth-provider","replacement":str(p/'provider.ts')},{"find":"@","replacement":str(ROOT)}]
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,...rest}:any){return <a href={href} {...rest}>{children}</a>}")
  (p/'router.ts').write_text("const router={replace(path:string){(window as any).fixture.redirect(path);}};export function useRouter(){return router;}")
  (p/'provider.ts').write_text("export function useAuth(){return {readOnly:new URLSearchParams(location.search).has('preview')};}")
  (p/'auth.ts').write_text("""const w=window as any;let current:number|null=null,listener:any=null;
const calls={sessions:0,checks:0,updates:[] as (number|null)[],signouts:[] as (number|null)[],redirects:[] as string[]};
const id=(n:number)=>'synthetic-actor-'+n, user=(n:number|null)=>n===null?null:{id:id(n)},session=(n:number|null)=>n===null?null:{user:user(n)};
let deferredInitial:any,check:any,update:any,signout:any;
const emit=(n:number|null,event?:string)=>{current=n;listener?.(event|| (n===null?'SIGNED_OUT':'SIGNED_IN'),session(n));};
export const supabase={auth:{
 onAuthStateChange:(cb:any)=>{listener=cb;return {data:{subscription:{unsubscribe(){listener=null;}}}};},
 getSession:()=>{calls.sessions++;return new Promise(resolve=>{deferredInitial=resolve;});},
 getUser:()=>{calls.checks++;return new Promise(resolve=>{check=resolve;});},
 updateUser:(_unused:any)=>{calls.updates.push(current);return new Promise(resolve=>{update=resolve;});},
 signOut:()=>{calls.signouts.push(current);return new Promise(resolve=>{signout=resolve;});}
}};
w.fixture={state:()=>({...calls,current,readyCheck:!!check,readyUpdate:!!update,readySignout:!!signout}),
 initial:(n:number|null)=>{const f=deferredInitial;deferredInitial=null;current=n;f({data:{session:session(n)},error:null});},
 staleInitial:(n:number|null)=>{const f=deferredInitial;deferredInitial=null;f({data:{session:session(n)},error:null});},
 event:emit,check:(n:number|null,error=false)=>{const f=check;check=null;f({data:{user:user(n)},error:error?{code:'session_not_found'}:null});},
 update:(n:number|null,error=false)=>{const f=update;update=null;f({data:{user:user(n)},error:error?{code:'session_not_found'}:null});},
 finishSignout:(error=false)=>{const f=signout;signout=null;if(!error)emit(null,'SIGNED_OUT');f({error:error?{code:'session_not_found'}:null});},
 redirect:(path:string)=>calls.redirects.push(path)};""")
  (p/'index.html').write_text('<!DOCTYPE html><html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'main.tsx').write_text(f"""import React from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';
import Reset from {json.dumps(str(ROOT/'app/auth/reset-password/page.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/auth.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/auth.json'))};
const locale=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{auth:locale==='en'?en:tr}}}} timeZone="UTC"><Reset/></NextIntlClientProvider>);""")
  env={"PATH":os.environ["PATH"],"HOME":work,"CI":"1","NODE_ENV":"development"}
  with open(p/'vite.log','w') as log:
   server=subprocess.Popen([str(ROOT/'node_modules/.bin/vite'),'--config',str(p/'vite.config.mts')],cwd=p,env=env,stdout=log,stderr=subprocess.STDOUT)
   try:
    for _ in range(60):
     try:urllib.request.urlopen(origin,timeout=1).close();break
     except Exception:
      if server.poll() is not None:raise RuntimeError((p/'vite.log').read_text())
      time.sleep(.5)
    else:raise RuntimeError("Fixture server unavailable")
    with sync_playwright() as pw:
     browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
     results=[]
     try:
      for lang in ('tr','en'):
       for width in (320,1366):
        for scenario in (('success','preview','signout-error','same-actor','wrong-verified','during-signout','postcheck-switch','recovery-event') if '--compat-only' in sys.argv else ('draft-signed-out','draft-switch','stale-initial','during-check','during-update','wrong-receipt')):
         ctx=browser.new_context(viewport={'width':width,'height':768})
         ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
         page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
         try:
          page.goto(origin+'/?lang='+lang+('&preview' if scenario=='preview' else ''))
          page.wait_for_function('fixture.state().sessions===1')
          form=page.locator('form');fields=page.locator('form input');submit=page.locator('form button[type=submit]')
          if scenario=='stale-initial':
           page.evaluate("fixture.event(null,'SIGNED_OUT');fixture.staleInitial(1)")
           page.wait_for_timeout(100);ok=form.count()==0
          else:
           if scenario=='recovery-event':
            page.evaluate("fixture.event(1,'PASSWORD_RECOVERY');fixture.staleInitial(2)")
           else:page.evaluate('fixture.initial(1)')
           form.wait_for()
           fields.nth(0).fill('Synthetic-only-7!');fields.nth(1).fill('Synthetic-only-7!')
           if scenario in ('draft-signed-out','draft-switch'):
            page.evaluate("fixture.event(null)" if scenario=='draft-signed-out' else "fixture.event(2)")
            page.wait_for_timeout(100);ok=form.count()==0
            if form.count() and submit.is_enabled():submit.click()
            page.wait_for_timeout(50);ok=ok and not page.evaluate('fixture.state().updates.length')
           elif scenario=='preview':
            ok=submit.is_disabled() and not page.evaluate('fixture.state().updates.length')
           else:
            if scenario=='same-actor':page.evaluate("fixture.event(1,'TOKEN_REFRESHED')")
            submit.click()
            page.wait_for_function('fixture.state().readyCheck||fixture.state().readyUpdate')
            if scenario in ('during-check','wrong-verified'):
             if scenario=='during-check':page.evaluate('fixture.event(2)')
             if page.evaluate('fixture.state().readyCheck'):page.evaluate('fixture.check(2)' if scenario=='wrong-verified' else 'fixture.check(1)')
             page.wait_for_timeout(100);ok=not page.evaluate('fixture.state().updates.length') and not form.count()
            else:
             if page.evaluate('fixture.state().readyCheck'):page.evaluate('fixture.check(1)')
             page.wait_for_function('fixture.state().readyUpdate')
             if scenario=='during-update':page.evaluate('fixture.event(2)')
             page.evaluate('fixture.update(2)' if scenario=='wrong-receipt' else 'fixture.update(1)')
             page.wait_for_timeout(150)
             if scenario in ('during-update','wrong-receipt'):
              ok=not page.evaluate('fixture.state().signouts.length||fixture.state().redirects.length')
             else:
              if scenario=='postcheck-switch':page.evaluate('fixture.event(2)')
              if page.evaluate('fixture.state().readyCheck'):page.evaluate('fixture.check(1)')
              if scenario=='postcheck-switch':
               page.wait_for_timeout(100);ok=not page.evaluate('fixture.state().signouts.length||fixture.state().redirects.length')
              else:
               page.wait_for_function('fixture.state().readySignout')
               if scenario=='during-signout':page.evaluate('fixture.event(2)')
               page.evaluate('fixture.finishSignout(true)' if scenario=='signout-error' else 'fixture.finishSignout()')
               page.wait_for_timeout(100)
               state=page.evaluate('fixture.state()')
               ok=state['updates']==[1] and state['signouts']==[1] and (not state['redirects'] if scenario in ('signout-error','during-signout') else state['redirects']==['/login?success=password-reset'])
          assert not errors,errors
          row={'locale':lang,'width':width,'scenario':scenario,'pass':ok};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Reset context boundary failed')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
