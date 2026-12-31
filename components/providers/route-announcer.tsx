'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useState } from 'react';
import { formatPageTitle, pageTitleKeys, type PageTitlePath } from '@/lib/page-titles';

/**
 * Next.js geçişi duyururken sunucu başlığı henüz gelmemiş olabilir.
 * Mevcut başlığı günceller, başlık yoksa sunucu yanıtına kadar geçici bir öğe kullanır.
 */
function PendingPageTitle({ path }: { path: PageTitlePath }) {
  const t = useTranslations('nav');
  const title = formatPageTitle(t(pageTitleKeys[path]));
  const searchParams = useSearchParams();

  useLayoutEffect(() => {
    if (document.title === title) return;
    if (document.querySelector('head > title, body > title')) {
      document.title = title;
      return;
    }

    const pending = document.createElement('title');
    pending.textContent = title;
    document.head.prepend(pending);

    const observer = new MutationObserver(() => {
      const titles = document.head.querySelectorAll('title');
      if (Array.from(titles).some(node => node !== pending && node.textContent === title)) cleanup();
    });
    function cleanup() {
      observer.disconnect();
      pending.remove();
    }
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return cleanup;
  }, [title, searchParams]);

  return null;
}

export function RouteAnnouncer() {
  const pathname = usePathname();
  if (Object.hasOwn(pageTitleKeys, pathname)) {
    return <PendingPageTitle path={pathname as PageTitlePath} />;
  }
  return <RouteAnnouncement pathname={pathname} />;
}

function RouteAnnouncement({ pathname }: { pathname: string }) {
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (!pathname) return;
    const timer = setTimeout(() => {
      const title = document.title.split('|')[0].trim();
      const fallback = pathname === '/' ? 'Anasayfa' : 'Sayfa';
      setAnnouncement(`${title || fallback} sayfası yüklendi`);
    }, 400);
    return () => clearTimeout(timer);
  }, [pathname]);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {announcement}
    </div>
  );
}
