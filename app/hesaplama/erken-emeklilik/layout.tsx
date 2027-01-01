import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizedSocialMeta } from '@/lib/localized-social-meta';

export async function generateMetadata(): Promise<Metadata> {
  const [t,locale] = await Promise.all([getTranslations('calcEmeklilik.earlyRetirement.meta'),getLocale()]);
  return localizedSocialMeta(locale,'/hesaplama/erken-emeklilik',{title:t('title'),description:t('description'),twitterTitle:t('twitterTitle'),twitterDescription:t('twitterDescription')});
}

export default function ErkenEmeklilikLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
