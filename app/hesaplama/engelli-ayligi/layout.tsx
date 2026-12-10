import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('calcAylik.disabilityPension.meta');
  const url = 'https://engelsizforum.com/hesaplama/engelli-ayligi';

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

export default function EngelliAyligiLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
