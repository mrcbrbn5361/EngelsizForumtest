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

  // A language range may have an optional quality value between 0 and 1,
  // with at most three fractional digits. Do not let parseFloat accept
  // invalid values such as "2", "Infinity" or "0.9junk".
  const candidates = header
    .split(',')
    .flatMap((part, index) => {
      const [tag, ...params] = part.trim().split(';');
      const language = tag.trim().toLowerCase();
      // Match a well-formed basic language range (e.g. en-GB or tr-TR).
      // Unsupported languages and the wildcard never create a new UI locale.
      if (!/^[a-z]{1,8}(?:-[a-z0-9]{1,8})*$/.test(language)) return [];
      const primary = language.split('-')[0];
      if (!isLocale(primary)) return [];
      if (params.length > 1) return [];
      const match = params.length
        ? /^q\s*=\s*(0(?:\.[0-9]{0,3})?|1(?:\.0{0,3})?)$/i.exec(params[0].trim())
        : null;
      if (params.length && !match) return [];
      const quality = match ? Number(match[1]) : 1;
      return quality > 0 ? [{primary, quality, index}] : [];
    })
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  return candidates[0]?.primary ?? defaultLocale;
}

/** Only exactly supported, explicitly saved choices override browser negotiation. */
export function resolveRequestLocale(saved: unknown, header: string | null | undefined): Locale {
  return isLocale(saved) ? saved : pickLocaleFromHeader(header);
}
