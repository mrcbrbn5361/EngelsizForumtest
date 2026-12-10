'use client';

import React from 'react';
import { SiteLayout } from '@/components/layout/site-layout';
import { 
  ShieldCheck, Accessibility, Keyboard, 
  Monitor, Sparkles, CheckCircle2, AlertCircle, 
  MessageSquare, ArrowRight, ChevronRight, Mail,
  Eye, MousePointer, Type, Smartphone
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

const STANDARDS = [
  { id: 'vision', icon: Eye },
  { id: 'keyboard', icon: Keyboard },
  { id: 'screenReader', icon: Monitor },
] as const;

const TECH_ROWS = ['windows', 'apple', 'android', 'browsers'] as const;

export default function AccessibilityStatementPage() {
  const t = useTranslations('siteInfo.accessibility');
  return (
    <SiteLayout>
      <div className="flex-1 w-full text-slate-800 dark:text-slate-200 space-y-6">
        
        {/* Breadcrumb */}
        <div className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 shadow-xs">
          <Link href="/" className="hover:text-sky-600 transition-colors font-bold">{t('breadcrumbHome')}</Link>
          <ChevronRight size={14} className="text-slate-400" />
          <span className="text-slate-950 dark:text-white font-extrabold">{t('breadcrumbCurrent')}</span>
        </div>

        {/* HERO SECTION */}
        <section className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-900 dark:text-sky-300 border border-sky-300 dark:border-sky-800 text-xs font-black uppercase tracking-wider">
              <ShieldCheck size={14} /> {t('badge')}
            </div>
            
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-slate-950 dark:text-white">
              {t('title')}
            </h1>
            
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium leading-relaxed max-w-2xl">
              {t('intro')}
            </p>
          </div>
        </section>

        {/* CORE STANDARDS GRID */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STANDARDS.map((item) => (
            <div key={item.id}  className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold">
                <item.icon size={20} />
              </div>
              <h2 className="text-sm font-black text-slate-950 dark:text-white uppercase tracking-wide">
                {t(`standards.${item.id}.title`)}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                {t(`standards.${item.id}.desc`)}
              </p>
            </div>
          ))}
        </section>

        {/* ASSISTIVE TECH TABLE */}
        <section className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-black text-slate-950 dark:text-white             tracking-tight">{t('tech.title')}</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{t('tech.desc')}</p>
          </div>

          <div className="overflow-x-auto border-2 border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 shadow-xs">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b-2 border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-300">{t('tech.colPlatform')}</th>
                  <th className="px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-300">{t('tech.colTool')}</th>
                  <th className="px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-300 text-right">{t('tech.colStatus')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {TECH_ROWS.map((row) => (
                  <tr key={row}  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 text-xs font-bold text-slate-900 dark:text-white">{t(`tech.rows.${row}.plat`)}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-600 dark:text-slate-400">{t(`tech.rows.${row}.tool`)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-md text-[11px] font-bold border border-emerald-300 dark:border-emerald-800">
                        <CheckCircle2 size={12} /> {t(`tech.rows.${row}.status`)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FEEDBACK SECTION */}
        <section className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row gap-6 items-center justify-between">
          <div className="space-y-2 max-w-xl text-center md:text-left">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950 border border-sky-200 dark:border-sky-800 flex items-center justify-center text-sky-700 dark:text-sky-300 mx-auto md:mx-0">
              <MessageSquare size={18} />
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-950 dark:text-white             tracking-tight">{t('feedback.title')}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                          {t('feedback.desc')}
            </p>
            <div className="flex items-center justify-center md:justify-start gap-2 pt-1 text-xs text-sky-700 dark:text-sky-400 font-bold">
              <Mail size={14} />
              <a href="mailto:miracbirben@gmail.com" className="hover:underline">miracbirben@gmail.com</a>
            </div>
          </div>

          <div className="shrink-0">
            <Link 
              href="/profile" 
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 hover:bg-sky-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition"
            >
              {t('feedback.cta')}
            </Link>
          </div>
        </section>

      </div>
    </SiteLayout>
  );
}
