import { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizedSocialMeta } from '@/lib/localized-social-meta';

export async function generateMetadata(): Promise<Metadata> {
  const [t,locale] = await Promise.all([getTranslations('discussions.metadata.list'),getLocale()]);
  return localizedSocialMeta(locale,'/discussions',{title:t('title')+' | EngelsizForum',description:t('description')});
}

export default function DiscussionsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
