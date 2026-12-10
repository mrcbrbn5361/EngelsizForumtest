import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('siteInfo.layouts.communities');
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com/communities',
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      images: ['https://engelsizforum.com/og-image.png'],
    },
  };
}

export default function CommunitiesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
