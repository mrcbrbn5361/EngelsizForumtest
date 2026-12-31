'use client';

export const dynamic = 'force-dynamic';

import React from 'react';
import { SiteLayout } from '@/components/layout/site-layout';
import { useAccessibility } from '@/components/providers/accessibility-provider';
import { 
  Accessibility as AccessibilityIcon, 
  Type, 
  Contrast, 
  Zap, 
  Eye, 
  MousePointer2,
  Info,
  ChevronRight,
  Sparkles,
  Check
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

const FONT_SIZE_IDS = ['sm', 'md', 'lg', 'xl'] as const;

export default function AccessibilitySettingsPage() {
  const t = useTranslations('a11y.settings');
  const { updateSettings, ...a11y } = useAccessibility();

  return (
    <SiteLayout>
      <div className="flex-1 w-full bg-surface text-fg-1">
        
        {/* --- HEADER --- */}
        <section className="relative py-10 md:py-14 border-b border-white/[0.08] bg-gradient-to-b from-sky-500/[0.04] via-transparent to-transparent">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
            {/* Breadcrumb */}
            <nav aria-label={t('breadcrumbLabel')} className="flex items-center gap-2 text-xs text-fg-4 mb-6">
              <Link href="/" className="hover:text-sky-400 light:hover:text-sky-700 transition-colors">{t('home')}</Link>
              <ChevronRight size={14} className="text-fg-6" />
              <span className="text-fg-2 font-medium">{t('breadcrumbCurrent')}</span>
            </nav>

            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 light:text-sky-700 text-xs font-semibold">
                <Sparkles size={14} /> {t('badge')}
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-fg-1">
                {t('heading')}
              </h1>
              <p className="text-xs sm:text-sm text-fg-4 font-normal max-w-2xl leading-relaxed">
                {t('intro')}
              </p>
            </div>
          </div>
        </section>

        {/* --- SETTINGS BODY --- */}
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-4xl space-y-8">
          
          {/* Visual Preferences Section */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-400 light:text-sky-700">
              <Eye size={15} />
              <span>{t('visualSection')}</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SettingsCard 
                icon={<Contrast size={18} />}
                title={t('cards.highContrast.title')}
                description={t('cards.highContrast.description')}
                active={a11y.highContrast}
                onClick={() => updateSettings({ highContrast: !a11y.highContrast })}
              />
              <SettingsCard 
                icon={<Type size={18} />}
                title={t('cards.dyslexicFont.title')}
                description={t('cards.dyslexicFont.description')}
                active={a11y.dyslexicFont}
                onClick={() => updateSettings({ dyslexicFont: !a11y.dyslexicFont })}
              />
              <SettingsCard 
                icon={<Zap size={18} />}
                title={t('cards.bionicReading.title')}
                description={t('cards.bionicReading.description')}
                active={a11y.bionicReading}
                onClick={() => updateSettings({ bionicReading: !a11y.bionicReading })}
              />
              <SettingsCard 
                icon={<MousePointer2 size={18} />}
                title={t('cards.reducedMotion.title')}
                description={t('cards.reducedMotion.description')}
                active={a11y.reducedMotion}
                onClick={() => updateSettings({ reducedMotion: !a11y.reducedMotion })}
              />
            </div>
          </section>

          {/* Text Size Scaling */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-400 light:text-sky-700">
              <Type size={15} />
              <span>{t('textSection')}</span>
            </div>

            <div className="bg-surface-raised/80 border border-white/[0.08] rounded-2xl p-5 sm:p-6 backdrop-blur-md">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-fg-2">{t('fontScale.title')}</p>
                  <p className="text-xs text-fg-4">{t('fontScale.description')}</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full sm:w-auto">
                  {FONT_SIZE_IDS.map((id) => {
                    const isSelected = a11y.fontSize === id;
                    return (
                      <button
                        key={id}
                        onClick={() => updateSettings({ fontSize: id })}
                        className={`px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold transition-all border cursor-pointer ${
                          isSelected 
                            ? 'bg-sky-600 text-white border-sky-500 shadow-sm' 
                            : 'bg-slate-900/60 border-white/[0.06] text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                        aria-pressed={isSelected}
                      >
                        {t(`fontScale.sizes.${id}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* WCAG Info Box */}
          <div className="bg-sky-500/10 border border-sky-500/20 rounded-2xl p-4 sm:p-5 flex gap-3.5 items-start">
            <Info className="text-sky-400 light:text-sky-700 shrink-0 mt-0.5" size={18} />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-fg-2">{t('compliance.title')}</p>
              <p className="text-xs font-normal text-fg-4 leading-relaxed">
                {t.rich('compliance.body', {
                  strong: (chunks) => <strong className="text-sky-300 light:text-sky-700 font-semibold">{chunks}</strong>,
                  link: (chunks) => <Link href="/accessibility" className="text-sky-400 light:text-sky-700 hover:underline">{chunks}</Link>,
                })}
              </p>
            </div>
          </div>

        </div>

      </div>
    </SiteLayout>
  );
}

function SettingsCard({ 
  icon, 
  title, 
  description, 
  active, 
  onClick 
}: { 
  icon: React.ReactNode; 
  title: string; 
  description: string; 
  active: boolean; 
  onClick: () => void; 
}) {
  return (
    <button 
      onClick={onClick}
      className={`p-5 rounded-2xl text-left space-y-3 transition-all border cursor-pointer backdrop-blur-md ${
        active 
          ? 'border-sky-500/50 bg-surface-raised shadow-sm ring-1 ring-sky-500/30' 
          : 'border-white/[0.08] bg-surface-raised/80 hover:border-sky-500/30 hover:bg-surface-raised'
      }`}
      aria-pressed={active}
    >
      <div className="flex items-center justify-between">
        <div className={`p-2 rounded-xl transition-colors ${active ? 'bg-sky-500/20 text-sky-400 light:text-sky-700 border border-sky-500/30' : 'bg-slate-900/60 text-slate-400 border border-white/[0.06]'}`}>
          {icon}
        </div>
        <div className={`w-9 h-5 rounded-full transition-colors relative border ${active ? 'bg-sky-600 border-sky-500' : 'bg-slate-800 border-slate-700'}`}>
          <div className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white transition-all shadow-xs ${active ? 'right-0.5' : 'left-0.5'}`} />
        </div>
      </div>
      <div className="space-y-1">
        <h3 className="text-xs sm:text-sm font-bold text-fg-1">{title}</h3>
        <p className="text-xs text-fg-4 leading-relaxed font-normal">{description}</p>
      </div>
    </button>
  );
}
