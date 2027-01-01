'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { Languages } from 'lucide-react';
import { LOCALE_COOKIE, type Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

// Language names are shown in their own language, so they are not part of the message files.
const TARGETS: Record<Locale, { next: Locale; short: string; label: string }> = {
  tr: { next: 'en', short: 'EN', label: 'Switch to English' },
  en: { next: 'tr', short: 'TR', label: 'Türkçeye geç' },
};

/**
 * Toggles the site language between Turkish and English by saving the choice in a cookie.
 * The label is written in the language being switched to so its readers can understand it.
 */
export function LanguageSwitcher({ className, codeClassName }: { className?: string; codeClassName?: string }) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const target = TARGETS[locale] ?? TARGETS.tr;

  const switchLanguage = () => {
    document.cookie = `${LOCALE_COOKIE}=${target.next}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={switchLanguage}
      lang={target.next}
      aria-label={target.short+', '+target.label}
      title={target.label}
      className={cn(
        'h-9 px-2.5 rounded-md border border-line bg-surface-raised text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 text-xs font-bold',
        className
      )}
    >
      <Languages size={14} className="text-indigo-400 light:text-indigo-700" aria-hidden="true" />
      <span aria-hidden="true" className={codeClassName}>{target.short}</span>
    </button>
  );
}
