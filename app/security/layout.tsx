import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('siteInfo.layouts.security');
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com/security',
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: 'https://engelsizforum.com/security',
      type: 'website',
    },
  };
}

export default function SecurityLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
