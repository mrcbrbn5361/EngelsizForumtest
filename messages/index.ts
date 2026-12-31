import trA11y from './tr/a11y.json';
import trAi from './tr/ai.json';
import trAuth from './tr/auth.json';
import trCalcAylik from './tr/calcAylik.json';
import trCalcBalthazard from './tr/calcBalthazard.json';
import trCalcEmeklilik from './tr/calcEmeklilik.json';
import trCalcHub from './tr/calcHub.json';
import trCalcVergi from './tr/calcVergi.json';
import trCommon from './tr/common.json';
import trCommunities from './tr/communities.json';
import trCommunityDetail from './tr/communityDetail.json';
import trCookie from './tr/cookie.json';
import trDiscussions from './tr/discussions.json';
import trForum from './tr/forum.json';
import trHome from './tr/home.json';
import trHomeForum from './tr/homeForum.json';
import trHomeGuide from './tr/homeGuide.json';
import trKvkk from './tr/kvkk.json';
import trLegal from './tr/legal.json';
import trNav from './tr/nav.json';
import trPreferences from './tr/preferences.json';
import trProfile from './tr/profile.json';
import trSiteInfo from './tr/siteInfo.json';
import enA11y from './en/a11y.json';
import enAi from './en/ai.json';
import enAuth from './en/auth.json';
import enCalcAylik from './en/calcAylik.json';
import enCalcBalthazard from './en/calcBalthazard.json';
import enCalcEmeklilik from './en/calcEmeklilik.json';
import enCalcHub from './en/calcHub.json';
import enCalcVergi from './en/calcVergi.json';
import enCommon from './en/common.json';
import enCommunities from './en/communities.json';
import enCommunityDetail from './en/communityDetail.json';
import enCookie from './en/cookie.json';
import enDiscussions from './en/discussions.json';
import enForum from './en/forum.json';
import enHome from './en/home.json';
import enHomeForum from './en/homeForum.json';
import enHomeGuide from './en/homeGuide.json';
import enKvkk from './en/kvkk.json';
import enLegal from './en/legal.json';
import enNav from './en/nav.json';
import enPreferences from './en/preferences.json';
import enProfile from './en/profile.json';
import enSiteInfo from './en/siteInfo.json';
import type { Locale } from '@/i18n/config';

/**
 * All UI messages per language, one JSON file per area (namespace) under messages/<language>/.
 * The root of each JSON file holds the sections directly (never wrap them in the namespace name).
 * Add a new area by creating the JSON file in both languages and registering it here.
 */
export const messages: Record<Locale, Record<string, unknown>> = {
  tr: {
    a11y: trA11y,
    ai: trAi,
    auth: trAuth,
    calcAylik: trCalcAylik,
    calcBalthazard: trCalcBalthazard,
    calcEmeklilik: trCalcEmeklilik,
    calcHub: trCalcHub,
    calcVergi: trCalcVergi,
    common: trCommon,
    communities: trCommunities,
    communityDetail: trCommunityDetail,
    cookie: trCookie,
    discussions: trDiscussions,
    forum: trForum,
    home: trHome,
    homeForum: trHomeForum,
    homeGuide: trHomeGuide,
    kvkk: trKvkk,
    legal: trLegal,
    nav: trNav,
    preferences: trPreferences,
    profile: trProfile,
    siteInfo: trSiteInfo,
  },
  en: {
    a11y: enA11y,
    ai: enAi,
    auth: enAuth,
    calcAylik: enCalcAylik,
    calcBalthazard: enCalcBalthazard,
    calcEmeklilik: enCalcEmeklilik,
    calcHub: enCalcHub,
    calcVergi: enCalcVergi,
    common: enCommon,
    communities: enCommunities,
    communityDetail: enCommunityDetail,
    cookie: enCookie,
    discussions: enDiscussions,
    forum: enForum,
    home: enHome,
    homeForum: enHomeForum,
    homeGuide: enHomeGuide,
    kvkk: enKvkk,
    legal: enLegal,
    nav: enNav,
    preferences: enPreferences,
    profile: enProfile,
    siteInfo: enSiteInfo,
  },
};
