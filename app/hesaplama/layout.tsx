import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import HesaplamaNav from '@/components/hesaplama/hesaplama-nav';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('calcHub.metadata');
  const title = t('title');
  const description = t('description');

  return {
    title,
    description,
    alternates: {
      canonical: 'https://engelsizforum.com/hesaplama',
    },
    openGraph: {
      title,
      description,
      url: 'https://engelsizforum.com/hesaplama',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default function HesaplamaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <HesaplamaNav>{children}</HesaplamaNav>;
}
