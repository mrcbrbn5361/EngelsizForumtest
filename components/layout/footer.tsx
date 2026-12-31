'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { 
  ChevronUp, 
  Accessibility, 
  Heart,
  ExternalLink,
  Sparkles
} from 'lucide-react';

export function Footer() {
  const t = useTranslations('nav.footer');
  const currentYear = new Date().getFullYear();

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer id="site-footer" className="w-full bg-surface border-t border-line text-fg-3 mt-16 pb-20 sm:pb-0 text-xs" role="contentinfo">
      
      {/* 1. Destekçiler Şeridi (Footer Üstü) */}
      <div className="bg-surface-raised border-b border-line py-3.5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Heart size={14} className="text-rose-400 light:text-rose-700 fill-rose-400 light:fill-rose-700 shrink-0" />
            <span className="font-semibold text-fg-2 uppercase text-[11px] tracking-wider font-heading">
              {t('sponsors.label')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a 
              href="https://yeterly.ai" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-surface-hover hover:bg-line hover:border-indigo-500/60 text-fg-2 font-medium border border-line transition-colors"
            >
              <Sparkles size={12} className="text-amber-400 light:text-amber-800" />
              <span>yeterly.ai</span>
              <ExternalLink size={10} className="text-fg-4" />
            </a>

            <a 
              href="https://goldhost.com.tr" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-surface-hover hover:bg-line hover:border-indigo-500/60 text-fg-2 font-medium border border-line transition-colors"
            >
              <span>goldhost.com.tr</span>
              <ExternalLink size={10} className="text-fg-4" />
            </a>

            <a
              href="mailto:miracbirben@engelsizforum.com"
              className="text-[11px] text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 hover:underline font-medium"
            >
              {t('sponsors.becomeSponsor')}
            </a>
          </div>
        </div>
      </div>

      {/* 2. Sayfa Linkleri & Başa Dön */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 border-b border-line flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-2 min-w-0 text-xs sm:text-sm font-medium text-fg-4">
          <Link href="/hesaplama" className="hover:text-fg transition-colors">
            {t('links.calculators')}
          </Link>
          <Link href="/discussions" className="hover:text-fg transition-colors">
            {t('links.discussions')}
          </Link>
          <Link href="/communities" className="hover:text-fg transition-colors">
            {t('links.communities')}
          </Link>
          <Link href="/about" className="hover:text-fg transition-colors">
            {t('links.about')}
          </Link>
          <Link href="/terms" className="hover:text-fg transition-colors">
            {t('links.terms')}
          </Link>
          <Link href="/privacy" className="hover:text-fg transition-colors">
            {t('links.privacy')}
          </Link>
          <Link href="/kvkk" className="hover:text-fg transition-colors">
            {t('links.kvkk')}
          </Link>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('open-cookie-settings'));
              }
            }}
            className="hover:text-fg transition-colors cursor-pointer text-left text-xs sm:text-sm font-medium text-fg-4"
          >
            {t('links.cookies')}
          </button>
          <Link href="/help" className="hover:text-fg transition-colors">
            {t('links.help')}
          </Link>
        </div>

        <button
          type="button"
          onClick={scrollToTop}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-hover border border-line hover:bg-line hover:text-fg text-fg-3 transition-colors cursor-pointer text-xs font-medium"
          aria-label={t('backToTopAria')}
        >
          <span>{t('backToTop')}</span>
          <ChevronUp size={14} />
        </button>
      </div>

      {/* 3. Marka & Durum */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        
        <div className="space-y-1.5 max-w-xl">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
              <Accessibility size={15} strokeWidth={2.5} />
            </div>
            <span className="font-bold text-fg text-sm font-heading tracking-tight">
              ENGELSİZ FORUM
            </span>
            <span className="text-[11px] font-mono font-medium text-indigo-400 light:text-indigo-700 uppercase bg-indigo-950/60 light:bg-indigo-50/60 border border-indigo-800/60 px-1.5 py-0.5 rounded">
              WCAG 2.2 AA
            </span>
          </div>
          <p className="text-xs text-fg-4 leading-relaxed font-normal">
            {t('tagline')}
          </p>
        </div>

        <div className="text-left md:text-right space-y-1 text-xs text-fg-4 font-mono">
          <div className="font-normal text-fg-3">{t('copyright', { year: currentYear })}</div>
          <div className="text-[11px] text-fg-4">
            MiracBirben &bull; TEKNOFEST 2027
          </div>
        </div>

      </div>

    </footer>
  );
}
