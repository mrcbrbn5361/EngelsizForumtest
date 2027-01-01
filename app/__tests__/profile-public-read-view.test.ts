import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {beforeEach,describe,expect,test,vi} from 'vitest';
import {ProfileViewClient} from '@/components/profile/profile-view-client';
const mocked=vi.hoisted(()=>({locale:'tr',user:null as any,loading:false}));
vi.mock('next-intl',()=>({useLocale:()=>mocked.locale}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:()=>{},refresh:()=>{}})}));
vi.mock('next/link',()=>({default:({children,href,...props}:any)=>React.createElement('a',{href,...props},children)}));
vi.mock('@/components/providers/auth-provider',()=>({useAuth:()=>({user:mocked.user,profile:null,loading:mocked.loading,readOnly:true})}));
vi.mock('@/components/ui/user-avatar',()=>({UserAvatar:()=>null}));
vi.mock('@/hooks/use-ui-text',()=>({useUiText:()=> (tr:string,en:string)=>mocked.locale==='en'?en:tr}));
vi.mock('@/app/actions',()=>({toggleFollowAction:vi.fn()}));
vi.mock('sonner',()=>({toast:{success:vi.fn()}}));
const target={id:'target',username:'member',full_name:'Member name',bio:'Member bio',role:'user' as const,created_at:'2027-01-01'};
const base={targetProfile:target,stats:{topicCount:0,commentCount:0},recentTopics:[],viewerId:null};
const render=(extra:Partial<React.ComponentProps<typeof ProfileViewClient>>={})=>renderToStaticMarkup(React.createElement(ProfileViewClient,{...base,...extra}));
beforeEach(()=>{mocked.locale='tr';mocked.user=null;mocked.loading=false;});
describe('actual profile view scoped counts and members-only session guards',()=>{
 test.each(['tr','en'])('localized %s missing counts and recent error distinct from zero/empty',locale=>{
  mocked.locale=locale;
  const body=render({stats:{topicCount:null,commentCount:null},recentTopicsUnavailable:true});
  expect(body).toContain(locale==='en'?'Unavailable':'Alınamadı');expect(body).toContain(locale==='en'?'Discussions are currently unavailable.':'Tartışmalar şu anda yüklenemedi.');
  expect(body).not.toContain(locale==='en'?'No discussions to show.':'Gösterilecek tartışma yok.');
  expect(body).toContain(locale==='en'?'Retry':'Yeniden dene');
 });
 test('verified zero retained, known empty recent state',()=>{
  const body=render();expect(body).toContain('>0</dd>');expect(body).toContain('Gösterilecek tartışma yok.');expect(body).not.toContain('Alınamadı');
 });
 test('members-only stale account or loading never displays profile body or recent topic',()=>{
  mocked.user={id:'different'};mocked.loading=false;
  const body=render({membersOnly:true,viewerId:'verified',recentTopics:[{id:'recent',title:'Private viewer title',created_at:'2027-01-01'}]});
  expect(body).not.toMatch(/Member bio|Member name|Private viewer title/);expect(body).toContain('Üye erişimini yeniden doğrulayın.');
 });
});
