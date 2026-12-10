import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { LOCALE_COOKIE, isLocale, pickLocaleFromHeader } from '@/i18n/config';
import { messages } from '@/messages';

/**
 * Resolves the language per request: saved choice (cookie) first, then the browser's
 * Accept-Language, then Turkish.
 */
export default getRequestConfig(async () => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : pickLocaleFromHeader((await headers()).get('accept-language'));

  return { locale, messages: messages[locale] };
});
