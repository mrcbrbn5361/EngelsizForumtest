import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { formatPageTitle, pageTitleKeys, type PageTitlePath } from '@/lib/page-titles';

export function PageTitleLayout({ children }: { children: React.ReactNode }) {
  return children;
}

export async function getPageMetadata(path: PageTitlePath): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: { absolute: formatPageTitle(t(pageTitleKeys[path])) } };
}
