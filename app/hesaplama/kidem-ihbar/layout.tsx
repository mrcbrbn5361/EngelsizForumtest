import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizedSocialMeta } from '@/lib/localized-social-meta';

export async function generateMetadata(): Promise<Metadata> {
  const [t,locale] = await Promise.all([getTranslations('calcEmeklilik.severance.meta'),getLocale()]);
  return localizedSocialMeta(locale,'/hesaplama/kidem-ihbar',{title:t('title'),description:t('description'),ogDescription:t('ogDescription'),twitterTitle:t('twitterTitle'),twitterDescription:t('twitterDescription')});
}

export default function KidemIhbarLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
