import { afterEach, describe, expect, it, vi } from 'vitest';
import { getScrollBehavior } from '@/lib/motion-preference';

describe('getScrollBehavior', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    { system: false, site: false, expected: 'smooth' },
    { system: true, site: false, expected: 'instant' },
    { system: false, site: true, expected: 'instant' },
    { system: true, site: true, expected: 'instant' },
  ])('uses $expected scrolling with system=$system and site=$site', ({ system, site, expected }) => {
    vi.stubGlobal('window', {
      matchMedia: (query: string) => ({ matches: system && query === '(prefers-reduced-motion: reduce)' }),
    });
    const classList = { contains: (name: string) => site && name === 'reduced-motion' };
    vi.stubGlobal('document', { documentElement: { classList } });

    expect(getScrollBehavior()).toBe(expected);
  });
});
