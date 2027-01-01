import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {beforeEach,describe,expect,test,vi} from 'vitest';
import {ForumIndexClient,type HomeTopic,type DirectoryCategory} from '@/components/forum/forum-index-client';
const mocked=vi.hoisted(()=>({locale:'tr',user:null as any,profile:null as any,feed:vi.fn()}));
vi.mock('next-intl',()=>({useLocale:()=>mocked.locale}));
vi.mock('next/link',()=>({default:({children,href,...props}:any)=>React.createElement('a',{href,...props},children)}));
vi.mock('@/components/providers/auth-provider',()=>({useAuth:()=>({user:mocked.user,profile:mocked.profile,loading:false})}));
vi.mock('@/components/ui/user-avatar',()=>({UserAvatar:()=>null}));
vi.mock('@/components/personal-feed/feed',()=>({default:(props:any)=>{mocked.feed(props);return null}}));
const category:DirectoryCategory={id:'category',name:'Public category',slug:'public-category',description:'Public description',parent_id:null,is_private:false,topic_count:2};
const topic=(id:string,title:string):HomeTopic=>({id,title,category_id:category.id,category,created_at:'2027-01-01T00:00:00Z',comments_count:2,views_count:9,author:{username:'member'}});
const all=[topic('first','First public topic'),topic('second','Second public topic')];
const props={initialTopics:all,initialCategories:[category],stats:{totalTopics:2,totalComments:4,totalMembers:1,onlineCount:0},topicLoading:false,categoryLoading:false,statsLoading:false,topicError:false,categoryError:false,statsError:false,onRetry:()=>{},recentQuery:'',onRecentQueryChange:()=>{},filteredTopics:[],recentFilterLoading:false,recentFilterError:false};
const render=(extra:Partial<React.ComponentProps<typeof ForumIndexClient>>={})=>renderToStaticMarkup(React.createElement(ForumIndexClient,{...props,...extra}));
beforeEach(()=>{vi.clearAllMocks();mocked.locale='tr';mocked.user=null;mocked.profile=null;});
describe('home actual view with bounded public projection',()=>{
 test.each(['tr','en'])('localized %s homepage preserves heading, discovery, filters and scoped matches',locale=>{
  mocked.locale=locale;
  const body=render({recentQuery:'second',filteredTopics:[all[1]]});
  expect(body).toContain('EngelsizForum');expect(body).toContain('Second public topic');expect(body).not.toContain('First public topic');
  expect(body).toContain(locale==='en'?'Recent discussions':'Güncel tartışmalar');
  expect(body).toContain(locale==='en'?'Unanswered':'Yanıt bekleyen');
  expect(body).toContain('Public category');expect(body).toContain('/discussions?q=second');
 });
 test('pending recent filter never shows previous query title or unfiltered rows',()=>{
  const body=render({recentQuery:'new',filteredTopics:all,recentFilterLoading:true});
  expect(body).not.toMatch(/First public topic|Second public topic/);
  expect(body).toContain('Topluluk verileri yükleniyor');
 });
 test('filter failure retains existing localized retry and hides stale rows',()=>{
  mocked.locale='en';const body=render({recentQuery:'new',filteredTopics:all,recentFilterError:true});
  expect(body).not.toMatch(/First public topic|Second public topic/);
  expect(body).toContain('Community data is currently unavailable.');expect(body).toContain('Try again');
 });
 test('personalized feed retains independent full recent projected topic set while search filtered',()=>{
  mocked.user={id:'viewer'};mocked.profile={id:'viewer',username:'viewer'};
  render({recentQuery:'second',filteredTopics:[all[1]]});
  expect(mocked.feed).toHaveBeenCalledTimes(1);expect(mocked.feed.mock.calls[0][0].topics).toEqual(all);
 });
});
