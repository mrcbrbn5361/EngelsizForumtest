import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizedSocialMeta } from '@/lib/localized-social-meta';

export async function generateMetadata(): Promise<Metadata> {
  const [t,locale] = await Promise.all([getTranslations('calcVergi.incomeTax.meta'),getLocale()]);
  return localizedSocialMeta(locale,'/hesaplama/vergi-indirimi',{title:t('title'),description:t('description'),ogDescription:t('shortDescription'),twitterTitle:t('twitterTitle'),twitterDescription:t('shortDescription')});
}

export default function VergiIndirimiLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
