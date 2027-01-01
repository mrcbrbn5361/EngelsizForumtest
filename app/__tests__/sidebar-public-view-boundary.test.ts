import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {beforeEach,describe,expect,test,vi} from 'vitest';
import {ClassicSidebarView,type SidebarStats,type StaffProfile} from '@/components/forum/classic-sidebar';
import en from '../../messages/en/forum.json';
import tr from '../../messages/tr/forum.json';
const mocked=vi.hoisted(()=>({locale:'en'}));
vi.mock('next-intl',()=>({useTranslations:()=> (key:string)=>((mocked.locale==='en'?en:tr).sidebar as Record<string,string>)[key]||key}));
vi.mock('@/hooks/use-locale-format',()=>({useIntlLocale:()=>mocked.locale==='en'?'en-US':'tr-TR'}));
vi.mock('next/link',()=>({default:({children,href,...props}:any)=>React.createElement('a',{href,...props},children)}));
vi.mock('@/components/ui/user-avatar',()=>({UserAvatar:()=>null}));
const stats:SidebarStats={topics:12,comments:34,users:56,latestUser:'newest',latestUserId:'latest-id'};
const staff:StaffProfile[]=[{id:'admin-id',username:'admin-public',role:'admin',avatar_url:null},{id:'mod-id',username:'moderator-public',role:'moderator',avatar_url:null}];
const base={stats,staff,loading:false,failed:false,teamFailed:false,onRetry:()=>{}};
const render=(extra:Partial<React.ComponentProps<typeof ClassicSidebarView>>={})=>renderToStaticMarkup(React.createElement(ClassicSidebarView,{...base,...extra}));
beforeEach(()=>{mocked.locale='en';});
describe('actual public sidebar view',()=>{
 test.each(['tr','en'])('localized %s public latest/team and scoped count labels, existing links',locale=>{
  mocked.locale=locale;const body=render();
  expect(body).toContain(locale==='en'?'Newest public member:':'Herkese açık son üye:');
  expect(body).toContain(locale==='en'?'Publicly visible administrators and moderators.':'Herkese açık yönetici ve moderatörler.');
  expect(body).toContain('@newest');expect(body).toContain('@admin-public');expect(body).toContain('@moderator-public');
  expect(body).toContain('/profile/latest-id');expect(body).toContain('/profile/admin-id');expect(body).toContain('/profile/mod-id');
  expect(body).toContain('>12<');expect(body).toContain('>34<');expect(body).toContain('>56<');
  expect(body).toContain('ef-sidebar-status');
 });
 test('unknown count and team failure do not represent zero/empty, retain verified counts and retry',()=>{
  const body=render({stats:{...stats,comments:null,latestUser:null,latestUserId:null},teamFailed:true,failed:true});
  expect(body).toContain('>12<');expect(body).toContain('>56<');
  expect(body).toContain('Unavailable');expect(body).toContain('Try again');expect(body).toContain('The community team could not be loaded right now.');
  expect(body).not.toContain('No team members to display.');expect(body).not.toContain('@admin-public');expect(body).not.toContain('@newest');
 });
 test('verified zero and known empty public team remain distinct from unavailable',()=>{
  const body=render({stats:{topics:0,comments:0,users:0,latestUser:null,latestUserId:null},staff:[]});
  expect(body.match(/>0<\/dd>/g)).toHaveLength(3);
  expect(body).toContain('No team members to display.');expect(body).toContain('ef-sidebar-status');expect(body).not.toContain('Try again');
 });
 test('loading state has no fabricated previous identities on cleared retry data',()=>{
  const body=render({stats:{topics:null,comments:null,users:null,latestUser:null,latestUserId:null},staff:[],loading:true});
  expect(body).toContain('Loading statistics');expect(body).not.toMatch(/@admin-public|@newest|ef-sidebar-status|No team members to display/);
 });
});
