import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('siteInfo.layouts.accessibility');
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com/accessibility',
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: 'https://engelsizforum.com/accessibility',
      type: 'website',
    },
  };
}

export default function AccessibilityLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
