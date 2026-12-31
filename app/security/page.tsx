import { SiteLayout } from '@/components/layout/site-layout';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Shield, ArrowLeft, Lock, Key, Server, CheckCircle2, Mail, FileText } from 'lucide-react';

export default async function SecurityPage() {
  const t = await getTranslations('legal.security');

  return (
    <SiteLayout>
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-10">
        
        {/* Header Hero */}
        <header className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 light:text-emerald-700 border border-emerald-500/20 text-xs font-semibold">
            <Shield size={14} className="text-emerald-400 light:text-emerald-700" />
            <span>{t('header.badge')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            {t('header.title')}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed font-normal">
            {t('header.intro')}
          </p>
        </header>

        {/* Security Standard Cards */}
        <section aria-labelledby="security-pillars" className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-border/60">
            <h2 id="security-pillars" className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
              <Lock size={18} className="text-sky-400 light:text-sky-700" />
              <span>{t('pillars.heading')}</span>
            </h2>
            <span className="text-xs text-muted-foreground font-medium">{t('pillars.tagline')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-card/85 backdrop-blur-md border border-border/80 rounded-2xl p-5 sm:p-6 space-y-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-500/40 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 light:text-sky-700">
                <Key size={18} />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-foreground">{t('pillars.encryption.title')}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed font-normal">
                {t('pillars.encryption.text')}
              </p>
            </div>

            <div className="bg-card/85 backdrop-blur-md border border-border/80 rounded-2xl p-5 sm:p-6 space-y-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-500/40 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 light:text-emerald-700">
                <Server size={18} />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-foreground">{t('pillars.rls.title')}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed font-normal">
                {t('pillars.rls.text')}
              </p>
            </div>

            <div className="bg-card/85 backdrop-blur-md border border-border/80 rounded-2xl p-5 sm:p-6 space-y-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-500/40 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 light:text-sky-700">
                <CheckCircle2 size={18} />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-foreground">{t('pillars.tls.title')}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed font-normal">
                {t('pillars.tls.text')}
              </p>
            </div>
          </div>
        </section>

        {/* Detailed Security Protocol List */}
        <section aria-labelledby="protocol-details" className="bg-card/80 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-md space-y-6">
          <h2 id="protocol-details" className="text-lg sm:text-xl font-bold text-foreground">
            {t('governance.heading')}
          </h2>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-1.5">
              <h4 className="text-xs sm:text-sm font-bold text-foreground">{t('governance.session.title')}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed font-normal">
                {t('governance.session.text')}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-1.5">
              <h4 className="text-xs sm:text-sm font-bold text-foreground">{t('governance.health.title')}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed font-normal">
                {t('governance.health.text')}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-1.5">
              <h4 className="text-xs sm:text-sm font-bold text-foreground">{t('governance.scans.title')}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed font-normal">
                {t('governance.scans.text')}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-1.5">
              <h4 className="text-xs sm:text-sm font-bold text-foreground">{t('governance.disclosure.title')}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed font-normal">
                {t('governance.disclosure.text')}
              </p>
            </div>
          </div>
        </section>

        {/* Security Contact */}
        <section className="bg-card/90 border border-emerald-500/20 p-6 sm:p-8 rounded-2xl space-y-4 backdrop-blur-md shadow-xs">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-2">
              <Mail size={20} className="text-emerald-400 light:text-emerald-700" />
              <span>{t('contact.heading')}</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground font-normal leading-relaxed">
              {t('contact.text')}
            </p>
          </div>

          <div className="pt-2">
            <a 
              href="mailto:miracbirben@engelsizforum.com" 
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer shadow-xs"
            >
              <Mail size={14} />
              <span>miracbirben@engelsizforum.com</span>
            </a>
          </div>
        </section>

        {/* Related Policy Links */}
        <section className="space-y-4 pt-4 border-t border-border/60">
          <h3 className="text-sm font-bold text-foreground">{t('related.heading')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link 
              href="/privacy" 
              className="p-4 rounded-xl bg-card border border-border/80 hover:border-sky-500/40 transition-colors flex items-center justify-between group"
            >
              <div className="space-y-1">
                <span className="text-xs sm:text-sm font-bold text-foreground group-hover:text-sky-400 light:group-hover:text-sky-700 transition-colors">{t('related.privacyTitle')}</span>
                                <p className="text-xs text-muted-foreground font-normal">{t('related.privacyDesc')}</p>
              </div>
              <FileText size={16} className="text-muted-foreground group-hover:text-sky-400 light:group-hover:text-sky-700 transition-colors shrink-0" />
            </Link>

            <Link 
              href="/terms" 
              className="p-4 rounded-xl bg-card border border-border/80 hover:border-sky-500/40 transition-colors flex items-center justify-between group"
            >
              <div className="space-y-1">
                <span className="text-xs sm:text-sm font-bold text-foreground group-hover:text-sky-400 light:group-hover:text-sky-700 transition-colors">{t('related.termsTitle')}</span>
                                <p className="text-xs text-muted-foreground font-normal">{t('related.termsDesc')}</p>
              </div>
              <FileText size={16} className="text-muted-foreground group-hover:text-sky-400 light:group-hover:text-sky-700 transition-colors shrink-0" />
            </Link>
          </div>
        </section>

        {/* Back Link */}
        <div className="pt-2">
          <Link 
            href="/" 
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-card border border-border/80 px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ArrowLeft size={14} />
            <span>{t('backHome')}</span>
          </Link>
        </div>

      </div>
    </SiteLayout>
  );
}
