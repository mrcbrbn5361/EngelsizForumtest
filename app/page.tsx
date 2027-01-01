import React from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizedSocialMeta } from '@/lib/localized-social-meta';
import { ForumIndex } from '@/components/forum/forum-index';
import { SponsorSection } from '@/components/layout/sponsor-section';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [t,locale] = await Promise.all([getTranslations('home.metadata'),getLocale()]);
  return localizedSocialMeta(locale,'/',{title:t('title'),description:t('description')});
}

export default function HomePage() {
  return (
    <div className="w-full space-y-6">
      <ForumIndex />
      <SponsorSection />
    </div>
  );
}
