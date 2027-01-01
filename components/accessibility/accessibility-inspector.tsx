'use client';

import {useEffect,useRef,useState} from 'react';
import {usePathname,useSearchParams} from 'next/navigation';
import {Bug,CheckCircle,AlertTriangle,RefreshCw,X} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';
import {PageSpeedReport} from '../developer/pagespeed-report';
import type {AxeResults,Result} from 'axe-core';
import './accessibility-inspector.css';

const WCAG_TAGS=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'];
type AuditState={kind:'idle'|'running'|'error'}|{kind:'ready';report:AxeResults};
type Localize=(tr:string,en:string)=>string;

function Findings({results,t}:{results:Result[];t:Localize}){
 if(!results.length)return <p className="ef-subtle">{t('Bu bölümde bulgu yok.','No findings in this section.')}</p>;
 return <ul className="ef-inspector-findings">{results.map(result=><li key={result.id}>
  <h4>{result.id}<span>{result.nodes.length} {t('öğe','elements')}</span></h4>
  <p>{result.help}</p>
  {result.impact&&<p className="ef-subtle">{t('Etki','Impact')}: {result.impact}</p>}
  <ul className="ef-inspector-nodes">{result.nodes.slice(0,20).map((node,i)=><li key={i}><code>{node.target.map(part=>Array.isArray(part)?part.join(' → '):part).join(' → ')}</code></li>)}</ul>
  {result.nodes.length>20&&<p className="ef-subtle">{t('İlk 20 öğe gösteriliyor.','Showing the first 20 elements.')}</p>}
 </li>)}</ul>;
}

export function AccessibilityInspector(){
 const t=useUiText(),pathname=usePathname(),search=useSearchParams(),route=pathname+'?'+search.toString();
 const enabled=process.env.NODE_ENV==='development'||search.has('a11y-debug');
 const [isOpen,setIsOpen]=useState(false),[state,setState]=useState<AuditState>({kind:'idle'});
 const sequence=useRef(0),trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLElement>(null);
 const close=()=>{sequence.current++;setIsOpen(false);setState({kind:'idle'});trigger.current?.focus({preventScroll:true});};
 useEffect(()=>{sequence.current++;setState({kind:'idle'});setIsOpen(false);return()=>{sequence.current++;};},[route,enabled]);
 useEffect(()=>{if(isOpen)panel.current?.focus({preventScroll:true});},[isOpen]);
 const scan=async()=>{
  const id=++sequence.current;setState({kind:'running'});
  try{
   const module=await import('axe-core');const axe=module.default??module;
   if(id!==sequence.current)return;
   const report=await axe.run({exclude:[['#ef-a11y-inspector'],['nextjs-portal']]},{runOnly:{type:'tag',values:WCAG_TAGS}});
   if(id===sequence.current)setState({kind:'ready',report});
  }catch{if(id===sequence.current)setState({kind:'error'});}
 };
 if(!enabled)return null;
 return <div id="ef-a11y-inspector" className="ef-inspector">
  <button ref={trigger} type="button" className="ef-inspector-trigger ef-secondary" aria-label={t('Geliştirici erişilebilirlik denetimi','Developer accessibility audit')}
   aria-expanded={isOpen} aria-controls="ef-inspector-panel" onClick={()=>isOpen?close():setIsOpen(true)}><Bug size={22} aria-hidden="true"/></button>
  {isOpen&&<aside ref={panel} tabIndex={-1} id="ef-inspector-panel" className="ef-inspector-panel" aria-labelledby="ef-inspector-title"
   onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();close();}}}>
   <header className="ef-inspector-header"><div><h2 id="ef-inspector-title">{t('Geliştirici denetimleri','Developer audits')}</h2><p>{t('Bu tarayıcıdaki sayfayı inceleyin.','Inspect the page in this browser.')}</p></div>
    <button type="button" className="ef-secondary" aria-label={t('Denetimleri kapat','Close audits')} onClick={close}><X size={20} aria-hidden="true"/></button></header>
   <div className="ef-inspector-body">
    <section><h3>{t('Erişilebilirlik • axe-core','Accessibility • axe-core')}</h3>
     <p>{t('Görünür belgeyi otomatik WCAG A/AA kurallarıyla tarar. Bu panel hariç tutulur; sonuçlar yereldir ve dışarı gönderilmez.','Scans the rendered document with automated WCAG A/AA rules. This panel is excluded; results stay in your browser.')}</p>
     <button type="button" className="ef-secondary" disabled={state.kind==='running'} onClick={scan}><RefreshCw size={17} aria-hidden="true"/>{state.kind==='running'?t('Taranıyor…','Scanning…'):t('Erişilebilirliği tara','Scan accessibility')}</button>
     {state.kind==='idle'&&<p className="ef-subtle">{t('Henüz tarama yapılmadı.','No scan has been run yet.')}</p>}
     {state.kind==='running'&&<p role="status">{t('Otomatik denetim sürüyor.','Automated audit in progress.')}</p>}
     {state.kind==='error'&&<p role="alert" className="ef-inspector-warning">{t('Denetim tamamlanamadı. Tekrar deneyin.','The audit could not finish. Try again.')}</p>}
     {state.kind==='ready'&&<>
      <dl className="ef-inspector-metrics"><div><dt>{t('İhlal','Violations')}</dt><dd>{state.report.violations.length}</dd></div><div><dt>{t('İnceleme gerekli','Needs review')}</dt><dd>{state.report.incomplete.length}</dd></div><div><dt>{t('Geçen kurallar','Passed rules')}</dt><dd>{state.report.passes.length}</dd></div></dl>
      <p role="status" className="ef-inspector-result">{state.report.violations.length?<AlertTriangle size={18} aria-hidden="true"/>:<CheckCircle size={18} aria-hidden="true"/>}{state.report.violations.length?t('Otomatik ihlaller bulundu.','Automated violations found.'):t('Taranan kurallarda otomatik ihlal bulunmadı.','No automated violations found in the scanned rules.')}</p>
      <p className="ef-subtle">{t('Bu sonuç, erişilebilirlik uyumluluğu veya sertifika değildir. Klavye, ekran okuyucu ve gerçek kullanıcı testleri gerekir.','This is not accessibility certification or conformance. Keyboard, screen-reader and real-user testing are still required.')}</p>
      <details open={state.report.violations.length>0}><summary>{t('Kural ihlalleri','Rule violations')}</summary><Findings results={state.report.violations} t={t}/></details>
      <details><summary>{t('Elle kontrol gerekenler','Manual review needed')}</summary><Findings results={state.report.incomplete} t={t}/></details>
     </>}
    </section>
    <PageSpeedReport/>
   </div>
  </aside>}
 </div>;
}
