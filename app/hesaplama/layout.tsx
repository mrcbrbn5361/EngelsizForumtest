import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizedSocialMeta } from '@/lib/localized-social-meta';
import HesaplamaNav from '@/components/hesaplama/hesaplama-nav';

export async function generateMetadata(): Promise<Metadata> {
  const [t,locale] = await Promise.all([getTranslations('calcHub.metadata'),getLocale()]);
  return localizedSocialMeta(locale,'/hesaplama',{title:t('title'),description:t('description')});
}

export default function HesaplamaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <HesaplamaNav>{children}</HesaplamaNav>;
}
