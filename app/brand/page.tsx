import React from 'react';
import { SiteLayout } from '@/components/layout/site-layout';
import Image from 'next/image';
import { Download, ExternalLink, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata() {
  const t = await getTranslations('siteInfo.brand');
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
  };
}

export default async function BrandPage() {
  const t = await getTranslations('siteInfo.brand');
  const assets = [
    {
      id: 'logo',
      file: '/logo.png',
      width: 512,
      height: 512,
      displaySize: 'w-24 h-24 sm:w-32 sm:h-32',
    },
    {
      id: 'og',
      file: '/og-image.png',
      width: 1200,
      height: 630,
      displaySize: 'w-full max-w-lg aspect-[1200/630]',
    },
    {
      id: 'apple',
      file: '/apple-icon.png',
      width: 180,
      height: 180,
      displaySize: 'w-20 h-20 sm:w-24 sm:h-24',
    },
    {
      id: 'pwa',
      file: '/icon.png',
      width: 192,
      height: 192,
      displaySize: 'w-20 h-20 sm:w-24 sm:h-24',
    },
    {
      id: 'favicon',
      file: '/favicon.png',
      width: 48,
      height: 48,
      displaySize: 'w-12 h-12',
    },
  ];

  return (
    <SiteLayout>
      <div className="vibe-container py-8 sm:py-12 space-y-8">
        {/* Header */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-400 light:text-sky-700 text-xs font-semibold">
            <Sparkles size={14} />
            <span>{t('badge')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-fg-1 tracking-tight">
            {t('title')}
          </h1>
          <p className="text-fg-4 text-sm max-w-2xl">
            {t('intro')}
          </p>
        </div>

        {/* Live Asset Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {assets.map((asset) => (
            <div
              key={asset.file}
              className="p-5 sm:p-6 bg-surface-raised/90 backdrop-blur-md rounded-2xl border border-white/[0.08] shadow-lg flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-fg-1 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-sky-400 light:text-sky-700" />
                    {t(`assets.${asset.id}.name`)}
                  </h2>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.05] text-fg-4 border border-white/[0.06]">
                    {asset.width}x{asset.height}
                  </span>
                </div>
                <p className="text-xs text-fg-4">{t(`assets.${asset.id}.desc`)}</p>
              </div>

              {/* Preview Container */}
              <div className="p-4 rounded-xl bg-surface border border-white/[0.06] flex items-center justify-center min-h-[140px] overflow-hidden">
                <div className={`relative ${asset.displaySize} rounded-lg overflow-hidden flex items-center justify-center bg-slate-900/50`}>
                  <Image
                    src={asset.file}
                    alt={t(`assets.${asset.id}.name`)}
                    width={asset.width}
                    height={asset.height}
                    className="object-contain w-full h-full"
                    unoptimized
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2">
                <a
                  href={asset.file}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 light:text-sky-700 border border-sky-500/20 text-xs font-semibold transition-colors"
                >
                  <ExternalLink size={14} />
                  {t('openInNewTab')}
                </a>
                <a
                  href={asset.file}
                  download
                  className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-fg-3 border border-white/[0.08] text-xs font-medium transition-colors"
                >
                  <Download size={14} />
                  {t('download')}
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SiteLayout>
  );
}
