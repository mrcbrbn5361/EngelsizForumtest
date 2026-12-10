import React from 'react';
import Link from 'next/link';
import { SiteLayout } from '@/components/layout/site-layout';
import { 
  Calculator, 
  Car, 
  Clock, 
  Cpu, 
  Settings, 
  Activity, 
  ArrowRight, 
  BookOpen, 
  Sparkles,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('siteInfo.tools');
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
  };
}

export default async function ToolsHubPage() {
  const t = await getTranslations('siteInfo.tools');
  const tools = [
    {
      id: 'otv',
      icon: Car,
      href: '/hesaplama#otv-calculator',
      color: 'from-blue-500/20 to-cyan-500/20 text-sky-400 light:text-sky-700 border-sky-500/30'
    },
    {
      id: 'pension',
      icon: Clock,
      href: '/hesaplama#pension-calculator',
      color: 'from-emerald-500/20 to-teal-500/20 text-emerald-400 light:text-emerald-700 border-emerald-500/30'
    },
    {
      id: 'webmcp',
      icon: Cpu,
      href: '/webmcp',
      color: 'from-purple-500/20 to-pink-500/20 text-purple-400 light:text-purple-700 border-purple-500/30'
    },
    {
      id: 'settings',
      icon: Settings,
      href: '/accessibility-settings',
      color: 'from-amber-500/20 to-orange-500/20 text-amber-400 light:text-amber-800 border-amber-500/30'
    },
    {
      id: 'visitors',
      icon: Activity,
      href: '/visitor-stats',
      color: 'from-rose-500/20 to-red-500/20 text-rose-400 light:text-rose-700 border-rose-500/30'
    },
    {
      id: 'standards',
      icon: ShieldCheck,
      href: '/accessibility',
      color: 'from-indigo-500/20 to-blue-500/20 text-indigo-400 light:text-indigo-700 border-indigo-500/30'
    }
  ];

  return (
    <SiteLayout>
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-10">
        
        {/* Header Breadcrumbs */}
        <nav aria-label={t('breadcrumbLabel')} className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">{t('breadcrumbHome')}</Link>
          <span>/</span>
          <span className="text-foreground font-semibold" aria-current="page">{t('breadcrumbCurrent')}</span>
        </nav>

        {/* Hero Section */}
        <div className="space-y-4 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 light:text-sky-700 text-xs font-bold uppercase tracking-wider">
            <Zap className="size-3.5" />
            <span>{t('badge')}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {t('title')}
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            {t('intro')}
          </p>
        </div>

        {/* Tools Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.id}
                href={tool.href}
                className="group relative flex flex-col justify-between p-6 rounded-2xl bg-card border border-border/80 hover:border-sky-500/50 hover:shadow-lg transition-all duration-200"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`p-3 rounded-xl bg-gradient-to-br ${tool.color} border`}>
                      <Icon className="size-6" />
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-muted text-muted-foreground border border-border/60">
                      {t(`items.${tool.id}.badge`)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-lg font-bold text-foreground group-hover:text-sky-400 light:group-hover:text-sky-700 transition-colors">
                      {t(`items.${tool.id}.title`)}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {t(`items.${tool.id}.description`)}
                    </p>
                  </div>
                </div>

                <div className="pt-6 mt-4 border-t border-border/40 flex items-center justify-between text-xs font-semibold text-sky-400 light:text-sky-700">
                  <span>{t('launch')}</span>
                  <ArrowRight className="size-4 transform group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Disclaimer Card */}
        <div className="p-6 rounded-2xl bg-muted/40 border border-border/60 space-y-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Sparkles className="size-4 text-sky-400 light:text-sky-700" />
            <span>{t('disclaimer.title')}</span>
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t('disclaimer.text')}
          </p>
        </div>

      </div>
    </SiteLayout>
  );
}

