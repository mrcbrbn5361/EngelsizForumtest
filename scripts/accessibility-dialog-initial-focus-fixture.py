"""Isolated real Chromium test of the actual AccessibilityMenu and ModalSurface.
Requires installed project dependencies and Python Playwright/Chromium; never
loads real application auth, database, storage or external network.
"""
import json, os, shutil, socket, subprocess, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
def write(root,name,text):
    (root/name).write_text(text,encoding="utf-8")

def main():
    with tempfile.TemporaryDirectory(prefix="ef-a11y-focus-") as work:
        path=Path(work)
        (path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"
        root=json.dumps(str(ROOT))
        write(path,"vite.config.mts",f"""
import {{defineConfig}} from 'vite';
const root={root};
export default defineConfig({{
  oxc:{{jsx:{{runtime:'automatic'}}}},
  resolve:{{alias:[
    {{find:'@/components/providers/accessibility-provider',replacement:{json.dumps(str(path/"prefs.tsx"))}}},
    {{find:'next/link',replacement:{json.dumps(str(path/"link.tsx"))}}},
    {{find:'@',replacement:root}}
  ],dedupe:['react','react-dom']}},
  server:{{host:'127.0.0.1',port:{port},strictPort:true,fs:{{allow:[root,{json.dumps(str((ROOT/"node_modules").resolve()))},{json.dumps(str(path))}]}}}}
}});
""")
        write(path,"postcss.config.mjs",(ROOT/"postcss.config.mjs").read_text())
        write(path,"index.html",'<!doctype html><html data-theme="dark" data-font-size="xl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
        write(path,"link.tsx","""import React from 'react';
export default function Link({href,children,...rest}:any){return <a href={href} {...rest} onClick={e=>{e.preventDefault();rest.onClick?.(e);}}>{children}</a>;}
""")
        write(path,"prefs.tsx","""import {createContext,useContext,useState} from 'react';
const defaults={theme:'dark',fontSize:'xl',highContrast:true,dyslexicFont:false,readingFont:'default',readingRuler:false,largeCursor:false,audioGuide:false,reducedMotion:true,visualAlerts:false,bionicReading:false,focusMode:false,colorBlindness:'none'};
const Context=createContext<any>(null);
export function FixturePreferences({children}:any){const [prefs,setPrefs]=useState(defaults);
 return <Context.Provider value={{...prefs,syncStatus:'device',retrySync(){},triggerVisualAlert(){},updateSettings(patch:any){setPrefs(prev=>({...prev,...patch}));},resetSettings(){document.documentElement.dataset.resetCount=String(Number(document.documentElement.dataset.resetCount||0)+1);setPrefs({...defaults,fontSize:'md',highContrast:false});}}}>{children}</Context.Provider>}
export function useAccessibility(){return useContext(Context);}
""")
        write(path,"main.tsx",f"""import React,{{useState}} from 'react';
import {{createRoot}} from 'react-dom/client';
import {{NextIntlClientProvider}} from 'next-intl';
import {{AccessibilityMenu}} from {json.dumps(str(ROOT/"components/accessibility/accessibility-menu.tsx"))};
import en from {json.dumps(str(ROOT/"messages/en/a11y.json"))};
import tr from {json.dumps(str(ROOT/"messages/tr/a11y.json"))};
import {{FixturePreferences}} from './prefs';
import {json.dumps(str(ROOT/"app/globals.css"))};
const locale=new URLSearchParams(location.search).get('locale')==='en'?'en':'tr';
document.documentElement.lang=locale;document.documentElement.dataset.resetCount='0';
function App(){{const [open,setOpen]=useState(false);return <FixturePreferences><NextIntlClientProvider locale={{locale}} messages={{{{a11y:locale==='en'?en:tr}}}} timeZone="UTC">
 <button id="trigger" type="button" aria-expanded={{open}} aria-controls="accessibility-menu-panel" onClick={{()=>setOpen(true)}}>Open accessibility settings</button>
 <AccessibilityMenu isOpen={{open}} onClose={{()=>setOpen(false)}}/>
 </NextIntlClientProvider></FixturePreferences>}}
createRoot(document.getElementById('root')!).render(<App/>);
""")
        env={"PATH":os.environ["PATH"],"HOME":work,"CI":"1","NODE_ENV":"development"}
        with open(path/"vite.log","w") as log:
            server=subprocess.Popen([str(ROOT/"node_modules/.bin/vite"),"--config",str(path/"vite.config.mts")],cwd=path,env=env,stdout=log,stderr=subprocess.STDOUT)
            try:
                import urllib.request
                for _ in range(60):
                    try:
                        urllib.request.urlopen(origin,timeout=1).close()
                        break
                    except Exception:
                        if server.poll() is not None: raise RuntimeError((path/"vite.log").read_text())
                        time.sleep(.5)
                else:raise RuntimeError("Fixture server failed to start")
                with sync_playwright() as playwright:
                    browser=playwright.chromium.launch(headless=True,executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
                    try:
                        results=[];failures=[]
                        for locale in ("tr","en"):
                            for width,height in ((320,640),(390,850),(667,375),(1366,768)):
                                context=browser.new_context(viewport={"width":width,"height":height})
                                context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                                page=context.new_page();errors=[]
                                page.on("pageerror",lambda err:errors.append(str(err)))
                                try:
                                    page.goto(origin+"/?locale="+locale,wait_until="domcontentloaded")
                                    trigger=page.locator("#trigger");trigger.focus();page.keyboard.press("Enter")
                                    dialog=page.locator("#accessibility-menu-panel");dialog.wait_for(state="visible")
                                    reset=dialog.locator(".ef-a11y-menu-actions button").first
                                    close=dialog.locator(".ef-a11y-menu-actions button").last
                                    footer=dialog.locator(".ef-a11y-menu-footer a")
                                    initial=page.evaluate("document.activeElement.getAttribute('aria-label')")
                                    safe=close.evaluate("e=>e===document.activeElement")
                                    page.keyboard.press("Enter")
                                    page.wait_for_timeout(70)
                                    after=page.locator("html").get_attribute("data-reset-count")
                                    hidden=not dialog.is_visible()
                                    results.append({"locale":locale,"viewport":[width,height],"initial":initial,"closeFocused":safe,"resetCount":after,"enterClosed":hidden})
                                    if not safe or after!="0" or not hidden:
                                        failures.append(results[-1]);continue
                                    assert trigger.evaluate("e=>e===document.activeElement")
                                    page.keyboard.press("Enter");dialog.wait_for(state="visible")
                                    # The original tab order remains; Reset is reachable intentionally.
                                    page.keyboard.press("Shift+Tab");assert reset.evaluate("e=>e===document.activeElement")
                                    page.keyboard.press("Shift+Tab");assert footer.evaluate("e=>e===document.activeElement")
                                    page.keyboard.press("Tab");assert reset.evaluate("e=>e===document.activeElement")
                                    box=dialog.bounding_box();assert box and box["x"]>=-1 and box["y"]>=-1 and box["x"]+box["width"]<=width+1 and box["y"]+box["height"]<=height+1
                                    page.keyboard.press("Escape");dialog.wait_for(state="hidden");assert trigger.evaluate("e=>e===document.activeElement")
                                    assert page.locator("html").get_attribute("data-reset-count")=="0"
                                    page.keyboard.press("Enter");dialog.wait_for(state="visible")
                                    page.keyboard.press("Shift+Tab");assert reset.evaluate("e=>e===document.activeElement")
                                    page.keyboard.press("Enter")
                                    assert page.locator("html").get_attribute("data-reset-count")=="1"
                                    assert dialog.is_visible()
                                    page.keyboard.press("Escape");dialog.wait_for(state="hidden")
                                    assert trigger.evaluate("e=>e===document.activeElement")
                                    results[-1]["deliberateReset"]=True
                                    assert not errors,errors
                                finally:context.close()
                        print(json.dumps({"results":results,"failures":failures},ensure_ascii=False))
                        if failures:raise AssertionError("Unsafe initial focus/reset observed")
                    finally:browser.close()
            finally:
                server.terminate()
                try:server.wait(timeout=10)
                except subprocess.TimeoutExpired:server.kill()
if __name__=="__main__":main()
