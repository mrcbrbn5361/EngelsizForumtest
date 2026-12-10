import { describe, expect, it } from 'vitest';
import { defaultLocale, isLocale, pickLocaleFromHeader } from '@/i18n/config';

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
