"""Actual RegisterPage, LoginPage and VerifyEmailNotice with deferred fake SDK.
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
  (p/'sdk.ts').write_text("""let signUp:any,signIn:any,resend:any;const redirects:string[]=[],calls={signup:0,signin:0,resend:0};
export const supabase={auth:{
 signUp:(_unused:any)=>{calls.signup++;return new Promise(resolve=>{signUp=resolve;});},
 signInWithPassword:(_unused:any)=>{calls.signin++;return new Promise(resolve=>{signIn=resolve;});},
 resend:(_unused:any)=>{calls.resend++;return new Promise(resolve=>{resend=resolve;});},
 signInWithOAuth:async()=>{throw Error('Unexpected synthetic action')}
}};
(window as any).fixture={state:()=>({calls,redirects:[...redirects],pendingSignUp:!!signUp,pendingSignIn:!!signIn,pendingResend:!!resend}),
 finishSignUp:(mode:string)=>{const f=signUp;signUp=null;f(mode==='error'?{error:{code:'email_address_invalid',message:'invalid email'},data:{user:null,session:null}}:{error:null,data:{user:{id:'synthetic-actor'},session:mode==='session'?{user:{id:'synthetic-actor'}}:null}});},
 finishSignIn:()=>{const f=signIn;signIn=null;f({error:{code:'email_not_confirmed',message:'Email not confirmed'}});},
 finishResend:(success:boolean)=>{const f=resend;resend=null;f({error:success?null:{code:'over_email_send_rate_limit',message:'too many requests'}});},
 redirect:(path:string)=>redirects.push(path)};""")
  (p/'index.html').write_text('<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  (p/'main.tsx').write_text(f"""import React,{{useState}} from 'react';import {{createRoot}} from 'react-dom/client';import {{NextIntlClientProvider}} from 'next-intl';import Register from {json.dumps(str(ROOT/'app/register/page.tsx'))};import Login from {json.dumps(str(ROOT/'app/login/page.tsx'))};import en from {json.dumps(str(ROOT/'messages/en/auth.json'))};import tr from {json.dumps(str(ROOT/'messages/tr/auth.json'))};import {json.dumps(str(ROOT/'app/globals.css'))};
const q=new URLSearchParams(location.search),locale=q.get('lang')==='en'?'en':'tr';document.documentElement.lang=locale;
function Fixture(){{const [mounted,setMounted]=useState(true);return <main id="main-content" style={{{{padding:'12px',maxWidth:'1200px',margin:'auto'}}}}>{{mounted?(q.has('login')?<Login/>:<Register/>):<p id="unmounted">Synthetic other page</p>}}<button id="navigate-away" type="button" onClick={{()=>setMounted(false)}}>Synthetic other page</button></main>}}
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
      for lang in ('tr','en'):
       for width in (320,1366):
        for scenario in ('signup-pending','signup-error','signup-moved','signup-error-moved','signup-unmounted','signup-session','signup-validation','signup-preview','resend-success','resend-error','resend-moved'):
         ctx=browser.new_context(viewport={'width':width,'height':800})
         ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
         page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
         try:
          login=scenario.startswith('resend-')
          page.goto(origin+'/?lang='+lang+('&login' if login else '')+('&preview' if scenario=='signup-preview' else '')+'&returnTo=%2Fdiscussions%2Fnew%3Fkategori%3Dsynthetic')
          focused=lambda el:el.evaluate("e=>e===document.activeElement")
          notice=page.locator("section[aria-labelledby='verify-email-title']")
          if login:
           page.locator('#login-email').fill('synthetic@example.invalid');page.locator('#login-password').fill('Synthetic-only-7!')
           page.locator('form button[type=submit]').focus();page.keyboard.press('Enter');page.wait_for_function('fixture.state().pendingSignIn')
           page.evaluate('fixture.finishSignIn()');notice.wait_for();resend=notice.get_by_role('button')
           resend.focus();page.keyboard.press('Enter');page.wait_for_function('fixture.state().pendingResend')
           outside=page.locator("a[href^='/register']").first
           if scenario=='resend-moved':outside.focus()
           page.evaluate('fixture.finishResend(false)' if scenario=='resend-error' else 'fixture.finishResend(true)')
           feedback=notice.locator('[role=alert]' if scenario=='resend-error' else '[role=status]');feedback.wait_for();page.wait_for_timeout(70)
           ok=focused(outside) and not focused(feedback) if scenario=='resend-moved' else focused(feedback)
           if scenario=='resend-error':ok=ok and resend.is_enabled()
           else:ok=ok and resend.is_disabled()
           ok=ok and page.evaluate('fixture.state().calls.resend===1')
          else:
           page.locator('#reg-username').fill('Synthetic_Upper' if scenario=='signup-validation' else 'synthetic_user')
           page.locator('#reg-email').fill('synthetic@example.invalid');page.locator('#reg-password').fill('Synthetic-only-7!');page.locator('#terms').check()
           submit=page.locator('form button[type=submit]')
           outside=page.locator("a[href^='/login']").first
           if scenario=='signup-preview':
            ok=submit.is_disabled() and page.evaluate('fixture.state().calls.signup===0')
           else:
            submit.focus();page.keyboard.press('Enter')
            if scenario=='signup-validation':
             feedback=page.locator('#register-error');feedback.wait_for();page.wait_for_timeout(50)
             ok=focused(feedback) and page.evaluate('fixture.state().calls.signup===0')
            else:
             page.wait_for_function('fixture.state().pendingSignUp')
             if scenario.endswith('-moved'):outside.focus()
             if scenario=='signup-unmounted':page.locator('#navigate-away').click();page.locator('#unmounted').wait_for()
             mode='session' if scenario in ('signup-unmounted','signup-session') else 'error' if scenario in ('signup-error','signup-error-moved') else 'pending'
             page.evaluate('mode=>fixture.finishSignUp(mode)',mode)
             if scenario=='signup-unmounted':page.wait_for_timeout(100);ok=page.evaluate('fixture.state().redirects.length===0')
             elif scenario=='signup-session':
              page.wait_for_function('fixture.state().redirects.length>0')
              ok=page.evaluate("fixture.state().redirects.length===1&&fixture.state().redirects[0]==='/discussions/new?kategori=synthetic'")
             else:
              feedback=page.locator('#register-error') if mode=='error' else notice
              feedback.wait_for();page.wait_for_timeout(70)
              ok=(focused(outside) and not focused(feedback)) if scenario.endswith('-moved') else focused(feedback)
              if mode=='pending':
               ok=ok and notice.get_by_role('button').is_disabled() and 'synthetic@example.invalid' in notice.inner_text() and not page.locator('#reg-password').count()
              else:ok=ok and page.locator('#reg-password').input_value()=='Synthetic-only-7!'
              ok=ok and 'Synthetic-only-7!' not in feedback.inner_text()
          assert not errors,errors
          state=page.evaluate("({tag:document.activeElement.tagName,id:document.activeElement.id,role:document.activeElement.getAttribute('role')})")
          row={'lang':lang,'width':width,'scenario':scenario,'pass':ok,'focus':state};results.append(row);print(json.dumps(row),flush=True)
         finally:ctx.close()
      print(json.dumps({'count':len(results),'passed':sum(x['pass'] for x in results)}))
      if not all(x['pass'] for x in results):raise AssertionError('Registration or verification feedback lost orientation')
     finally:browser.close()
   finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
