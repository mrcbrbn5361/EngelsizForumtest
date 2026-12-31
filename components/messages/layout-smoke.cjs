/** Offline fixture reflow check: synthetic messages only; does not start Next or contact any API. */
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const project = path.resolve(__dirname, '../..');
(async () => {
 const css = fs.readFileSync(path.join(project, 'app/messages/messages.css'), 'utf8');
 const browser = await chromium.launch({ headless:true, ...(process.env.BROWSER_EXECUTABLE ? { executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage'] } : {}) });
 const page = await browser.newPage();
 let checks=0;
 try {
  await page.setContent(`<!doctype html><html data-theme="dark"><head><style>
  *{box-sizing:border-box}html{--ef-fg:#fff;--ef-fg-4:#9ca3af;--ef-line:#2b3648;--ef-surface:#0b1220;--ef-surface-hover:#18243a;--ef-surface-raised:#111b2e}html[data-theme="light"]{--ef-fg:#102030;--ef-fg-4:#475569;--ef-line:#cbd5e1;--ef-surface:#f1f5f9;--ef-surface-hover:#e2e8f0;--ef-surface-raised:#fff}body{font-family:Arial,sans-serif;margin:0;padding:12px;color:var(--ef-fg);background:var(--ef-surface)}button,input{font:inherit;border:0}ul{list-style:none;margin:0;padding:0}h1,h2,p{margin:0} .fixture-row{display:flex;min-width:0;gap:8px;align-items:center}.fixture-avatar{width:40px;height:40px;flex:none;border-radius:50%;background:var(--ef-line)}${css}</style></head><body>
  <section class="msp-page"><header class="msp-header"><div><h1>Private Messages</h1><p>Manage your direct conversations.</p></div><div class="msp-actions"><button class="msp-secondary">Refresh</button><button class="msp-primary">New message</button></div></header><div class="msp-card msp-workspace msp-show-list"><aside class="msp-listpane"><div class="msp-pane-title"><h2>Conversations</h2><span>4</span></div><div class="msp-list-content"><label class="msp-search"><input type="search" placeholder="Search conversations"></label><ul class="msp-list-scroll">${Array.from({length:12},(_,i)=>`<li><button class="msp-conversation"><div class="fixture-avatar"></div><div class="msp-conversation-details"><strong>Very Long Synthetic User Name ${i}</strong><p>syntheticlongunbrokenmessagethatmustnotoverflow</p><time>yesterday</time></div></button></li>`).join('')}</ul></div></aside><div class="msp-chatpane"><div class="msp-chatbox"><header class="msp-chat-header"><div class="fixture-row"><button class="msp-icon-button msp-back">‹</button><div class="fixture-avatar"></div><span>Long member name</span></div><button class="msp-secondary">View profile</button></header><div class="msp-history"><div class="msp-bubble">syntheticlongunbrokenmessagethatmustnotoverflowthecontainerwithoutclipping</div><div class="msp-bubble msp-bubble-audio"><div class="msp-audio"><button class="msp-icon-button">▷</button><div class="msp-audio-track"><input type="range"><small>00:00 / 00:30</small></div><button class="msp-icon-button">1.5×</button></div></div></div><div class="msp-composer"><form><input placeholder="Type your message"><button class="msp-icon-button">Mic</button><button class="msp-primary">Send</button></form></div></div></div></div></section></body></html>`);
  for (const theme of ['dark','light']) for (const width of [320,390,768,960,1024,1250,1366,1920]) {
    await page.setViewportSize({width,height:800});
    for (const mode of ['list','chat']) {
      await page.evaluate(({theme,mode})=>{document.documentElement.dataset.theme=theme;document.querySelector('.msp-workspace').className='msp-card msp-workspace msp-show-'+mode;},{theme,mode});
      const m=await page.evaluate(()=>{
        const workspace=document.querySelector('.msp-workspace');
        return {overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth, workspaceOverflow:workspace.scrollWidth-workspace.clientWidth, composer:document.querySelector('.msp-composer').getBoundingClientRect().width, audioOverflow:document.querySelector('.msp-audio').scrollWidth-document.querySelector('.msp-audio').clientWidth, list: getComputedStyle(document.querySelector('.msp-listpane')).display,chat:getComputedStyle(document.querySelector('.msp-chatpane')).display};
      });
      if (m.overflow>1 || m.workspaceOverflow>1 || m.audioOverflow>2 || (width<768 && (mode==='list' ? m.chat!=='none' : m.list!=='none'))) throw Error(JSON.stringify({theme,width,mode,...m}));
      checks++;
    }
  }
  console.log(`${checks} offline DM reflow checks passed (synthetic fixture, two themes, eight widths, list/detail).`);
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
