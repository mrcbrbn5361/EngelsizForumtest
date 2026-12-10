import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('calcBalthazard.metadata');

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com/hesaplama/balthazard',
    },
    openGraph: {
      title: t('title'),
      description: t('ogDescription'),
      url: 'https://engelsizforum.com/hesaplama/balthazard',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('twitterTitle'),
      description: t('ogDescription'),
    },
  };
}

export default function BalthazardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
