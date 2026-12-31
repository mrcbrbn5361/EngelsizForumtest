import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('siteInfo.layouts.tercihler');
  return {
    title: t('title'),
    description: t('description'),
    robots: { index: false, follow: false },
  };
}

/**
 * Layout for the preferences page (metadata only).
 */
export default function TercihlerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
