'use client';

import {useEffect,useRef,useState} from 'react';
import {Gauge,ExternalLink} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';

type LocalMetrics={ttfb:number|null;fcp:number|null;dom:number|null;load:number|null;resources:number};
type RemoteMetrics={lcp:string|null;tbt:string|null;performance:number|null};
type RemoteState={kind:'idle'|'running'|'error'}|{kind:'ready';metrics:RemoteMetrics};

function millis(value:unknown){return typeof value==='number'&&Number.isFinite(value)&&value>0?Math.round(value):null;}

export function PageSpeedReport(){
 const t=useUiText(),[local,setLocal]=useState<LocalMetrics|null>(null),[remote,setRemote]=useState<RemoteState>({kind:'idle'});
 const [preview,setPreview]=useState(true),controller=useRef<AbortController|null>(null);
 useEffect(()=>{setPreview(document.documentElement.dataset.preview==='true');return()=>controller.current?.abort();},[]);
 const capture=()=>{
  const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
  const paint=performance.getEntriesByName('first-contentful-paint','paint')[0];
  setLocal({ttfb:nav?millis(nav.responseStart-nav.startTime):null,fcp:millis(paint?.startTime),dom:millis(nav?.domContentLoadedEventEnd),load:millis(nav?.loadEventEnd),resources:performance.getEntriesByType('resource').length});
 };
 const fetchPageSpeed=async()=>{
  if(preview||document.documentElement.dataset.preview==='true')return;
  controller.current?.abort();const abort=new AbortController();controller.current=abort;setRemote({kind:'running'});
  try{
   const response=await fetch('/api/pagespeed',{signal:abort.signal});if(!response.ok)throw Error('Request failed');
   const json=await response.json();const result=json?.lighthouseResult;
   if(!result||!result.audits)throw Error('Missing report');
   const text=(key:string)=>typeof result.audits[key]?.displayValue==='string'?result.audits[key].displayValue:null;
   const score=result.categories?.performance?.score;
   if(!abort.signal.aborted)setRemote({kind:'ready',metrics:{lcp:text('largest-contentful-paint'),tbt:text('total-blocking-time'),performance:typeof score==='number'&&score>=0&&score<=1?Math.round(score*100):null}});
  }catch{if(!abort.signal.aborted)setRemote({kind:'error'});}
 };
 const format=(n:number|null)=>n===null?t('Mevcut değil','Unavailable'):`${n} ms`;
 return <section>
  <h3><Gauge size={19} aria-hidden="true"/>{t('Performans ölçümleri','Performance measurements')}</h3>
  <p>{t('Yerel ölçüm, ilk belge yüklemesine ilişkin mevcut tarayıcı zamanlarını gösterir; sayfalar arası geçiş veya Lighthouse puanı değildir.','Local measurement uses available browser timings for the initial document load; it is not a route-transition metric or a Lighthouse score.')}</p>
  <button type="button" className="ef-secondary" onClick={capture}>{t('Yerel performansı ölç','Measure local performance')}</button>
  {local&&<dl className="ef-inspector-metrics" aria-label={t('Yerel performans sonuçları','Local performance results')}>
   <div><dt>TTFB</dt><dd>{format(local.ttfb)}</dd></div><div><dt>FCP</dt><dd>{format(local.fcp)}</dd></div>
   <div><dt>DOMContentLoaded</dt><dd>{format(local.dom)}</dd></div><div><dt>{t('Yükleme','Load')}</dt><dd>{format(local.load)}</dd></div>
   <div><dt>{t('Kaynaklar','Resources')}</dt><dd>{local.resources}</dd></div>
  </dl>}
  <div className="ef-inspector-remote"><h4>{t('Google PageSpeed (uzak)','Google PageSpeed (remote)')}</h4>
   <p>{preview?t('Önizlemede uzak analiz kapalı. Yerel ölçüm kullanılabilir.','Remote analysis is disabled in preview. Local measurement remains available.'):t('Bu işlem Google üzerinden engelsizforum.com ana sayfasını inceler, açık olan özel sayfanızı değil.','This asks Google to test the public engelsizforum.com homepage, not your current private page.')}</p>
   {!preview&&<button type="button" className="ef-secondary" onClick={fetchPageSpeed} disabled={remote.kind==='running'}><ExternalLink size={17} aria-hidden="true"/>{remote.kind==='running'?t('Rapor alınıyor…','Fetching report…'):t('Genel ana sayfayı analiz et','Analyse public homepage')}</button>}
   {remote.kind==='error'&&<p role="alert" className="ef-inspector-warning">{t('PageSpeed raporu alınamadı.','The PageSpeed report could not be retrieved.')}</p>}
   {remote.kind==='ready'&&<dl className="ef-inspector-metrics" aria-label={t('Google PageSpeed sonuçları','Google PageSpeed results')}><div><dt>LCP</dt><dd>{remote.metrics.lcp??t('Mevcut değil','Unavailable')}</dd></div><div><dt>TBT</dt><dd>{remote.metrics.tbt??t('Mevcut değil','Unavailable')}</dd></div><div><dt>{t('Performans','Performance')}</dt><dd>{remote.metrics.performance??t('Mevcut değil','Unavailable')}</dd></div></dl>}
  </div>
 </section>;
}
