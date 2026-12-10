'use client';

export const dynamic = 'force-dynamic';

import React from 'react';
import Link from 'next/link';
import { 
  Percent, 
  Car, 
  Receipt, 
  Home, 
  Calendar, 
  ArrowRight
} from 'lucide-react';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import { useTranslations } from 'next-intl';

interface ToolItem {
  id: string;
  href: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
}

const TOOLS: ToolItem[] = [
  { id: 'balthazard', href: '/hesaplama/balthazard', icon: Percent },
  { id: 'otv', href: '/hesaplama/otv', icon: Car },
  { id: 'erken-emeklilik', href: '/hesaplama/erken-emeklilik', icon: Calendar },
  { id: 'vergi-indirimi', href: '/hesaplama/vergi-indirimi', icon: Receipt },
  { id: 'engelli-ayligi', href: '/hesaplama/engelli-ayligi', icon: Home },
];

const KEY_POINT_IDS = ['point1', 'point2', 'point3'] as const;

export default function HesaplamaIndexPage() {
  const t = useTranslations('calcHub.hub');

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-fg-4 font-mono">
        <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 transition-colors">
          {t('breadcrumbForum')}
        </Link>
        <span className="text-fg-6">/</span>
        <span className="text-fg-2 font-semibold">{t('breadcrumbCurrent')}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-6">
          <div className="pb-4 border-b border-line">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-fg font-heading">
              {t('title')}
            </h1>
            <p className="text-sm text-fg-3 mt-1 font-normal">
              {t('subtitle')}
            </p>
          </div>

          {/* Tools List */}
          <div className="divide-y divide-line/80 bg-surface-raised border border-line rounded-lg p-5">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <div key={tool.href} className="py-5 first:pt-0 last:pb-0 space-y-2 group">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <div className="w-8 h-8 rounded-md bg-surface-hover border border-line flex items-center justify-center text-indigo-400 light:text-indigo-700 shrink-0">
                          <Icon size={16} />
                        </div>
                        <Link 
                          href={tool.href}
                          className="text-base sm:text-lg font-bold text-fg group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors font-heading"
                        >
                          {t(`tools.${tool.id}.title`)}
                        </Link>
                        <span className="text-[11px] font-mono font-medium text-indigo-300 light:text-indigo-700 bg-indigo-950/50 light:bg-indigo-50/50 border border-indigo-800/60 px-2 py-0.5 rounded">
                          {t(`tools.${tool.id}.tag`)}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-fg-4">
                        {t(`tools.${tool.id}.legislation`)}
                      </div>
                    </div>

                    <Link
                      href={tool.href}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-surface-hover border border-line hover:bg-indigo-600 hover:border-indigo-500 hover:text-white text-xs font-medium text-fg-2 shrink-0 transition-colors"
                    >
                      <span>{t('calculate')}</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>

                  <p className="text-xs sm:text-sm text-fg-3 leading-relaxed max-w-2xl font-normal">
                    {t(`tools.${tool.id}.description`)}
                  </p>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-fg-4">
                    {KEY_POINT_IDS.map((pointId) => (
                      <span key={pointId} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 light:bg-indigo-700" />
                        <span className="text-fg-3">{t(`tools.${tool.id}.${pointId}`)}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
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
