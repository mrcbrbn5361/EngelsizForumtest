import { createTranslator } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import tr from '@/messages/tr/nav.json';
import en from '@/messages/en/nav.json';
import { generateMetadata as login } from '@/app/login/layout';
import { generateMetadata as register } from '@/app/register/layout';
import { generateMetadata as messages } from '@/app/messages/layout';
import { generateMetadata as search } from '@/app/search/layout';
import { generateMetadata as newTopic } from '@/app/discussions/new/layout';
import { generateMetadata as profile } from '@/app/profile/layout';

const { translate } = vi.hoisted(() => ({ translate: vi.fn() }));
vi.mock('next-intl/server', () => ({ getTranslations: translate }));

describe('page titles', () => {
  it.each([
    { route: '/login', metadata: login, tr: 'Giriş Yap', en: 'Sign in' },
    { route: '/register', metadata: register, tr: 'Kayıt Ol', en: 'Sign up' },
    { route: '/messages', metadata: messages, tr: 'Özel Mesajlar', en: 'Private messages' },
    { route: '/search', metadata: search, tr: 'Forumda ara', en: 'Search the forum' },
    { route: '/discussions/new', metadata: newTopic, tr: 'Yeni Konu Başlat', en: 'Start a New Topic' },
    { route: '/profile', metadata: profile, tr: 'Profilim', en: 'My profile' },
  ])('uses localized metadata for $route', async ({ metadata, tr: turkish, en: english }) => {
    for (const [locale, nav, expected] of [['tr', tr, turkish], ['en', en, english]] as const) {
      translate.mockResolvedValueOnce(createTranslator({ locale, messages: { nav }, namespace: 'nav' }));
      const { title } = await metadata();
      expect(translate).toHaveBeenLastCalledWith('nav');
      expect(title).toEqual({ absolute: `${expected} | Engelsiz Forum` });
    }
  });
});
