import { describe, expect, it } from 'vitest';
import { defaultLocale, isLocale, pickLocaleFromHeader, resolveRequestLocale } from '@/i18n/config';

describe('pickLocaleFromHeader', () => {
  it('falls back to Turkish without a header or without a supported language', () => {
    expect(pickLocaleFromHeader(null)).toBe(defaultLocale);
    expect(pickLocaleFromHeader('')).toBe(defaultLocale);
    expect(pickLocaleFromHeader('de-DE,fr;q=0.8')).toBe('tr');
  });

  it('chooses English when the browser prefers it', () => {
    expect(pickLocaleFromHeader('en-US,en;q=0.9')).toBe('en');
    expect(pickLocaleFromHeader('en-GB,tr;q=0.5')).toBe('en');
  });

  it('chooses Turkish when it ranks higher than English', () => {
    expect(pickLocaleFromHeader('tr-TR,tr;q=0.9,en;q=0.8')).toBe('tr');
    expect(pickLocaleFromHeader('en;q=0.4,tr;q=0.9')).toBe('tr');
  });

  it('ignores languages with zero quality', () => {
    expect(pickLocaleFromHeader('en;q=0,tr;q=0.1')).toBe('tr');
  });
});

describe('isLocale', () => {
  it('accepts only supported languages', () => {
    expect(isLocale('en')).toBe(true);
    expect(isLocale('tr')).toBe(true);
    expect(isLocale('de')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});

describe('browser language-range negotiation', () => {
  it.each([
    ['de-DE,ru-RU;q=0.9', 'tr'],
    ['de-DE,ru-RU;q=0.9,en-GB;q=0.6', 'en'],
    ['TR-tr;q=0.8,EN-gb;q=0.9', 'en'],
    ['en-Latn-GB;q=0.8,tr-TR;q=0.7', 'en'],
    ['tr-TR;q=0.8,en-GB;q=0.8', 'tr'],
    ['en-GB;q=0.8,tr-TR;q=0.8', 'en'],
    ['en;q=0,tr-TR;q=0.2,*;q=1', 'tr'],
    ['tr;q=0,en-GB;q=0.2,*;q=1', 'en'],
    ['EN-gb; Q=0.7,tr-TR;q=0.8', 'tr'],
    ['en;q=1.000,tr;q=0.999', 'en'],
    ['en; q = 0.9,tr;q=0.7', 'en'],
    ['en;q=1.2,tr;q=0.8', 'tr'],
    ['en;q=Infinity,tr;q=0.8', 'tr'],
    ['en;q=0.9junk,tr;q=0.8', 'tr'],
    ['en;q=0.9999,tr;q=0.8', 'tr'],
    ['en;q=0.8;q=1,tr;q=0.7', 'tr'],
    ['en;bad=1,tr;q=0.8', 'tr'],
    ['en--GB,tr;q=0.8', 'tr'],
    ['en GB,tr;q=0.8', 'tr'],
    ['en-,tr;q=0.8', 'tr'],
    ['tr;q=0,en;q=0', 'tr'],
  ] as const)('negotiates %s as %s', (header, locale) => {
    expect(pickLocaleFromHeader(header)).toBe(locale);
  });
});

describe('saved-language precedence', () => {
  it.each([
    ['en','tr-TR','en'], ['tr','en-GB','tr'],
    ['de','en-GB','en'], ['ru-RU','en-GB','en'], ['en-GB','tr-TR','tr'],
    ['EN','tr-TR','tr'], ['','en-GB','en'], [undefined,'en-GB','en'],
    [null,'de-DE','tr'], [null,null,'tr'], [false,'en-GB','en'],
  ] as const)('saved %s, header %s: %s', (saved, header, locale) => {
    expect(resolveRequestLocale(saved,header)).toBe(locale);
  });
});
