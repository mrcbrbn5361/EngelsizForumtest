import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import ProfilePage,{generateMetadata} from '../profile/[id]/page';
const db=vi.hoisted(()=>({createClient:vi.fn(),viewerFrom:vi.fn(),serviceFrom:vi.fn(),auth:vi.fn(),select:vi.fn(),eq:vi.fn(),in:vi.fn(),or:vi.fn(),order:vi.fn(),limit:vi.fn(),profile:vi.fn(),locale:'tr'}));
vi.mock('@/lib/supabase/server',()=>({createClient:db.createClient}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:db.serviceFrom}}));
vi.mock('next/navigation',()=>({notFound:()=>{throw Error('synthetic-not-found')}}));
vi.mock('next-intl/server',()=>({getLocale:async()=>db.locale}));
vi.mock('next/link',()=>({default:({children,href,...props}:any)=>React.createElement('a',{href,...props},children)}));
vi.mock('@/components/profile/profile-view-client',()=>({ProfileViewClient:(props:any)=>{db.profile(props);return React.createElement('div',null,props.targetProfile.full_name,props.targetProfile.bio,...props.recentTopics.map((t:any)=>React.createElement('p',{key:t.id},t.title)))}}));
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const target={id:uuid(1),username:'target',full_name:'Public target name',bio:'Private-to-preferences bio',avatar_url:null,role:'user',is_verified:true,created_at:'2027-01-01T00:00:00Z',xp:2,level:1,reputation_points:10,privacy_prefs:{profileVisibility:'everyone',secret:'PRIVATE_PREF'},is_discoverable:true,private:'PRIVATE_PROFILE'};
const viewer={id:uuid(2)};
const root={id:uuid(3),parent_id:null,name:'Root',slug:'root',is_private:false},leaf={id:uuid(4),parent_id:root.id,name:'Leaf',slug:'leaf',is_private:false};
const hidden={id:uuid(5),parent_id:root.id,name:'Hidden',slug:'hidden',is_private:true},hiddenChild={id:uuid(6),parent_id:hidden.id,name:'Hidden child',slug:'hidden-child',is_private:false};
const group={id:uuid(7),is_private:false},privateGroup={id:uuid(8),is_private:true};
const topic={id:uuid(9),title:'Public authored topic',author_id:target.id,category_id:leaf.id,community_id:null,category:{id:leaf.id,is_private:false},comments_count:2,views_count:5,created_at:'2027-01-01T00:00:00Z',content:'PRIVATE_TOPIC_BODY'};
const otherTopic={...topic,id:uuid(10),author_id:viewer.id};
const badge={id:uuid(11),name:'Public badge',description:'Badge description',icon:'star',private:'PRIVATE_BADGE_FIELD'};
type Result={data:any,error:any,count?:number|null};
const result=(data:any,count:number|null=Array.isArray(data)?data.length:null)=>({data,count,error:null});
let tables:Record<string,Result>,final:Record<string,Result>,reads:Record<string,number>;
function args(id=target.username){return {params:Promise.resolve({id})}}
beforeEach(()=>{
 vi.resetAllMocks();db.locale='tr';tables={profile:result({...target}),scope:result([{...root},{...leaf},{...hidden},{...hiddenChild}]),communities:result([{...group},{...privateGroup}]),recent:result([{...topic,category:{...topic.category}}]),allTopics:result([{...topic},{...otherTopic}]),comments:result(null,4),badges:result([{user_id:target.id,badge_id:badge.id,badge}]),follows:result(null)};final={};reads={};
 db.auth.mockResolvedValue({data:{user:{...viewer}},error:null});
 function from(source:string,table:string){
  let fields='',authorFilter=false,head=false;
  const resolve=(kind:string)=>{reads[kind]=(reads[kind]||0)+1;return reads[kind]>1&&final[kind]?final[kind]:tables[kind]};
  const q:any={select:(value:string,opts:any)=>{fields=value;head=Boolean(opts?.head);db.select(source,table,value,opts);return q},
   eq:(key:string,value:any)=>{db.eq(source,table,key,value);if(key==='author_id')authorFilter=true;return q},
   in:(...args:any[])=>{db.in(source,table,...args);return q},or:(...args:any[])=>{db.or(source,table,...args);return q},order:(...args:any[])=>{db.order(source,table,...args);return q},limit:(...args:any[])=>{db.limit(source,table,...args);return q},
   maybeSingle:async()=>resolve(table==='profiles'?'profile':'follows'),
   then:(next:any)=>Promise.resolve(resolve(table==='categories'?'scope':table==='topics'?(authorFilter?'recent':'allTopics'):table==='user_badges'?'badges':table)).then(next)};
  return q;
 }
 db.viewerFrom.mockImplementation(table=>from('viewer',table));db.serviceFrom.mockImplementation(table=>from('service',table));
 db.createClient.mockResolvedValue({auth:{getUser:db.auth},from:db.viewerFrom});
});
afterEach(()=>vi.unstubAllEnvs());
const html=async(id=target.username)=>renderToStaticMarkup(await ProfilePage(args(id)));
describe('actual profile public read boundary',()=>{
 test('metadata generic on wrong exact identity or query error',async()=>{
  tables.profile.data={...target,id:uuid(99),username:'wrong'};tables.profile.error={message:'synthetic'};
  const metadata=await generateMetadata(args());
  expect(metadata.robots).toEqual({index:false,follow:false});expect(JSON.stringify(metadata)).not.toContain(target.full_name);
 });
 test('members-only profile gated when auth returns stale user together with error',async()=>{
  tables.profile.data.privacy_prefs={profileVisibility:'members'};
  db.auth.mockResolvedValue({data:{user:viewer},error:{message:'synthetic auth failure'}});
  const markup=await html();expect(markup).not.toContain(target.bio);expect(db.profile).not.toHaveBeenCalled();
  expect(db.viewerFrom).not.toHaveBeenCalledWith('topics');expect(db.serviceFrom).not.toHaveBeenCalledWith('user_badges');
 });
 test('wrong topic author/private ancestry/private community rows never reach recent profile props',async()=>{
  tables.recent.data.push({...topic,id:uuid(12),title:'WRONG_AUTHOR',author_id:viewer.id},{...topic,id:uuid(13),title:'PRIVATE_CATEGORY',category_id:hiddenChild.id,category:{id:hiddenChild.id,is_private:false}},{...topic,id:uuid(14),title:'PRIVATE_GROUP',community_id:privateGroup.id});
  const markup=await html();expect(markup).toContain(topic.title);expect(markup).not.toMatch(/WRONG_AUTHOR|PRIVATE_CATEGORY|PRIVATE_GROUP/);
 });
 test('unknown count is not invented as zero',async()=>{
  tables.recent.count=null;tables.comments.count=null;
  await html();expect(db.profile.mock.calls[0][0].stats).toEqual({topicCount:null,commentCount:null});
 });
 test('raw profile preferences/topic body/unconsumed badge fields excluded',async()=>{
  await html();expect(JSON.stringify(db.profile.mock.calls[0][0])).not.toMatch(/PRIVATE_PREF|PRIVATE_PROFILE|PRIVATE_TOPIC_BODY|PRIVATE_BADGE_FIELD/);
 });

 test.each(['tr','en'])('verified public %s UUID metadata and exact recent/activity projection',async(locale)=>{
  db.locale=locale;
  const metadata=await generateMetadata(args(target.id));
  expect(metadata.title).toEqual({absolute:target.full_name+' | EngelsizForum'});
  expect(metadata.alternates?.canonical).toBe('https://engelsizforum.com/profile/'+target.username);
  expect(metadata.robots).toEqual({index:false,follow:false});
  expect(await html(target.id)).toContain(target.full_name);
  const props=db.profile.mock.calls[0][0];
  expect(props).toMatchObject({targetProfile:{id:target.id,username:target.username,full_name:target.full_name,bio:target.bio},viewerId:viewer.id,membersOnly:false,initialFollowing:false,stats:{topicCount:1,commentCount:4},recentTopics:[{id:topic.id,title:topic.title,comments_count:2,views_count:5}],badges:[{name:badge.name,description:badge.description,icon:badge.icon}],recentTopicsUnavailable:false});
  expect(Object.keys(props.targetProfile).sort()).toEqual(['id','username','full_name','avatar_url','bio','role','is_verified','created_at','xp','level'].sort());
  expect(db.eq).toHaveBeenCalledWith('service','profiles','id',target.id);
  expect(db.eq).toHaveBeenCalledWith('viewer','topics','author_id',target.id);
  expect(db.eq).toHaveBeenCalledWith('viewer','comments','author_id',target.id);
  expect(db.in).toHaveBeenCalledWith('viewer','comments','topic_id',[topic.id,otherTopic.id]);
  expect(db.or).toHaveBeenCalledWith('viewer','comments','visibility.eq.public,visibility.is.null');
  expect(db.select).toHaveBeenCalledWith('viewer','comments','id',{count:'exact',head:true});
  expect(db.serviceFrom).not.toHaveBeenCalledWith('topics');expect(db.serviceFrom).not.toHaveBeenCalledWith('comments');
 });
 test.each(['members','unknown'])('nonpublic %s metadata does not expose name',async(kind)=>{
  tables.profile.data.privacy_prefs={profileVisibility:kind};
  const metadata=await generateMetadata(args());
  expect(JSON.stringify(metadata)).not.toContain(target.full_name);expect(metadata.robots).toEqual({index:false,follow:false});
 });
 test('non-discoverable public direct profile still accessible but generic metadata',async()=>{
  tables.profile.data.is_discoverable=false;
  const metadata=await generateMetadata(args());expect(JSON.stringify(metadata)).not.toContain(target.full_name);
  expect(await html()).toContain(target.full_name);expect(db.profile.mock.calls[0][0].membersOnly).toBe(false);
 });
 test.each(['wrong-username','wrong-id','error','missing'])('wrong/unverified profile %s denies actual page before viewer or subqueries',async(kind)=>{
  if(kind==='wrong-username')tables.profile.data.username='wrong';
  if(kind==='wrong-id')tables.profile.data.id=uuid(99);
  if(kind==='error')tables.profile.error={message:'synthetic'};
  if(kind==='missing')tables.profile.data=null;
  await expect(ProfilePage(args(kind==='wrong-id'?target.id:target.username))).rejects.toThrow('synthetic-not-found');
  expect(db.createClient).not.toHaveBeenCalled();expect(db.serviceFrom).not.toHaveBeenCalledWith('user_badges');
 });
 test.each([null,{}])('documented legacy preference default %j remains publicly accessible',async(prefs)=>{
  tables.profile.data.privacy_prefs=prefs;tables.profile.data.is_discoverable=null;
  db.auth.mockResolvedValue({data:{user:null},error:null});
  expect((await generateMetadata(args())).title).toEqual({absolute:target.full_name+' | EngelsizForum'});
  expect(await html()).toContain(target.bio);
  expect(db.profile.mock.calls[0][0]).toMatchObject({viewerId:null,membersOnly:false});
 });
 test('members-only verified member may view; anonymous/owner distinction retained and no raw prefs',async()=>{
  tables.profile.data.privacy_prefs={profileVisibility:'members',secret:'PRIVATE_MEMBERS'};
  expect(await html()).toContain(target.bio);
  expect(db.profile.mock.calls[0][0]).toMatchObject({viewerId:viewer.id,membersOnly:true});
  expect(JSON.stringify(db.profile.mock.calls[0][0])).not.toContain('PRIVATE_MEMBERS');
  db.auth.mockResolvedValue({data:{user:{id:target.id}},error:null});
  expect(await html()).toContain(target.bio);
  expect(db.profile.mock.calls[1][0]).toMatchObject({viewerId:target.id,membersOnly:true,initialFollowing:false});
 });
 test('unknown preference denies non-owner, permits only stable verified owner',async()=>{
  tables.profile.data.privacy_prefs={profileVisibility:'unknown'};
  await expect(ProfilePage(args())).rejects.toThrow('synthetic-not-found');
  db.auth.mockResolvedValue({data:{user:{id:target.id}},error:null});
  expect(await html()).toContain(target.bio);expect(db.profile.mock.calls[0][0]).toMatchObject({viewerId:target.id,membersOnly:true});
 });
 test.each(['signed-out','changed','auth-error'])('members-only auth %s during read never serializes protected props',async(kind)=>{
  tables.profile.data.privacy_prefs={profileVisibility:'members'};
  const second=kind==='signed-out'?{data:{user:null},error:null}:kind==='changed'?{data:{user:{id:uuid(99)}},error:null}:{data:{user:viewer},error:{message:'synthetic'}};
  db.auth.mockResolvedValueOnce({data:{user:viewer},error:null}).mockResolvedValueOnce(second);
  const markup=await html();expect(markup).not.toContain(target.bio);expect(markup).not.toContain(target.full_name);expect(db.profile).not.toHaveBeenCalled();
 });
 test('public becomes members-only during anonymous activity read, final profile recheck guards body',async()=>{
  db.auth.mockResolvedValue({data:{user:null},error:null});
  final.profile=result({...target,privacy_prefs:{profileVisibility:'members'}});
  const markup=await html();expect(markup).not.toContain(target.bio);expect(db.profile).not.toHaveBeenCalled();
 });
 test('public profile viewer changes but previous follow state never crosses account',async()=>{
  tables.follows=result({id:'follow-id',follower_id:viewer.id,following_id:target.id});
  db.auth.mockResolvedValueOnce({data:{user:viewer},error:null}).mockResolvedValueOnce({data:{user:{id:uuid(99)}},error:null});
  expect(await html()).toContain(target.bio);
  expect(db.profile.mock.calls[0][0]).toMatchObject({viewerId:null,initialFollowing:null,membersOnly:false});
 });
 test('exact scope cap/missing total suppresses counts while verified recent remains',async()=>{
  tables.scope.count=999;
  await html();expect(db.profile.mock.calls[0][0]).toMatchObject({stats:{topicCount:null,commentCount:null},recentTopics:[{id:topic.id}],recentTopicsUnavailable:false});
 });
 test('complete public count zero is verified zero, unrelated author reply scope preserved',async()=>{
  tables.recent=result([]);tables.allTopics=result([]);tables.comments=result(null,0);
  await html();expect(db.profile.mock.calls[0][0]).toMatchObject({stats:{topicCount:0,commentCount:0},recentTopics:[],recentTopicsUnavailable:false});
 });
 test('comment scope over 1000 stops without unbounded ID filtering, exact authored topic count remains',async()=>{
  tables.allTopics=result(Array.from({length:1000},(_,i)=>({...topic,id:uuid(100+i)})),1001);
  await html();expect(db.profile.mock.calls[0][0].stats).toEqual({topicCount:1,commentCount:null});
  expect(db.viewerFrom).not.toHaveBeenCalledWith('comments');
 });
 test('changed category scope after topic read suppresses recent and unverifiable counts',async()=>{
  final.scope=result([{...root,is_private:true},{...leaf},{...hidden},{...hiddenChild}]);
  await html();expect(db.profile.mock.calls[0][0]).toMatchObject({stats:{topicCount:null,commentCount:null},recentTopics:[],recentTopicsUnavailable:false});
 });
 test('changed public topic associations during comment count means reply count unavailable',async()=>{
  final.allTopics=result([{...topic,category_id:root.id,category:{id:root.id,is_private:false}},otherTopic]);
  await html();expect(db.profile.mock.calls[0][0].stats).toEqual({topicCount:1,commentCount:null});
 });
 test('recent query error is explicitly unavailable, not empty/no-discussions or fabricated zero',async()=>{
  tables.recent.error={message:'synthetic'};
  await html();expect(db.profile.mock.calls[0][0]).toMatchObject({stats:{topicCount:null,commentCount:4},recentTopics:[],recentTopicsUnavailable:true});
 });
 test('badges must belong to exact profile and exact related badge, project only rendered fields',async()=>{
  tables.badges=result([{user_id:target.id,badge_id:badge.id,badge},{user_id:viewer.id,badge_id:uuid(21),badge:{...badge,id:uuid(21),name:'OTHER_BADGE'}},{user_id:target.id,badge_id:uuid(22),badge:{...badge,id:uuid(23),name:'WRONG_BADGE'}}]);
  await html();expect(db.profile.mock.calls[0][0].badges).toEqual([{name:badge.name,description:badge.description,icon:badge.icon}]);
 });
});
