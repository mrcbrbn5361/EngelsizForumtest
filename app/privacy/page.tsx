import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ShieldCheck, Lock, ChevronRight, ArrowLeft, Eye, Database, FileText } from 'lucide-react';
import ClassicSidebar from '@/components/forum/classic-sidebar';

export default async function PrivacyPage() {
  const t = await getTranslations('legal.privacy');
  const courtesyNotice = t('courtesyNotice');
  const emailLink = (chunks: React.ReactNode) => (
    <a href="mailto:miracbirben@engelsizforum.com" className="text-indigo-400 light:text-indigo-700 font-bold hover:underline">{chunks}</a>
  );
  const kvkkLink = (chunks: React.ReactNode) => (
    <Link href="/kvkk" className="text-indigo-400 light:text-indigo-700 font-bold hover:underline">{chunks}</Link>
  );

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full py-4 text-fg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": t('faq.q1'),
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": t('faq.a1')
                }
              },
              {
                "@type": "Question",
                "name": t('faq.q2'),
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": t('faq.a2')
                }
              }
            ]
          })
        }}
      />

      {/* Breadcrumb Navigation */}
      <div className="bg-surface-raised border border-line px-4 py-2.5 rounded-md flex items-center gap-2 text-xs text-fg-3">
        <Link href="/" className="hover:text-fg font-bold transition-colors">
          {t('breadcrumb.home')}
        </Link>
        <ChevronRight size={13} className="text-fg-5" />
        <span className="font-bold text-fg">{t('breadcrumb.current')}</span>
      </div>

      {courtesyNotice && (
        <p className="text-[11px] text-fg-4 italic">{courtesyNotice}</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Content */}
        <div className="lg:col-span-8 space-y-8">
          {/* Header */}
          <div className="border-b border-line pb-6 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-950/60 light:bg-indigo-50/60 text-indigo-300 light:text-indigo-700 border border-indigo-800 text-[11px] font-mono font-bold uppercase tracking-wider">
              <Lock size={13} />
              <span>{t('header.badge')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-fg-0 tracking-tight">
              {t('header.title')}
            </h1>
            <p className="text-xs sm:text-sm text-fg-3 leading-relaxed max-w-2xl">
              {t('header.intro')}
            </p>
          </div>

          {/* Core Principles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-surface-raised border border-line p-5 rounded-md space-y-2">
              <div className="flex items-center gap-2 text-indigo-400 light:text-indigo-700 font-bold text-xs uppercase tracking-wide">
                <Eye size={15} />
                <span>{t('principles.noTracking.title')}</span>
              </div>
              <p className="text-xs text-fg-3 leading-relaxed">
                {t('principles.noTracking.text')}
              </p>
            </div>

            <div className="bg-surface-raised border border-line p-5 rounded-md space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 light:text-emerald-700 font-bold text-xs uppercase tracking-wide">
                <Database size={15} />
                <span>{t('principles.control.title')}</span>
              </div>
              <p className="text-xs text-fg-3 leading-relaxed">
                {t('principles.control.text')}
              </p>
            </div>

            <div className="bg-surface-raised border border-line p-5 rounded-md space-y-2">
              <div className="flex items-center gap-2 text-amber-400 light:text-amber-800 font-bold text-xs uppercase tracking-wide">
                <FileText size={15} />
                <span>{t('principles.transparency.title')}</span>
              </div>
              <p className="text-xs text-fg-3 leading-relaxed">
                {t('principles.transparency.text')}
              </p>
            </div>
          </div>

          {/* Detailed Articles */}
          <div className="border border-line rounded-md bg-surface-raised overflow-hidden shadow-sm">
            <div className="bg-surface-hover py-3 px-4 border-b border-line text-xs font-bold uppercase tracking-wider text-fg-2">
              {t('articles.heading')}
            </div>

            <div className="divide-y divide-line">
              <div className="p-5 space-y-1.5">
                <h2 className="text-xs sm:text-sm font-bold text-fg">{t('articles.collected.title')}</h2>
                <p className="text-xs text-fg-3 leading-relaxed">
                  {t('articles.collected.text')}
                </p>
              </div>

              <div className="p-5 space-y-1.5">
                <h2 className="text-xs sm:text-sm font-bold text-fg">{t('articles.purpose.title')}</h2>
                <p className="text-xs text-fg-3 leading-relaxed">
                  {t('articles.purpose.text')}
                </p>
              </div>

              <div className="p-5 space-y-1.5">
                <h2 className="text-xs sm:text-sm font-bold text-fg">{t('articles.cookies.title')}</h2>
                <p className="text-xs text-fg-3 leading-relaxed">
                  {t.rich('articles.cookies.text', { kvkk: kvkkLink })}
                </p>
              </div>

              <div className="p-5 space-y-1.5">
                <h2 className="text-xs sm:text-sm font-bold text-fg">{t('articles.contact.title')}</h2>
                <p className="text-xs text-fg-3 leading-relaxed">
                  {t.rich('articles.contact.text', { email: emailLink })}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <Link 
              href="/" 
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-surface-hover border border-line hover:bg-line text-fg-2 text-xs font-semibold transition-colors"
            >
              <ArrowLeft size={14} />
              <span>{t('backHome')}</span>
            </Link>
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4">
          <ClassicSidebar />
        </div>
      </div>
    </div>
  );
}
