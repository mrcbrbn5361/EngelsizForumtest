"""Actual auth pages with synthetic known/unknown error strings and objects.
No real accounts, credentials, email, provider, or non-loopback requests.
"""
import json,os,shutil,socket,subprocess,tempfile,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix="ef-registration-focus-") as work:
  p=Path(work);(p/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
  shutil.copyfile(ROOT/'postcss.config.mjs',p/'postcss.config.mjs')
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  aliases=[{"find":"next/navigation","replacement":str(p/'router.ts')},{"find":"next/link","replacement":str(p/'link.tsx')},{"find":"@/lib/supabase","replacement":str(p/'sdk.ts')},{"find":"@/components/providers/auth-provider","replacement":str(p/'auth.ts')},{"find":"@","replacement":str(ROOT)}]
  (p/'vite.config.mts').write_text(f"""import {{defineConfig}} from 'vite';export default defineConfig({{oxc:{{jsx:{{runtime:'automatic'}}}},resolve:{{alias:{json.dumps(aliases)},dedupe:['react','react-dom']}},server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:{json.dumps([str(ROOT),str((ROOT/'node_modules').resolve()),work])}}}}}}});""")
  (p/'router.ts').write_text("const params=new URLSearchParams(location.search),router={replace(path:string){(window as any).fixture.redirect(path)}};export const useRouter=()=>router;export const useSearchParams=()=>params;")
  (p/'link.tsx').write_text("import React from 'react';export default function Link({href,children,prefetch,...rest}:any){return <a href={typeof href==='string'?href:href.pathname} {...rest}>{children}</a>}")
  (p/'auth.ts').write_text("export function useAuth(){return {user:null,loading:false,readOnly:new URLSearchParams(location.search).has('preview')};}")
  (p/'sdk.ts').write_text("""const q=new URLSearchParams(location.search),known=q.has('known'),marker='PRIVATE_SYNTHETIC_PROVIDER_DETAIL';
const failure=known?{message:'Too many requests'}:{details:[{synthetic:marker}]};
export const supabase={auth:{
 signUp:async()=>({error:failure,data:{user:null,session:null}}),
 signInWithPassword:async()=>({error:q.get('scenario')==='resend'?{code:'email_not_confirmed',message:'Email not confirmed'}:failure}),
 resend:async()=>({error:failure}),
 signInWithOAuth:async()=>({error:failure}),
 resetPasswordForEmail:async()=>({error:failure}),
 onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),
 getSession:async()=>({data:{session:null}}),
 exchangeCodeForSession:async()=>{if(q.get('scenario')==='callback-exception')throw failure;return {error:failure};}
}};
(window as any).fixture={redirect:()=>{}};""")
  (p/'index.html').write_text('<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'main.tsx').write_text(f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import Register from {json.dumps(str(ROOT/'app/register/page.tsx'))};import Login from {json.dumps(str(ROOT/'app/login/page.tsx'))};import Forgot from {json.dumps(str(ROOT/'app/auth/forgot-password/page.tsx'))};import Callback from {json.dumps(str(ROOT/'app/auth/callback/page.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/auth.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/auth.json'))};import {json.dumps(str(ROOT/'app/globals.css'))};
const q=new URLSearchParams(location.search),locale=q.get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
function Fixture(){{const [mounted,setMounted]=useState(true);return <main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}>{{mounted?(q.get('scenario')==='forgot'?<Forgot/>:q.get('scenario')?.startsWith('callback')?<Callback/>:q.get('scenario')==='signup'?<Register/>:<Login/>):<p id="unmounted">Synthetic other page</p>}}<button id="navigate-away" type="button" onClick={{()=>setMounted(false)}}>Synthetic other page</button></main>}}
createRoot(document.getElementById('root')!).render(<NextIntlClientProvider locale={{locale}} messages={{{{auth:locale==='en'?en:tr}}}} timeZone="UTC"><Fixture/></NextIntlClientProvider>);""")
  env={"PATH":os.environ["PATH"],"HOME":work,"CI":"1","NODE_ENV":"development"}
  with open(p/'vite.log','w') as log:
   server=subprocess.Popen([str(ROOT/'node_modules/.bin/vite'),'--config',str(p/'vite.config.mts')],cwd=p,env=env,stdout=log,stderr=subprocess.STDOUT)
   try:
    for _ in range(60):
     try:urllib.request.urlopen(origin,timeout=1).close();break
     except Exception:
      if server.poll() is not None:raise RuntimeError((p/'vite.log').read_text())
      time.sleep(.5)
    else:raise RuntimeError('fixture unavailable')
    with sync_playwright() as pw:
     browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
     results=[]
     try:
      for lang in os.environ.get('AUTH_FIXTURE_LANGS','tr,en').split(','):
       for width in map(int,os.environ.get('AUTH_FIXTURE_WIDTHS','320,1366').split(',')):
        for scenario in ('signup','login','resend','oauth','forgot','callback','callback-exchange','callback-exception'):
         if os.environ.get('AUTH_FIXTURE_SCENARIOS') and scenario not in os.environ['AUTH_FIXTURE_SCENARIOS'].split(','):continue
         translations=json.loads((ROOT/f'messages/{lang}/auth.json').read_text())
         for known in (False,True):
          ctx=browser.new_context(viewport={'width':width,'height':800})
          ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
          page=ctx.new_page();errors=[];console_canary=[]
          page.on('pageerror',lambda error:errors.append(True))
          def inspect_console(message):
           for arg in message.args:
            try:
             if 'PRIVATE_SYNTHETIC_PROVIDER_DETAIL' in json.dumps(arg.json_value()):console_canary.append(True)
            except Exception:pass
          page.on('console',inspect_console)
          try:
           suffix='&error_description='+('Too%20many%20requests' if known else 'PRIVATE_SYNTHETIC_PROVIDER_DETAIL') if scenario=='callback' else '&code=synthetic-code&type=recovery' if scenario.startswith('callback-') else ''
           page.goto(origin+'/?lang='+lang+'&scenario='+scenario+('&known' if known else '')+suffix)
           if scenario=='signup':
            page.locator('#reg-username').fill('synthetic_user');page.locator('#reg-email').fill('synthetic@example.invalid');page.locator('#reg-password').fill('Synthetic-only-7!');page.locator('#terms').check();page.locator('form button[type=submit]').click()
            feedback=page.locator('#register-error');key=('register','failureDefault')
           elif scenario in ('login','resend','oauth'):
            if scenario=='oauth':
             page.get_by_role('button',name=translations['login']['google']).click();feedback=page.locator('#login-error');key=('login','googleFailureDefault')
            else:
             page.locator('#login-email').fill('synthetic@example.invalid');page.locator('#login-password').fill('Synthetic-only-7!');page.locator('form button[type=submit]').click()
             if scenario=='resend':
              notice=page.locator("section[aria-labelledby='verify-email-title']");notice.get_by_role('button').click();feedback=notice.locator('[role=alert]');key=('verifyEmail','resendFailureDefault')
             else:feedback=page.locator('#login-error');key=('login','failureDefault')
           elif scenario=='forgot':
            page.locator('#reset-email').fill('synthetic@example.invalid');page.locator('form button[type=submit]').click();feedback=page.locator('#status-message');key=('forgotPassword','failureDefault')
           else:
            feedback=page.locator('[role=status] h1');key=('callback','loginFailedDefault')
           feedback.wait_for()
           expected=translations['errors']['rateLimit'] if known else translations[key[0]][key[1]]
           if scenario.startswith('callback-'):
            expected=translations['callback']['crossDeviceRecoveryError'];feedback.filter(has_text=expected).wait_for()
           page.wait_for_timeout(100)
           ok=expected in feedback.inner_text() and 'PRIVATE_SYNTHETIC_PROVIDER_DETAIL' not in page.locator('body').inner_text() and not errors and not console_canary
           row={'lang':lang,'width':width,'scenario':scenario,'known':known,'pass':ok,'console_canary':bool(console_canary)}
           results.append(row);print(json.dumps(row),flush=True)
          finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Unsafe or unexpected authentication feedback')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
