import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('calcEmeklilik.earlyRetirement.meta');
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com/hesaplama/erken-emeklilik',
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: 'https://engelsizforum.com/hesaplama/erken-emeklilik',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('twitterTitle'),
      description: t('twitterDescription'),
    },
  };
}

export default function ErkenEmeklilikLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
