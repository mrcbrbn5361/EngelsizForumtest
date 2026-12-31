'use client';

import type { ReactNode } from 'react';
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
}

/** A consistent, accessible workspace for all seven client-side calculators. */
export function CalculatorDetail({
  title, subtitle, icon: Icon, meta, notice, controls, results, details, summary, onReset,
}: CalculatorDetailProps) {
  const text = useUiText();
  const inputsTitle = text('Hesaplama bilgileri', 'Calculation inputs');
  const resultsTitle = text('Hesaplama sonucu', 'Calculation result');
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
        <p className="ef-calc-disclaimer" role="note">
          <Info size={19} aria-hidden="true" />
          <span>{text('Sonuçlar tahmin ve bilgilendirme amaçlıdır. Kullanılan değerler güncel olmayabilir; başvuru veya hak sahipliği için ilgili resmî kurumdan doğrulayın.', 'Results are informational estimates. Modelled values may not be current; verify eligibility and application requirements with the relevant public authority.')}</span>
        </p>
      </header>
      {notice && <div className="ef-calc-notices">{notice}</div>}
      <div className="ef-calc-workspace">
        <section className="ef-calc-input-panel" aria-labelledby="ef-calc-input-heading">
          <div className="ef-calc-section-heading">
            <div><span className="ef-calc-step" aria-hidden="true">01</span><h2 id="ef-calc-input-heading">{inputsTitle}</h2></div>
            {onReset && <button type="button" className="ef-calc-reset" onClick={onReset}><RotateCcw size={16} aria-hidden="true" />{text('Sıfırla','Reset')}</button>}
          </div>
          <p className="ef-calc-hint">{text('Bilgileri değiştirin; sonuçlar otomatik olarak güncellenir.', 'Change the values and the results update automatically.')}</p>
          <div className="ef-calc-fields">{controls}</div>
          <a href="#ef-calc-output" className="ef-calc-jump">{text('Sonucu görüntüle', 'View result')} <ArrowDown size={15} aria-hidden="true" /></a>
        </section>
        <section id="ef-calc-output" className="ef-calc-result-panel" aria-labelledby="ef-calc-results-heading">
          <div className="ef-calc-section-heading"><div><span className="ef-calc-step" aria-hidden="true">02</span><h2 id="ef-calc-results-heading">{resultsTitle}</h2></div><span className="ef-calc-live">{text('Canlı hesaplama','Live calculation')}</span></div>
          {summary && <p className="sr-only" aria-live="polite" aria-atomic="true">{summary}</p>}
          <div className="ef-calc-result-content">{results}</div>
        </section>
      </div>
      {details && <section className="ef-calc-detail-more" aria-labelledby="ef-calc-more-heading">
        <div className="ef-calc-section-heading"><div><span className="ef-calc-step" aria-hidden="true">03</span><h2 id="ef-calc-more-heading">{text('Hesap ayrıntıları ve açıklamalar','Breakdown and guidance')}</h2></div></div>
        {details}
      </section>}
      <div className="ef-calc-next"><Link href="/hesaplama">{text('Başka bir hesaplama aracı seçin','Choose another calculator')}</Link><Link href="/help">{text('Kullanım rehberi','User guide')}</Link></div>
    </article>
  );
}
