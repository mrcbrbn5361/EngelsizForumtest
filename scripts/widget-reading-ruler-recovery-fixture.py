"""Actual standalone widget on synthetic host; no external network, speech or private data."""
import json,os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
WIDGET=(ROOT/"public/widget/engelsiz-accessibility.js").read_text(encoding="utf-8")
BASE="https://synthetic-widget.invalid/"
POSITIONS=("bottom-right","bottom-left","top-right","top-left")

def main():
 rows=[]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,timeout=45000,executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or shutil.which("chromium"),args=["--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--disable-component-update"])
  try:
   for lang in ("tr","en"):
    for width in (320,1366):
     for pos in POSITIONS:
      ctx=browser.new_context(viewport={"width":width,"height":760},service_workers="block");page=ctx.new_page();page.set_default_timeout(10000)
      errors=[];blocked=[];checks={}
      page.on("pageerror",lambda e:errors.append(str(e)))
      ctx.add_init_script("""Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(){throw Error('Synthetic speech prohibited')},cancel(){}}});""")
      html=f'''<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Synthetic widget ruler</title><style>
      body{{margin:0;min-height:1200px;font:16px sans-serif}}main{{margin:80px 12px;max-width:540px}}@media(max-height:550px){{main{{margin-top:24px}}}}
      #scrollbox{{height:240px;overflow:auto;border:2px solid #777;position:relative}}#inner{{height:730px;position:relative}}
      #previous,#target{{position:absolute;left:12px;font-size:16px;padding:8px}}#previous{{top:120px}}#target{{top:180px}}
      #outside{{margin-top:24px;padding:8px}}button:focus{{outline:3px solid #005ca3}}
      </style></head><body><main><h1>Synthetic host</h1><div id="scrollbox"><div id="inner"><button id="previous">Previous</button><button id="target">Target</button></div></div><button id="outside">Outside</button></main><script src="/widget.js" data-lang="{lang}" data-position="{pos}" defer></script></body></html>'''
      def guard(route):
       req=route.request
       if req.url==BASE+"widget.js" and req.method=="GET":return route.fulfill(content_type="application/javascript",body=WIDGET)
       if req.url==BASE and req.method=="GET":return route.fulfill(content_type="text/html",body=html)
       blocked.append(req.method);return route.abort()
      ctx.route("**/*",guard)
      try:
       page.goto(BASE,wait_until="domcontentloaded")
       trigger=page.locator("#ef-a11y-trigger");trigger.wait_for()
       trigger.click();panel=page.get_by_role("dialog");panel.wait_for()
       toggle=panel.locator("#engelsiz-row-ruler");toggle.click()
       checks["localized_dialog"]=panel.get_attribute("aria-label")==("Engelsiz Erişim Merkezi" if lang=="tr" else "Accessibility Center")
       checks["explicit_enabled"]=toggle.get_attribute("aria-pressed")=="true"
       page.locator("#previous").focus();page.keyboard.press("Tab")
       page.wait_for_timeout(80)
       def position():
        return page.evaluate("""()=>{const r=document.querySelector('#engelsiz-reading-ruler'),t=document.querySelector('#target'),rb=r.getBoundingClientRect(),tb=t?.getBoundingClientRect();return {shown:getComputedStyle(r).display!=='none',center:rb.top+rb.height/2,target:tb?tb.top+tb.height/2:null,active:document.activeElement.id,top:rb.top,bottom:rb.bottom,viewport:innerHeight}}""")
       def aligned():
        s=position();return s["shown"] and s["active"]=="target" and abs(s["center"]-s["target"])<=3
       checks["keyboard_focus"]=aligned()
       page.evaluate("document.querySelector('#scrollbox').scrollTop=72");page.wait_for_timeout(100)
       checks["nested_scroll_tracks"]=aligned()
       page.evaluate("window.scrollTo(0,48)");page.wait_for_timeout(100)
       checks["document_scroll_tracks"]=aligned()
       page.set_viewport_size({"width":width,"height":520});page.wait_for_timeout(100)
       checks["resize_tracks"]=aligned()
       page.evaluate("document.querySelector('#scrollbox').scrollTop=520");page.wait_for_timeout(100)
       checks["clipped_focus_hidden"]=not position()["shown"]
       page.evaluate("document.querySelector('#scrollbox').scrollTop=72");page.wait_for_timeout(100)
       checks["focus_visible_again"]=aligned()
       page.mouse.move(width//2,90);page.wait_for_timeout(80)
       s=position();checks["pointer_tracks"]=s["shown"] and abs(s["center"]-90)<=3
       page.evaluate("document.querySelector('#scrollbox').scrollTop=40");page.wait_for_timeout(100)
       s=position();checks["pointer_not_hijacked_by_scroll"]=s["shown"] and abs(s["center"]-90)<=3
       page.mouse.move(width//2,2);page.wait_for_timeout(80)
       s=position();checks["pointer_edge_visible"]=s["shown"] and s["top"]>=-1 and s["bottom"]<=s["viewport"]+1
       page.evaluate("window.EngelsizAccessibility.toggleReadingRuler()");page.wait_for_timeout(80)
       checks["disable_hides"]=not position()["shown"]
       page.mouse.move(width//2,200);page.evaluate("document.querySelector('#scrollbox').scrollTop=0");page.wait_for_timeout(100)
       checks["disabled_stays_hidden"]=not position()["shown"]
       page.locator("#previous").focus();page.keyboard.press("Tab")
       page.evaluate("window.EngelsizAccessibility.toggleReadingRuler()");page.wait_for_timeout(100)
       checks["reenable_current_focus"]=aligned()
       page.evaluate("document.querySelector('#target').remove();window.dispatchEvent(new Event('resize'))");page.wait_for_timeout(100)
       checks["removed_focus_hidden"]=not position()["shown"]
       page.evaluate("window.EngelsizAccessibility.reset()");page.wait_for_timeout(80)
       checks["reset_hides"]=not position()["shown"] and not page.evaluate("window.EngelsizAccessibility.getState().readingRuler")
       checks["no_errors"]=not errors;checks["no_external_or_mutation"]=not blocked
       checks["reflow"]=page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
       row={"locale":lang,"width":width,"position":pos,"checks":checks,"pass":all(checks.values())}
      except Exception as e:row={"locale":lang,"width":width,"position":pos,"checks":checks,"error":str(e),"page_errors":errors,"blocked":blocked,"pass":False}
      finally:ctx.close()
      rows.append(row);print(json.dumps(row),flush=True)
   print(json.dumps({"count":len(rows),"passed":sum(r["pass"] for r in rows),"checks":sum(len(r["checks"]) for r in rows)}))
   if not all(r["pass"] for r in rows):raise AssertionError("Embedded widget reading ruler")
  finally:browser.close()
if __name__=="__main__":main()
