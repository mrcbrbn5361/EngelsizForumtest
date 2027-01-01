/** Exact equivalence for the existing bilingual route aliases, without changing routing. */
export function canonicalNavigationPath(pathname: string | null | undefined): string {
  if (!pathname) return '';
  const path = pathname.replace(/\/+$/, '') || '/';
  const aliases: Record<string, string> = {
    '/hakkimizda': '/about',
    '/yardim': '/help',
    '/yardim/erisilebilirlik': '/accessibility',
    '/developer': '/developers',
  };
  return aliases[path] ?? path;
}

export type NavigationCurrent = 'page' | 'location' | undefined;

export function exactNavigationCurrent(pathname: string | null | undefined, href: string): NavigationCurrent {
  return canonicalNavigationPath(pathname) === canonicalNavigationPath(href) ? 'page' : undefined;
}

export function primaryNavigationCurrent(pathname: string | null | undefined, href: string): NavigationCurrent {
  const path = canonicalNavigationPath(pathname);
  if (exactNavigationCurrent(path, href)) return 'page';
  if (href === '/' && (path === '/search' || path === '/communities' || path.startsWith('/category/') || path.startsWith('/communities/'))) return 'location';
  if (href === '/help' && ['/accessibility', '/accessibility-settings', '/security', '/terms', '/privacy'].includes(path)) return 'location';
  if (['/discussions', '/hesaplama', '/admin'].includes(href) && path.startsWith(href + '/')) return 'location';
  return undefined;
}
