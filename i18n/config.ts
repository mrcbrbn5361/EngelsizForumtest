export const locales = ['tr', 'en'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'tr';

export const LOCALE_COOKIE = 'NEXT_LOCALE';

/**
 * Locale tags for Intl formatting per supported language.
 */
export const INTL_LOCALE_TAGS: Record<Locale, string> = {
  tr: 'tr-TR',
  en: 'en-US',
};

/**
 * Type guard for the supported site languages.
 */
export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

/**
 * Picks the best supported language from an Accept-Language header.
 * The highest-quality supported language wins; Turkish is used when none matches.
 */
export function pickLocaleFromHeader(header: string | null | undefined): Locale {
  if (!header) return defaultLocale;

  const candidates = header
    .split(',')
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(';');
      const qParam = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const quality = qParam ? Number.parseFloat(qParam.slice(2)) : 1;
      return { primary: tag.trim().toLowerCase().split('-')[0], quality: Number.isNaN(quality) ? 0 : quality, index };
    })
    .filter((c) => c.quality > 0 && isLocale(c.primary))
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  return candidates.length > 0 ? (candidates[0].primary as Locale) : defaultLocale;
}
