import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizedSocialMeta } from '@/lib/localized-social-meta';

export async function generateMetadata(): Promise<Metadata> {
  const [t,locale] = await Promise.all([getTranslations('calcBalthazard.metadata'),getLocale()]);
  return localizedSocialMeta(locale,'/hesaplama/balthazard',{title:t('title'),description:t('description'),ogDescription:t('ogDescription'),twitterTitle:t('twitterTitle'),twitterDescription:t('ogDescription')});
}

export default function BalthazardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
