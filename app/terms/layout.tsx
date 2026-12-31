import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('siteInfo.layouts.terms');
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: 'https://engelsizforum.com/terms',
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: 'https://engelsizforum.com/terms',
      type: 'website',
    },
  };
}

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
