import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ChevronRight, Lock, Mail } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

export const dynamic = 'force-dynamic';

const CONTACT_EMAIL = 'miracbirben@engelsizforum.com';

const SECTION_IDS = [
  'controller',
  'data',
  'purposes',
  'legalBasis',
  'recipients',
  'method',
  'retention',
  'cookies',
  'rights',
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('kvkk.metadata');
  return {
    title: t('title'),
    description: t('description'),
    alternates: { canonical: 'https://engelsizforum.com/kvkk' },
  };
}

/**
 * KVKK (Turkish Personal Data Protection Law) privacy notice required by Article 10.
 */
export default async function KvkkPage() {
  const t = await getTranslations('kvkk');
  const courtesyNotice = t('courtesyNotice');

  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <nav aria-label={t('breadcrumbCurrent')} className="flex items-center gap-1.5 text-xs text-fg-4 font-medium">
        <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 font-semibold transition-colors">
          {t('breadcrumbHome')}
        </Link>
        <ChevronRight size={13} className="text-fg-5" aria-hidden="true" />
        <span className="font-bold text-fg">{t('breadcrumbCurrent')}</span>
      </nav>

      <header className="border-b border-line pb-6 space-y-3">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-950/60 light:bg-indigo-50/60 text-indigo-300 light:text-indigo-700 border border-indigo-800 text-[11px] font-mono font-bold uppercase tracking-wider">
          <Lock size={13} aria-hidden="true" />
          <span>{t('badge')}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-fg-0 tracking-tight">{t('title')}</h1>
        <p className="text-xs sm:text-sm text-fg-3 leading-relaxed max-w-2xl">{t('intro')}</p>
        {courtesyNotice && (
          <p className="text-xs text-fg-4 border-l-2 border-line pl-3 leading-relaxed max-w-2xl">{courtesyNotice}</p>
        )}
        <p className="text-[11px] text-fg-4 font-mono">{t('updated')}</p>
      </header>

      <div className="border border-line rounded-md bg-surface-raised overflow-hidden shadow-sm divide-y divide-line">
        {SECTION_IDS.map((id) => {
          const base = `sections.${id}`;
          const items = t.has(`${base}.items`) ? (t.raw(`${base}.items`) as string[]) : [];
          return (
            <section key={id} aria-labelledby={`kvkk-${id}`} className="p-5 space-y-2">
              <h2 id={`kvkk-${id}`} className="text-xs sm:text-sm font-bold text-fg">
                {t(`${base}.title`)}
              </h2>
              {t.has(`${base}.intro`) && (
                <p className="text-xs text-fg-3 leading-relaxed">{t(`${base}.intro`)}</p>
              )}
              {items.length > 0 && (
                <ul className="list-disc pl-5 space-y-1 text-xs text-fg-3 leading-relaxed">
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {t.has(`${base}.outro`) && (
                <p className="text-xs text-fg-3 leading-relaxed">{t(`${base}.outro`)}</p>
              )}
            </section>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
        >
          <Mail size={14} aria-hidden="true" />
          <span>{t('contactButton')}</span>
        </a>
        <Link
          href="/privacy"
          className="inline-flex items-center min-h-[44px] px-4 rounded-md bg-surface-hover border border-line hover:bg-line text-fg-2 text-xs font-semibold transition-colors"
        >
          {t('privacyLink')}
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-md bg-surface-hover border border-line hover:bg-line text-fg-2 text-xs font-semibold transition-colors"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>{t('backHome')}</span>
        </Link>
      </div>
    </div>
  );
}
