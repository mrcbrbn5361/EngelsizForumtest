import trA11y from './tr/a11y.json';
import trAuth from './tr/auth.json';
import trCommon from './tr/common.json';
import trCookie from './tr/cookie.json';
import trDiscussions from './tr/discussions.json';
import trHome from './tr/home.json';
import trHomeForum from './tr/homeForum.json';
import trHomeGuide from './tr/homeGuide.json';
import trForum from './tr/forum.json';
import trNav from './tr/nav.json';
import enA11y from './en/a11y.json';
import enAuth from './en/auth.json';
import enCommon from './en/common.json';
import enCookie from './en/cookie.json';
import enDiscussions from './en/discussions.json';
import enHome from './en/home.json';
import enHomeForum from './en/homeForum.json';
import enHomeGuide from './en/homeGuide.json';
import enForum from './en/forum.json';
import enNav from './en/nav.json';
import type { Locale } from '@/i18n/config';

/**
 * All UI messages per language, one JSON file per area (namespace) under messages/<language>/.
 * Add a new area by creating the JSON file in both languages and registering it here.
 */
export const messages: Record<Locale, Record<string, unknown>> = {
  tr: { a11y: trA11y, auth: trAuth, common: trCommon, cookie: trCookie, discussions: trDiscussions, forum: trForum, home: trHome, homeForum: trHomeForum, homeGuide: trHomeGuide, nav: trNav },
  en: { a11y: enA11y, auth: enAuth, common: enCommon, cookie: enCookie, discussions: enDiscussions, forum: enForum, home: enHome, homeForum: enHomeForum, homeGuide: enHomeGuide, nav: enNav },
};
