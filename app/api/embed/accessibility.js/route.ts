import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
 const scriptContent = String.raw`
/* EngelsizForum accessibility widget. Test conformance on the host site. */
(function () {
  'use strict';
  if (window.__EF_A11Y_WIDGET_LOADED__) return;
  window.__EF_A11Y_WIDGET_LOADED__ = true;
  var en = (document.documentElement.lang || navigator.language || 'tr').toLowerCase().indexOf('en') === 0;
  var t = function (tr, eng) { return en ? eng : tr; };
  var root = document.documentElement, baseFont = root.style.fontSize;
  var level = 0, active = {contrast:false,dyslexia:false,ruler:false,links:false}, speech = null;
  var style = document.createElement('style');
  style.id = 'ef-a11y-styles';
  style.textContent = [
    '#ef-a11y-trigger,#ef-a11y-modal,#ef-a11y-modal * {box-sizing:border-box;font-family:system-ui,sans-serif;letter-spacing:normal;word-spacing:normal;line-height:1.4}',
    '#ef-a11y-trigger {position:fixed;bottom:16px;right:16px;z-index:999999;width:48px;height:48px;border-radius:8px;background:#315b82;color:white;border:1px solid #183a59;display:grid;place-items:center;cursor:pointer}',
    '#ef-a11y-trigger:hover {background:#24496d}',
    '#ef-a11y-trigger:focus-visible,#ef-a11y-modal :focus-visible {outline:3px solid #e5ad45;outline-offset:3px}',
    '#ef-a11y-modal {position:fixed;bottom:76px;right:16px;z-index:999999;width:320px;max-width:calc(100vw - 32px);max-height:calc(100dvh - 92px);background:#16202a;color:#f8fafc;border:1px solid #435566;border-radius:8px;display:none;flex-direction:column;overflow:auto;box-shadow:0 3px 12px #0004}',
    '#ef-a11y-modal.open {display:flex}',
    '#ef-a11y-modal .efw-header {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid #435566}',
    '#ef-a11y-modal .efw-title {font-size:1rem;font-weight:700;margin:0;color:inherit}',
    '#ef-a11y-modal .efw-close {background:transparent;color:inherit;border:1px solid #435566;min-width:44px;min-height:44px;cursor:pointer;font-size:1.25rem;border-radius:5px}',
    '#ef-a11y-modal .efw-body {padding:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '#ef-a11y-modal .efw-btn {background:#243442;border:1px solid #566b7d;color:#f1f5f9;padding:8px 6px;min-height:48px;min-width:0;border-radius:5px;font-size:.875rem;cursor:pointer;overflow-wrap:anywhere}',
    '#ef-a11y-modal .efw-btn:hover {background:#304656}',
    '#ef-a11y-modal .efw-btn[aria-pressed="true"] {background:#315b82;color:white;border-color:#a7c9e6}',
    '#ef-a11y-modal .efw-btn:disabled {opacity:.65;cursor:not-allowed}',
    '#ef-a11y-modal .efw-status {margin:0;padding:0 12px 8px;font-size:.8rem;color:#e2e8f0}',
    '#ef-a11y-modal .efw-footer {padding:9px 12px;border-top:1px solid #435566;font-size:.8rem;color:#e2e8f0}',
    '#ef-a11y-modal .efw-footer a {color:#cae6fb;text-decoration:underline}',
    '#ef-reading-ruler {position:fixed;left:0;width:100%;height:32px;background:#315b8233;border-block:2px solid #315b82;pointer-events:none;z-index:999998;display:none}',
    'html.ef-high-contrast body,html.ef-high-contrast body * {background-color:#000 !important;color:#ffeb55 !important;border-color:#ffeb55 !important}',
    'html.ef-dyslexia body * {letter-spacing:.08em !important;word-spacing:.15em !important;line-height:1.85 !important;font-family:Arial,sans-serif !important}',
    'html.ef-highlight-links a {outline:2px dashed currentColor !important;text-decoration:underline !important;text-underline-offset:.2em}',
    '@media(max-width:350px){#ef-a11y-modal {max-width:calc(100vw - 16px);right:8px}#ef-a11y-modal .efw-body {grid-template-columns:1fr}}'
  ].join('\n');
  document.head.appendChild(style);
  var trigger = document.createElement('button');
  trigger.type='button';trigger.id='ef-a11y-trigger';
  trigger.setAttribute('aria-label',t('Erişilebilirlik araçlarını aç','Open accessibility tools'));
  trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','ef-a11y-modal');
  trigger.innerHTML='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="5" r="2.5"/><path d="m9 20 3-6 3 6M6 8l6 2 6-2M12 10v4"/></svg>';
  document.body.appendChild(trigger);
  var ruler=document.createElement('div');ruler.id='ef-reading-ruler';ruler.setAttribute('aria-hidden','true');document.body.appendChild(ruler);
  var modal=document.createElement('div');modal.id='ef-a11y-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-labelledby','efw-title');
  var header=document.createElement('div');header.className='efw-header';
  var title=document.createElement('h2');title.id='efw-title';title.className='efw-title';title.textContent=t('Erişilebilirlik','Accessibility');
  var close=document.createElement('button');close.type='button';close.className='efw-close';close.id='ef-close-btn';close.textContent='×';close.setAttribute('aria-label',t('Kapat','Close'));
  header.append(title,close);modal.appendChild(header);
  var body=document.createElement('div');body.className='efw-body';modal.appendChild(body);
  var status=document.createElement('p');status.className='efw-status';status.setAttribute('role','status');modal.appendChild(status);
  var footer=document.createElement('div');footer.className='efw-footer';var link=document.createElement('a');link.href='https://engelsizforum.com';link.textContent='EngelsizForum';footer.appendChild(link);modal.appendChild(footer);document.body.appendChild(modal);
  function open(show){modal.classList.toggle('open',show);trigger.setAttribute('aria-expanded',String(show));if(show)close.focus();else trigger.focus();}
  trigger.addEventListener('click',function(){open(!modal.classList.contains('open'))});
  close.addEventListener('click',function(){open(false)});
  modal.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();open(false)}});
  function button(id,label,toggle,fn){var b=document.createElement('button');b.type='button';b.id='ef-btn-'+id;b.className='efw-btn';b.textContent=label;if(toggle)b.setAttribute('aria-pressed','false');b.addEventListener('click',fn);body.appendChild(b);return b;}
  function mark(btn,on){btn.classList.toggle('active',on);btn.setAttribute('aria-pressed',String(on))}
  function stopSpeech(){if(speech&&window.speechSynthesis)window.speechSynthesis.cancel();speech=null;mark(tts,false)}
  var tts=button('tts',t('Metni seslendir','Read aloud'),true,function(){
    if(speech){stopSpeech();return}
    if(!window.speechSynthesis){status.textContent=t('Bu tarayıcı sesli okumayı desteklemiyor.','This browser does not support speech.');return}
    var selected=window.getSelection(),target=document.querySelector('article,main')||document.body;
    var value=(selected?selected.toString().trim():'')||target.innerText.slice(0,500);
    if(!value)return;
    var utterance=new SpeechSynthesisUtterance(value);utterance.lang=en?'en-US':'tr-TR';speech=utterance;
    utterance.onend=utterance.onerror=function(){if(speech===utterance){speech=null;mark(tts,false)}};
    window.speechSynthesis.speak(utterance);mark(tts,true);
  });
  function font(){var scales={'-1':.9,'0':1,'1':1.15,'2':1.3,'3':1.5};root.style.fontSize=level===0?baseFont:(initialSize*scales[level])+'px';plus.disabled=level===3;minus.disabled=level===-1;status.textContent=t('Metin ölçeği: ','Text scale: ')+Math.round(scales[level]*100)+'%'}
  var initialSize=parseFloat(getComputedStyle(root).fontSize)||16;
  var plus=button('font-plus',t('Yazıyı büyüt','Increase text'),false,function(){if(level<3){level++;font()}});
  var minus=button('font-minus',t('Yazıyı küçült','Decrease text'),false,function(){if(level>-1){level--;font()}});
  function toggle(key,cls,btn){active[key]=!active[key];root.classList.toggle(cls,active[key]);mark(btn,active[key])}
  var contrast=button('contrast',t('Yüksek kontrast','High contrast'),true,function(){toggle('contrast','ef-high-contrast',this)});
  var dyslexia=button('dyslexia',t('Disleksi yazı tipi','Dyslexia font'),true,function(){toggle('dyslexia','ef-dyslexia',this)});
  var rulerBtn=button('ruler',t('Okuma cetveli','Reading ruler'),true,function(){active.ruler=!active.ruler;ruler.style.display=active.ruler?'block':'none';ruler.style.top='50%';mark(this,active.ruler)});
  window.addEventListener('pointermove',function(e){if(active.ruler)ruler.style.top=Math.max(0,e.clientY-16)+'px'},{passive:true});
  var links=button('links',t('Bağlantıları vurgula','Highlight links'),true,function(){toggle('links','ef-highlight-links',this)});
  button('reset',t('Ayarları sıfırla','Reset settings'),false,function(){level=0;font();root.classList.remove('ef-high-contrast','ef-dyslexia','ef-highlight-links');active={contrast:false,dyslexia:false,ruler:false,links:false};ruler.style.display='none';[contrast,dyslexia,rulerBtn,links].forEach(function(b){mark(b,false)});stopSpeech();status.textContent=t('Ayarlar sıfırlandı.','Settings reset.');});
})();
`;
 return new NextResponse(scriptContent,{status:200,headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'public, max-age=3600, s-maxage=3600','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS'}});
}
