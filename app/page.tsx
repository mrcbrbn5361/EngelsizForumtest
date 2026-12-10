import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ForumIndex } from '@/components/forum/forum-index';
import HomeSeoKnowledgeBase from '@/components/forum/home-seo-knowledge-base';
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
    <div className="w-full space-y-12">
      {/* 1. Official Sponsors Banner */}
      <SponsorSection />

      {/* 2. Forum Directory & Discussions */}
      <ForumIndex />

      {/* 3. Legislation & SEO Knowledge Base */}
      <HomeSeoKnowledgeBase />
    </div>
  );
}
