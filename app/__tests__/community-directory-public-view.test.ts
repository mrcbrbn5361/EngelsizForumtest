import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {beforeEach,describe,expect,test,vi} from 'vitest';
import {CommunityDirectory} from '@/components/communities/community-directory';
const mock=vi.hoisted(()=>({locale:'tr',user:null as any}));
vi.mock('next-intl',()=>({useLocale:()=>mock.locale}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:()=>{},refresh:()=>{}})}));
vi.mock('next/link',()=>({default:({children,href,...props}:any)=>React.createElement('a',{href,...props},children)}));
vi.mock('@/hooks/use-ui-text',()=>({useUiText:()=> (tr:string,en:string)=>mock.locale==='en'?en:tr}));
vi.mock('@/components/providers/auth-provider',()=>({useAuth:()=>({user:mock.user,readOnly:true,loading:false})}));
vi.mock('@/components/layout/resource-page',()=>({ResourcePage:({children,title}:any)=>React.createElement('main',null,React.createElement('h1',null,title),children)}));
vi.mock('@/app/communities/actions',()=>({createCommunityAction:vi.fn()}));
const base={categories:[{id:'cat',slug:'category',name:'Public category',description:'Category description'}],groups:[{id:'group',slug:'group',name:'Public group',description:'Group description',members_count:2,topics_count:1}],preview:true,categoriesFailed:false,groupsFailed:false,groupsUnavailable:false};
const render=(extra:Partial<React.ComponentProps<typeof CommunityDirectory>>={})=>renderToStaticMarkup(React.createElement(CommunityDirectory,{...base,...extra}));
beforeEach(()=>{mock.locale='tr';mock.user=null;});
describe('actual community directory visible UI',()=>{
 test.each(['tr','en'])('verified %s cards, search and create controls preserved',locale=>{
  mock.locale=locale;const body=render();
  expect(body).toContain('Public group');expect(body).toContain('Public category');expect(body).toContain('/communities/group');expect(body).toContain('/category/category');
  expect(body).toContain(locale==='en'?'2 members':'2 üye');expect(body).toContain(locale==='en'?'1 topic':'1 konu');
  expect(body).toContain(locale==='en'?'Create a community':'Topluluk kur');expect(body).toContain(locale==='en'?'Search communities':'Topluluklarda ara');
 });
 test('partial error flags override stale rows without exposing old cards',()=>{
  const body=render({groupsFailed:true,categoriesFailed:true});
  expect(body).not.toMatch(/Public group|Public category/);
  expect(body).toContain('Üye toplulukları şu anda görüntülenemiyor.');
  expect(body).toContain('Kategoriler yüklenemedi.');expect(body).toContain('Yenile');
 });
 test('unknown or invalid counts omitted, real zero remains visible',()=>{
  mock.locale='en';
  const body=render({groups:[{...base.groups[0],members_count:null,topics_count:-9},{...base.groups[0],id:'zero',slug:'zero',name:'Zero group',members_count:0,topics_count:0}]});
  expect(body).not.toContain('-9');expect(body).toContain('Zero group');expect(body).toContain('0 members');expect(body).toContain('0 topics');
 });
});
