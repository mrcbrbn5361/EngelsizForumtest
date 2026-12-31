'use client';
import { useLocale } from 'next-intl';

/** Localizes small shared interface strings using the active site locale. */
export function useUiText() {
  const locale = useLocale();
  return (tr: string, en: string) => locale === 'en' ? en : tr;
}
