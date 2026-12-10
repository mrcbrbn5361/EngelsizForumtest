import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { 
  BookOpen, 
  Calculator, 
  Car, 
  Calendar, 
  HeartHandshake, 
  Briefcase, 
  HelpCircle, 
  ShieldCheck, 
  Scale, 
  FileText, 
  ArrowRight
} from 'lucide-react';

const GLOSSARY_KEYS = ['eskr', 'cozger', 'balthazard', 'otv', 'gvk31', 'ekpss', 'sydv', 'sut'] as const;

export default async function HomeSeoKnowledgeBase() {
  const t = await getTranslations('homeGuide');
  const strong = (chunks: React.ReactNode) => <strong className="text-fg">{chunks}</strong>;
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
      "@type": "Question",
      "name": t(`schema.q${n}.name`),
      "acceptedAnswer": {
        "@type": "Answer",
        "text": t(`schema.q${n}.text`)
      }
    }))
  };

  return (
    <section 
      id="engelsiz-mevzuat-rehberi" 
      className="border-t border-line pt-12 space-y-12 text-fg-3"
      aria-labelledby="mevzuat-portal-title"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Ana Başlık ve Giriş Alanı */}
      <div className="max-w-3xl space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400 light:text-indigo-700 font-heading">
          <BookOpen size={14} className="text-indigo-400 light:text-indigo-700" />
          <span>{t('header.badge')}</span>
        </div>
        <h2 id="mevzuat-portal-title" className="text-xl sm:text-2xl font-bold tracking-tight text-fg font-heading">
          {t('header.title')}
        </h2>
        <p className="text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
          {t('header.intro')}
        </p>
      </div>

      {/* Bölüm 1 & 2: Balthazard + ÖTV 2026 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 pt-2">
        {/* Kutu 1: Balthazard */}
        <article className="space-y-4">
          <div className="border-b border-line pb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 flex items-center gap-2 font-heading">
              <Calculator size={14} className="text-indigo-400 light:text-indigo-700" />
              <span>{t('balthazard.title')}</span>
            </h3>
            <span className="text-[11px] font-mono text-fg-4">{t('balthazard.badge')}</span>
          </div>

          <p className="text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
            {t('balthazard.intro')}
          </p>

          <div className="py-2 font-mono text-xs text-fg-2 border-l border-line pl-3 space-y-1 bg-surface-raised/60 p-2.5 rounded-sm">
            <div>{t('balthazard.formula')}</div>
            <div className="text-fg-4">{t('balthazard.example')}</div>
          </div>

          <ul className="text-xs text-fg-3 space-y-1.5 list-disc pl-4 font-normal">
            <li>{t.rich('balthazard.ageRule', { strong })}</li>
            <li>{t.rich('balthazard.cozgerRule', { strong })}</li>
            <li>{t.rich('balthazard.appealRule', { strong })}</li>
          </ul>

          <Link 
            href="/hesaplama" 
            className="inline-flex items-center gap-1.5 text-xs text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 font-medium transition-colors pt-1"
          >
            <span>{t('balthazard.link')}</span>
            <ArrowRight size={13} />
          </Link>
        </article>

        {/* Kutu 2: 2026 ÖTV */}
        <article className="space-y-4">
          <div className="border-b border-line pb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 flex items-center gap-2 font-heading">
              <Car size={14} className="text-emerald-400 light:text-emerald-700" />
              <span>{t('otv.title')}</span>
            </h3>
            <span className="text-[11px] font-mono text-emerald-400 light:text-emerald-700">{t('otv.badge')}</span>
          </div>

          <p className="text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
            {t('otv.intro')}
          </p>

          <div className="space-y-2 text-xs text-fg-3 font-normal">
            <div>
              {t.rich('otv.over90', { strong })}
            </div>
            <div>
              {t.rich('otv.under90', { strong })}
            </div>
          </div>

          <ul className="text-xs text-fg-3 space-y-1.5 list-disc pl-4 font-normal">
            <li>{t.rich('otv.fiveYearRule', { strong })}</li>
            <li>{t.rich('otv.mtvRule', { strong })}</li>
          </ul>

          <Link 
            href="/hesaplama" 
            className="inline-flex items-center gap-1.5 text-xs text-emerald-400 light:text-emerald-700 hover:text-emerald-300 light:hover:text-emerald-700 font-medium transition-colors pt-1"
          >
            <span>{t('otv.link')}</span>
            <ArrowRight size={13} />
          </Link>
        </article>
      </div>

      {/* Bölüm 3 & 4: Emeklilik + Sosyal Yardımlar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 pt-2">
        {/* Kutu 3: Emeklilik Tablosu */}
        <article className="space-y-4">
          <div className="border-b border-line pb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 flex items-center gap-2 font-heading">
              <Calendar size={14} className="text-amber-400 light:text-amber-800" />
              <span>{t('retirement.title')}</span>
            </h3>
            <span className="text-[11px] font-mono text-amber-400 light:text-amber-800">{t('retirement.badge')}</span>
          </div>

          <p className="text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
            {t('retirement.intro')}
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-line text-fg-4 text-[11px]">
                  <th className="py-2 pr-4 font-medium">{t('retirement.columns.degree')}</th>
                  <th className="py-2 pr-4 font-medium">{t('retirement.columns.duration')}</th>
                  <th className="py-2 font-medium">{t('retirement.columns.premiumDays')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70 text-fg-3">
                <tr>
                  <td className="py-2 pr-4 text-fg font-sans font-medium">{t('retirement.rows.first.degree')}</td>
                  <td className="py-2 pr-4">{t('retirement.rows.first.duration')}</td>
                  <td className="py-2">3600 - 3960</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 text-fg font-sans font-medium">{t('retirement.rows.second.degree')}</td>
                  <td className="py-2 pr-4">{t('retirement.rows.second.duration')}</td>
                  <td className="py-2">3680 - 4160</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 text-fg font-sans font-medium">{t('retirement.rows.third.degree')}</td>
                  <td className="py-2 pr-4">{t('retirement.rows.third.duration')}</td>
                  <td className="py-2">4000 - 4400</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-xs text-fg-4">
            {t('retirement.note')}
          </p>
        </article>

        {/* Kutu 4: Evde Bakım ve 2022 Aylığı */}
        <article className="space-y-4">
          <div className="border-b border-line pb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 flex items-center gap-2 font-heading">
              <HeartHandshake size={14} className="text-indigo-400 light:text-indigo-700" />
              <span>{t('care.title')}</span>
            </h3>
            <span className="text-[11px] font-mono text-fg-4">{t('care.badge')}</span>
          </div>

          <p className="text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
            {t('care.intro')}
          </p>

          <div className="space-y-3 text-xs text-fg-3 font-normal">
            <div>
              <strong className="text-fg block mb-0.5">{t('care.homeCare.label')}</strong>
              {t('care.homeCare.text')}
            </div>
            <div>
              <strong className="text-fg block mb-0.5">{t('care.allowance2022.label')}</strong>
              {t('care.allowance2022.text')}
            </div>
          </div>
        </article>
      </div>

      {/* Sıkça Sorulan Sorular */}
      <section className="space-y-5 pt-2" aria-label={t('faq.title')}>
        <div className="border-b border-line pb-3 flex items-center gap-2">
          <HelpCircle size={15} className="text-indigo-400 light:text-indigo-700" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 font-heading">
            {t('faq.title')}
          </h3>
        </div>

        <div className="divide-y divide-line/70">
          <details className="py-4 group" open>
            <summary className="text-xs sm:text-sm font-medium text-fg-2 cursor-pointer flex items-center justify-between list-none hover:text-fg transition-colors">
              <span>{t('faq.q1.question')}</span>
              <span className="text-fg-4 text-xs font-mono ml-4">+</span>
            </summary>
            <div className="mt-2 text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
              {t('faq.q1.answer')}
            </div>
          </details>

          <details className="py-4 group">
            <summary className="text-xs sm:text-sm font-medium text-fg-2 cursor-pointer flex items-center justify-between list-none hover:text-fg transition-colors">
              <span>{t('faq.q2.question')}</span>
              <span className="text-fg-4 text-xs font-mono ml-4">+</span>
            </summary>
            <div className="mt-2 text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
              {t('faq.q2.answer')}
            </div>
          </details>

          <details className="py-4 group">
            <summary className="text-xs sm:text-sm font-medium text-fg-2 cursor-pointer flex items-center justify-between list-none hover:text-fg transition-colors">
              <span>{t('faq.q3.question')}</span>
              <span className="text-fg-4 text-xs font-mono ml-4">+</span>
            </summary>
            <div className="mt-2 text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
              {t('faq.q3.answer')}
            </div>
          </details>

          <details className="py-4 group">
            <summary className="text-xs sm:text-sm font-medium text-fg-2 cursor-pointer flex items-center justify-between list-none hover:text-fg transition-colors">
              <span>{t('faq.q4.question')}</span>
              <span className="text-fg-4 text-xs font-mono ml-4">+</span>
            </summary>
            <div className="mt-2 text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
              {t('faq.q4.answer')}
            </div>
          </details>

          <details className="py-4 group">
            <summary className="text-xs sm:text-sm font-medium text-fg-2 cursor-pointer flex items-center justify-between list-none hover:text-fg transition-colors">
              <span>{t('faq.q5.question')}</span>
              <span className="text-fg-4 text-xs font-mono ml-4">+</span>
            </summary>
            <div className="mt-2 text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
              {t('faq.q5.answer')}
            </div>
          </details>
        </div>
      </section>

      {/* Terimler Sözlüğü */}
      <section className="space-y-4 pt-2" aria-label={t('glossary.ariaLabel')}>
        <div className="border-b border-line pb-2 flex items-center gap-2">
          <FileText size={14} className="text-indigo-400 light:text-indigo-700" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 font-heading">
            {t('glossary.title')}
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-6 gap-y-3 text-xs text-fg-4">
          {GLOSSARY_KEYS.map((key) => (
            <div key={key}>
              <span className="text-fg-2 font-medium">{t(`glossary.${key}.term`)}</span>{' '}
              {t(`glossary.${key}.description`)}
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}

