import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizedSocialMeta } from '@/lib/localized-social-meta';

export async function generateMetadata(): Promise<Metadata> {
  const [t,locale] = await Promise.all([getTranslations('calcAylik.disabilityPension.meta'),getLocale()]);
  return localizedSocialMeta(locale,'/hesaplama/engelli-ayligi',{title:t('title'),description:t('description'),ogDescription:t('ogDescription'),twitterTitle:t('twitterTitle'),twitterDescription:t('twitterDescription')});
}

export default function EngelliAyligiLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
