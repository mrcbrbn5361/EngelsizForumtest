export const pageTitleKeys = {
  '/login': 'drawer.login',
  '/register': 'drawer.register',
  '/messages': 'navbar.account.messages',
  '/search': 'navbar.searchLink',
  '/discussions/new': 'drawer.newTopic',
  '/profile': 'navbar.account.profile',
} as const;

export type PageTitlePath = keyof typeof pageTitleKeys;

export function formatPageTitle(label: string) {
  return `${label} | Engelsiz Forum`;
}
