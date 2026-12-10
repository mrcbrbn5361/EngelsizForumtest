import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('calcEmeklilik.severance.meta');
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com/hesaplama/kidem-ihbar',
    },
    openGraph: {
      title: t('title'),
      description: t('ogDescription'),
      url: 'https://engelsizforum.com/hesaplama/kidem-ihbar',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('twitterTitle'),
      description: t('twitterDescription'),
    },
  };
}

export default function KidemIhbarLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
