'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Percent, 
  Car, 
  Receipt, 
  Home, 
  Users, 
  Briefcase, 
  Calendar,
  Calculator,
  ChevronRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

import { useTranslations } from 'next-intl';

interface ToolItem {
  id: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  hasBadge?: boolean;
}

const TOOLS: ToolItem[] = [
  { id: 'balthazard', href: '/hesaplama/balthazard', icon: Percent, hasBadge: true },
  { id: 'otv', href: '/hesaplama/otv', icon: Car, hasBadge: true },
  { id: 'vergi-indirimi', href: '/hesaplama/vergi-indirimi', icon: Receipt, hasBadge: true },
  { id: 'evde-bakim', href: '/hesaplama/evde-bakim', icon: Home, hasBadge: true },
  { id: 'engelli-ayligi', href: '/hesaplama/engelli-ayligi', icon: Users, hasBadge: true },
  { id: 'kidem-ihbar', href: '/hesaplama/kidem-ihbar', icon: Briefcase, hasBadge: true },
  { id: 'erken-emeklilik', href: '/hesaplama/erken-emeklilik', icon: Calendar, hasBadge: true },
];

export default function HesaplamaNav({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useTranslations('calcHub.nav');

  // Aktif sayfa başlığı tespiti (Breadcrumb için)
  const currentTool = TOOLS.find(tool => tool.href === pathname);
  const isHubPage = pathname === '/hesaplama';

  // If on main hub, render page directly to prevent double breadcrumb and double sidebar
  if (isHubPage) {
    return <div className="w-full">{children}</div>;
  }

  return (
    <div className="w-full flex flex-col gap-5 max-w-7xl mx-auto">
      
      {/* 1. ÜST BİLGİ VE BREADCRUMB ÇUBUĞU */}
      <div className="bg-surface-raised border border-line rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 font-medium text-fg-4" aria-label={t('breadcrumbLabel')}>
          <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 font-semibold transition-colors">
            {t('home')}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-fg-6" />
          <Link 
            href="/hesaplama" 
            className={`hover:text-indigo-400 light:hover:text-indigo-700 transition-colors ${isHubPage ? 'font-bold text-indigo-400 light:text-indigo-700' : ''}`}
          >
            {t('hub')}
          </Link>
          {currentTool && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-fg-6" />
              <span className="font-semibold text-fg-2">
                {t(`tools.${currentTool.id}.name`)}
              </span>
            </>
          )}
        </nav>

        {/* Güncellik Rozeti */}
        <div className="flex items-center gap-2 font-medium">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-950/60 light:bg-emerald-50/60 text-emerald-300 light:text-emerald-700 border border-emerald-800 text-[11px] font-mono uppercase tracking-wider">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-700" />
            <span>{t('badge')}</span>
          </span>
          <span className="hidden sm:inline-block text-slate-700">|</span>
          <span className="hidden sm:inline-block text-fg-4 text-xs">
            {t('sources')}
          </span>
        </div>
      </div>

      {/* 2. ANA DÜZEN: SIDEBAR + İÇERİK ALANI */}
      <div className="flex flex-col lg:flex-row gap-6 items-start w-full">
        
        {/* SIDEBAR */}
        <aside className="w-full lg:w-72 shrink-0">
          <div className="bg-surface-raised rounded-lg border border-line overflow-hidden">
            
            {/* Sidebar Başlığı */}
            <div className="bg-surface-hover text-fg px-4 py-3 flex items-center justify-between border-b border-line">
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider font-heading">
                <Calculator className="w-4 h-4 text-indigo-400 light:text-indigo-700" />
                <span>{t('sidebarTitle')}</span>
              </div>
              <span className="text-[10px] bg-indigo-950/80 light:bg-indigo-50/80 border border-indigo-800/60 px-2 py-0.5 rounded font-mono font-medium text-indigo-300 light:text-indigo-700">
                {t('toolCount', { count: TOOLS.length })}
              </span>
            </div>

            {/* Mobilde Yatay Kaydırma / Masaüstünde Dikey Liste */}
            <nav className="flex flex-row lg:flex-col overflow-x-auto lg:overflow-x-visible divide-x lg:divide-x-0 lg:divide-y divide-line/70 p-1.5 lg:p-0">
              
              {/* Ana Hub Bağlantısı */}
              <Link
                href="/hesaplama"
                className={`shrink-0 lg:shrink flex items-center justify-between px-3.5 py-2.5 text-xs font-medium transition-all rounded-md lg:rounded-none whitespace-nowrap lg:whitespace-normal min-h-[38px] ${
                  isHubPage
                    ? 'bg-indigo-950/50 light:bg-indigo-50/50 text-indigo-300 light:text-indigo-700 border-l-0 lg:border-l-2 lg:border-indigo-400 light:lg:border-indigo-700'
                    : 'text-fg-3 hover:bg-surface-hover hover:text-fg'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Calculator className={`w-4 h-4 shrink-0 ${isHubPage ? 'text-indigo-400 light:text-indigo-700' : 'text-fg-4'}`} />
                  <span>{t('allTools')}</span>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono uppercase ${
                  isHubPage ? 'bg-indigo-900/60 light:bg-indigo-100/60 text-indigo-200 light:text-indigo-800' : 'bg-surface-hover text-fg-4'
                }`}>
                  {t('hubTag')}
                </span>
              </Link>

              {/* 7 Adet Hesaplama Aracı Menü Öğesi */}
              {TOOLS.map((tool) => {
                const Icon = tool.icon;
                const isActive = pathname === tool.href;

                return (
                  <Link
                    key={tool.id}
                    href={tool.href}
                    className={`shrink-0 lg:shrink flex items-center justify-between px-3.5 py-2.5 text-xs font-medium transition-all rounded-md lg:rounded-none whitespace-nowrap lg:whitespace-normal min-h-[38px] ${
                      isActive
                        ? 'bg-indigo-950/50 light:bg-indigo-50/50 text-indigo-300 light:text-indigo-700 border-l-0 lg:border-l-2 lg:border-indigo-400 light:lg:border-indigo-700 font-semibold'
                        : 'text-fg-3 hover:bg-surface-hover hover:text-fg'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-400 light:text-indigo-700' : 'text-fg-4'}`} />
                      <span className="truncate">{t(`tools.${tool.id}.name`)}</span>
                    </div>

                    {tool.hasBadge && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono shrink-0 ml-2 hidden sm:inline-block border ${
                        isActive 
                          ? 'bg-indigo-900/60 light:bg-indigo-100/60 text-indigo-200 light:text-indigo-800 border-indigo-700/60' 
                          : 'bg-surface-hover text-fg-4 border-line'
                      }`}>
                        {t(`tools.${tool.id}.badge`)}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Sidebar Alt Bilgi Kutusu */}
            <div className="hidden lg:block p-3.5 bg-surface-hover/60 border-t border-line text-[11px] text-fg-4 leading-relaxed font-normal">
              <div className="flex items-center gap-1.5 font-semibold text-fg-2 mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-700" />
                <span>{t('safeTitle')}</span>
              </div>
              {t('safeText')}
            </div>

          </div>
        </aside>

        {/* ANA İÇERİK ALANI */}
        <section className="flex-1 w-full min-w-0">
          {children}
        </section>

      </div>

    </div>
  );
}
