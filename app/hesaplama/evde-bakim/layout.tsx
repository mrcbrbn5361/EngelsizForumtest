import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('calcAylik.homeCare.meta');
  const url = 'https://engelsizforum.com/hesaplama/evde-bakim';

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: t('title'),
      description: t('ogDescription'),
      url,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('twitterTitle'),
      description: t('twitterDescription'),
    },
  };
}

export default function EvdeBakimLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
