'use client';

import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {CalcValidationContext,type CalcFieldIssue} from './calculator-input';
import Link from 'next/link';
import { ArrowLeft, ArrowDown, Info, RotateCcw, type LucideIcon } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';
import './calculator-workspace.css';

interface CalculatorDetailProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  meta?: ReactNode;
  notice?: ReactNode;
  controls: ReactNode;
  results: ReactNode;
  details?: ReactNode;
  summary?: string;
  onReset?: () => void;
  modelYear?: number;
  isExample: boolean;
  reviewPending?: boolean;
}

/** Keep the live region mounted before changes; announce only settled, valid results. */
function ResultAnnouncement({message}:{message:string}) {
  const initial=useRef(message);
  const changed=useRef(false);
  const [announced,setAnnounced]=useState('');
  useEffect(()=>{
    if(message!==initial.current)changed.current=true;
    setAnnounced('');
    if(!changed.current||!message)return;
    const timer=window.setTimeout(()=>setAnnounced(message),700);
    return()=>window.clearTimeout(timer);
  },[message]);
  return <p className="sr-only" data-calculation-announcement role="status" aria-live="polite" aria-atomic="true">{announced===message?announced:''}</p>;
}

/** A consistent, accessible workspace for all seven client-side calculators. */
export function CalculatorDetail({
  title, subtitle, icon: Icon, meta, notice, controls, results, details, summary, onReset, modelYear, isExample, reviewPending=false,
}: CalculatorDetailProps) {
  const text = useUiText();
  const [revision,setRevision]=useState(0),[issues,setIssues]=useState<Record<string,CalcFieldIssue>>({});
  const report=useCallback((key:string,issue:CalcFieldIssue|null)=>setIssues(current=>{if(!issue){if(!current[key])return current;const next={...current};delete next[key];return next}if(current[key]?.message===issue.message&&current[key]?.label===issue.label)return current;return {...current,[key]:issue}}),[]);
  const invalid=Object.values(issues);
  const reset=()=>{onReset?.();setIssues({});setRevision(v=>v+1)};
  const inputsTitle = reviewPending?text('Başvuru hazırlık bilgileri','Application preparation details'):text('Hesaplama bilgileri', 'Calculation inputs');
  const resultsTitle = reviewPending?text('Girilen bilgiler','Entered details'):text('Hesaplama sonucu', 'Calculation result');
  const resultKind=invalid.length?text('Değerleri düzeltin','Correct inputs'):reviewPending?text('Doğrulama gerekli','Verification required'):isExample?text('Örnek sonuç','Example result'):text('Tahmini sonuç','Estimated result');
  const resultSummary=!invalid.length&&summary
    ? summary.replace(/₺|\bTRY\b/g,text('Türk lirası','Turkish lira'))
    : '';
  const resultDisclaimer=text('Resmî hak sahipliği kararı değildir.','Not an official eligibility decision.');
  return (
    <article className="ef-calc-detail">
      <header className="ef-calc-hero">
        <Link className="ef-calc-back" href="/hesaplama">
          <ArrowLeft size={16} aria-hidden="true" />
          {text('Tüm hesaplayıcılara dön', 'Back to all calculators')}
        </Link>
        <div className="ef-calc-hero-content">
          <span className="ef-calc-icon"><Icon size={26} aria-hidden="true" /></span>
          <div className="ef-calc-title-block">
            <p className="ef-calc-eyebrow">{text('Hesaplama merkezi', 'Calculator centre')}</p>
            <h1>{title}</h1>
            <p className="ef-calc-subtitle">{subtitle}</p>
          </div>
        </div>
        {meta && <div className="ef-calc-meta">{meta}</div>}
        {modelYear&&<p className="ef-calc-year">{text('Hesaplama modeli ve kayıtlı tutarlar: ','Calculation model and recorded amounts: ')}{modelYear}. {text('Daha sonraki düzenlemeler doğrulanmamıştır.','Later changes have not been verified.')}</p>}
        <p className="ef-calc-disclaimer" role="note">
          <Info size={19} aria-hidden="true" />
          <span>{reviewPending?text('Bu sayfa başvuru hazırlığı içindir. Hak sahipliği hesabı doğrulanana kadar gösterilmez. Resmî değerlendirmeyi ilgili kurumdan alın.','This page is for application preparation. Eligibility calculations are withheld pending verification. Obtain an official assessment from the relevant authority.'):text('Sonuçlar tahmin ve bilgilendirme amaçlıdır. Kullanılan değerler güncel olmayabilir; başvuru veya hak sahipliği için ilgili resmî kurumdan doğrulayın.', 'Results are informational estimates. Modelled values may not be current; verify eligibility and application requirements with the relevant public authority.')}</span>
        </p>
      </header>
      {notice && <div className="ef-calc-notices">{notice}</div>}
      <div className="ef-calc-workspace">
        <section className="ef-calc-input-panel" aria-labelledby="ef-calc-input-heading">
          <div className="ef-calc-section-heading">
            <div><span className="ef-calc-step" aria-hidden="true">01</span><h2 id="ef-calc-input-heading">{inputsTitle}</h2></div>
            {onReset && <button type="button" className="ef-calc-reset" onClick={reset}><RotateCcw size={16} aria-hidden="true" />{text('Sıfırla','Reset')}</button>}
          </div>
          <p className="ef-calc-hint">{reviewPending?text('Örnek bilgiler önceden dolduruldu. Kendi kayıtlarınıza göre değiştirin; burada yalnızca girilen bilgiler özetlenir. Sıfırlama örnek bilgileri geri getirir.','Example details are prefilled. Adjust them to your records; only the entered details are summarized here. Reset restores the example values.'):isExample?text('Örnek değerler önceden dolduruldu. Kendi bilgilerinize göre değiştirin; sonuç otomatik güncellenir.','Example values are prefilled. Adjust them for your situation; results update automatically.'):text('Bilgiler değiştirildiğinde sonuç otomatik güncellenir. Sıfırlama örnek değerleri geri getirir.','Results update automatically. Reset restores the example values.')}</p>
          <CalcValidationContext.Provider value={{revision,report}}><div className="ef-calc-fields">{controls}</div></CalcValidationContext.Provider>
          {invalid.length>0&&<div className="ef-calc-field-issues" role="status"><p>{reviewPending?text('Aşağıdaki bilgileri düzeltin.','Correct the following details.'):text('Hesaplamadan önce aşağıdaki alanları düzeltin.','Correct the following fields before calculating.')}</p><ul>{invalid.map(field=><li key={field.id} id={field.id}>{field.label}: {field.message}</li>)}</ul></div>}
          <a href="#ef-calc-output" className="ef-calc-jump">{reviewPending?text('Bilgileri görüntüle','View entered details'):text('Sonucu görüntüle', 'View result')} <ArrowDown size={15} aria-hidden="true" /></a>
        </section>
        <section id="ef-calc-output" tabIndex={-1} className="ef-calc-result-panel" aria-labelledby="ef-calc-results-heading">
          <div className="ef-calc-section-heading"><div><span className="ef-calc-step" aria-hidden="true">02</span><h2 id="ef-calc-results-heading">{resultsTitle}</h2></div><span className="ef-calc-live" data-result-kind={invalid.length?'invalid':reviewPending?'review':isExample?'example':'estimate'}>{resultKind}</span></div>
          {resultSummary && <p className="sr-only"><span>{resultKind}. </span><span data-calculation-summary>{resultSummary}</span><span> {resultDisclaimer}</span></p>}
          <ResultAnnouncement message={resultSummary?resultKind+'. '+resultSummary+' '+resultDisclaimer:''} />
          <p className="ef-calc-result-note" role="note">{reviewPending?text('Mevzuat ve güncel değerlendirme doğrulanmadan gerekli prim, süre, hak sahipliği veya işten ayrılma önerisi sunulmaz.','Required contribution days, service period, eligibility and employment-exit advice are withheld until the current rules and assessment are verified.'):modelYear?text('Bu sonuç kayıtlı '+modelYear+' modeline göre bir tahmindir; resmî hak sahipliği veya başvuru kararı değildir.','This is an estimate based on the recorded '+modelYear+' model, not an official eligibility or application decision.'):text('Bu hesaplama resmî rapor veya hak sahipliği kararının yerine geçmez.','This calculation does not replace an official report or eligibility decision.')}</p>
          <div className="ef-calc-result-content">{invalid.length?<p className="ef-calc-pending">{reviewPending?text('Geçerli değerleri girdiğinizde girilen bilgiler burada görünecek.','Entered details will appear here when valid values are provided.'):text('Geçerli değerleri girdiğinizde sonuç burada görünecek.','The result will appear here when valid values are entered.')}</p>:results}</div>
        </section>
      </div>
      {!invalid.length&&details && <section className="ef-calc-detail-more" aria-labelledby="ef-calc-more-heading">
        <div className="ef-calc-section-heading"><div><span className="ef-calc-step" aria-hidden="true">03</span><h2 id="ef-calc-more-heading">{reviewPending?text('Başvuru hazırlığı ve kaynaklar','Application preparation and sources'):text('Hesap ayrıntıları ve açıklamalar','Breakdown and guidance')}</h2></div></div>
        {details}
      </section>}
      <div className="ef-calc-next"><Link href="/hesaplama">{text('Başka bir hesaplama aracı seçin','Choose another calculator')}</Link><Link href="/help">{text('Kullanım rehberi','User guide')}</Link></div>
    </article>
  );
}
