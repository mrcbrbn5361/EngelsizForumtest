import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Scale, ArrowLeft, ChevronRight, Shield, HeartHandshake, AlertCircle } from 'lucide-react';
import ClassicSidebar from '@/components/forum/classic-sidebar';

export default async function TermsPage() {
  const t = await getTranslations('legal.terms');
  const courtesyNotice = t('courtesyNotice');
  const emailLink = (chunks: React.ReactNode) => (
    <a href="mailto:miracbirben@engelsizforum.com" className="text-indigo-400 light:text-indigo-700 font-bold hover:underline">{chunks}</a>
  );

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full py-4 text-fg">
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
              <Scale size={13} />
              <span>{t('header.badge')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-fg-0 tracking-tight">
              {t('header.title')}
            </h1>
            <p className="text-xs sm:text-sm text-fg-3 leading-relaxed max-w-2xl">
              {t('header.intro')}
            </p>
          </div>

          {/* Core Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-surface-raised border border-line p-5 rounded-md space-y-2">
              <div className="flex items-center gap-2 text-indigo-400 light:text-indigo-700 font-bold text-xs uppercase tracking-wide">
                <HeartHandshake size={15} />
                <span>{t('pillars.respect.title')}</span>
              </div>
              <p className="text-xs text-fg-3 leading-relaxed">
                {t('pillars.respect.text')}
              </p>
            </div>

            <div className="bg-surface-raised border border-line p-5 rounded-md space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 light:text-emerald-700 font-bold text-xs uppercase tracking-wide">
                <Scale size={15} />
                <span>{t('pillars.accuracy.title')}</span>
              </div>
              <p className="text-xs text-fg-3 leading-relaxed">
                {t('pillars.accuracy.text')}
              </p>
            </div>

            <div className="bg-surface-raised border border-line p-5 rounded-md space-y-2">
              <div className="flex items-center gap-2 text-amber-400 light:text-amber-800 font-bold text-xs uppercase tracking-wide">
                <AlertCircle size={15} />
                <span>{t('pillars.accessible.title')}</span>
              </div>
              <p className="text-xs text-fg-3 leading-relaxed">
                {t('pillars.accessible.text')}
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
                <h2 className="text-xs sm:text-sm font-bold text-fg">{t('articles.acceptance.title')}</h2>
                <p className="text-xs text-fg-3 leading-relaxed">
                  {t('articles.acceptance.text')}
                </p>
              </div>

              <div className="p-5 space-y-1.5">
                <h2 className="text-xs sm:text-sm font-bold text-fg">{t('articles.membership.title')}</h2>
                <p className="text-xs text-fg-3 leading-relaxed">
                  {t('articles.membership.text')}
                </p>
              </div>

              <div className="p-5 space-y-1.5">
                <h2 className="text-xs sm:text-sm font-bold text-fg">{t('articles.content.title')}</h2>
                <p className="text-xs text-fg-3 leading-relaxed">
                  {t('articles.content.text')}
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
