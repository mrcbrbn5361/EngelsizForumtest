import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('siteInfo.layouts.brand');
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com/brand',
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: 'https://engelsizforum.com/brand',
      type: 'website',
    },
  };
}

export default function BrandLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
