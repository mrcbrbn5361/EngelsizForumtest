import { useLocale } from 'next-intl';
import { enUS, tr } from 'date-fns/locale';
import { INTL_LOCALE_TAGS, type Locale } from '@/i18n/config';

/**
 * date-fns locale object matching the active site language.
 */
export function useDateLocale() {
  return useLocale() === 'en' ? enUS : tr;
}

/**
 * BCP 47 tag ("tr-TR" / "en-US") for Intl and toLocale* formatting in the active language.
 */
export function useIntlLocale(): string {
  return INTL_LOCALE_TAGS[useLocale() as Locale] ?? INTL_LOCALE_TAGS.tr;
}
