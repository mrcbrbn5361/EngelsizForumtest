import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('calcVergi.incomeTax.meta');

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com/hesaplama/vergi-indirimi',
    },
    openGraph: {
      title: t('title'),
      description: t('shortDescription'),
      url: 'https://engelsizforum.com/hesaplama/vergi-indirimi',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('twitterTitle'),
      description: t('shortDescription'),
    },
  };
}

export default function VergiIndirimiLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
