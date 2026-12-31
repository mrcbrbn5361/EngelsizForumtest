import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import tr from '@/messages/tr/homeForum.json';
import en from '@/messages/en/homeForum.json';

describe('forum category counts', () => {
  it.each([
    ['tr', 0, '0 konu', '0 mesaj'],
    ['tr', 1, '1 konu', '1 mesaj'],
    ['tr', 2, '2 konu', '2 mesaj'],
    ['tr', 1234567, '1.234.567 konu', '1.234.567 mesaj'],
    ['en', 0, '0 topics', '0 posts'],
    ['en', 1, '1 topic', '1 post'],
    ['en', 2, '2 topics', '2 posts'],
    ['en', 1234567, '1,234,567 topics', '1,234,567 posts'],
  ] as const)('localizes %s counts for %i', (locale, count, topics, posts) => {
    const t = createTranslator({ locale, messages: locale === 'tr' ? tr.forum : en.forum });
    expect(t('topicCount', { count })).toBe(topics);
    expect(t('postCount', { count })).toBe(posts);
  });
});
