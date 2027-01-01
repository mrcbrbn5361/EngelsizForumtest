import { describe, expect, it } from 'vitest';
import { canonicalNavigationPath, exactNavigationCurrent, primaryNavigationCurrent } from '@/lib/navigation-current';

describe('navigation current state', () => {
  it.each([
    ['/hakkimizda', '/about'],
    ['/yardim', '/help'],
    ['/yardim/erisilebilirlik', '/accessibility'],
    ['/developer', '/developers'],
    ['/help/', '/help'],
  ])('normalizes %s to %s', (path, canonical) => {
    expect(canonicalNavigationPath(path)).toBe(canonical);
    expect(exactNavigationCurrent(path, canonical)).toBe('page');
  });
  it.each([
    ['/discussions/fixture-topic', '/discussions'],
    ['/category/fixture-category', '/'],
    ['/communities', '/'],
    ['/communities/fixture-community', '/'],
    ['/search', '/'],
    ['/hesaplama/evde-bakim', '/hesaplama'],
    ['/yardim/erisilebilirlik', '/help'],
    ['/privacy', '/help'],
    ['/admin/users', '/admin'],
  ])('marks %s as a location of %s', (path, href) => {
    expect(primaryNavigationCurrent(path, href)).toBe('location');
    expect(exactNavigationCurrent(path, href)).toBeUndefined();
  });
  it('does not mark unrelated or prefix-lookalike paths current', () => {
    expect(primaryNavigationCurrent('/discussions-old', '/discussions')).toBeUndefined();
    expect(primaryNavigationCurrent('/hesaplamalar', '/hesaplama')).toBeUndefined();
    expect(primaryNavigationCurrent('/messages', '/')).toBeUndefined();
    expect(primaryNavigationCurrent(null, '/')).toBeUndefined();
  });
});
