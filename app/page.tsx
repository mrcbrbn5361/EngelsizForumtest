import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ForumIndex } from '@/components/forum/forum-index';
import { SponsorSection } from '@/components/layout/sponsor-section';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('home.metadata');

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com',
    },
  };
}

export default function HomePage() {
  return (
    <div className="w-full space-y-10">
      <ForumIndex />
      <SponsorSection />
    </div>
  );
}
