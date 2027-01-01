import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import CommunityPage,{generateMetadata} from '../communities/[id]/page';
const db=vi.hoisted(()=>({createClient:vi.fn(),viewerFrom:vi.fn(),serviceFrom:vi.fn(),auth:vi.fn(),select:vi.fn(),eq:vi.fn(),or:vi.fn(),in:vi.fn(),order:vi.fn(),limit:vi.fn(),detail:vi.fn(),locale:'tr'}));
vi.mock('@/lib/supabase/server',()=>({createClient:db.createClient}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:db.serviceFrom}}));
vi.mock('next/navigation',()=>({notFound:()=>{throw Error('synthetic-not-found')},redirect:(path:string)=>{throw Error('synthetic-redirect:'+path)}}));
vi.mock('next-intl/server',()=>({getLocale:async()=>db.locale}));
vi.mock('@/components/communities/community-detail',()=>({
 CommunityDetail:(props:any)=>{db.detail(props);return React.createElement('div',null,props.community.name,...props.topics.map((topic:any)=>React.createElement('p',{key:topic.id},topic.title)))},
 CommunityUnavailable:()=>React.createElement('div',null,'synthetic-unavailable')
}));
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const user={id:uuid(1)},root={id:uuid(2),name:'Root',slug:'root',parent_id:null,is_private:false};
const leaf={id:uuid(3),name:'Leaf',slug:'leaf',parent_id:root.id,is_private:false};
const hiddenRoot={id:uuid(4),name:'Hidden root',slug:'hidden-root',parent_id:null,is_private:true};
const hiddenLeaf={id:uuid(5),name:'Hidden leaf',slug:'hidden-leaf',parent_id:hiddenRoot.id,is_private:false};
const community={id:uuid(6),slug:'public-group',name:'Public community',description:'Public description',category_id:leaf.id,is_private:false,private:'PRIVATE_GROUP_FIELD'};
const topic={id:uuid(7),title:'Public discussion',category_id:leaf.id,community_id:community.id,category:{id:leaf.id,is_private:false},comments_count:2,content:'PRIVATE_BODY'};
const member={id:uuid(8),community_id:community.id,user_id:user.id};
type Result={data:any,error:any,count?:number|null};
let tables:Record<string,Result>,final:Record<string,Result>,reads:Record<string,number>;
const result=(data:any,count?:number|null)=>({data,error:null,count});
const args=(id=community.slug)=>({params:Promise.resolve({id})});
beforeEach(()=>{
 vi.resetAllMocks();db.locale='tr';vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-fixture-only');vi.stubEnv('VERCEL_ENV','preview');
 tables={viewerGroup:result({...community}),serviceGroup:result({...community}),scope:result([{...root},{...leaf},{...hiddenRoot},{...hiddenLeaf}]),fallback:result({slug:hiddenLeaf.slug}),topics:result([{...topic,category:{...topic.category}}]),memberCount:result(null,3),membership:result({...member})};final={};reads={};
 db.auth.mockResolvedValue({data:{user:{...user}},error:null});
 function from(source:'viewer'|'service',table:string){
  let head=false;
  const resolve=(kind:string)=>{
   reads[kind]=(reads[kind]||0)+1;
   return reads[kind]>1&&final[kind]?final[kind]:tables[kind];
  };
  const q:any={select:(fields:string,options:any)=>{db.select(source,table,fields,options);head=Boolean(options?.head);return q},eq:(...v:any[])=>{db.eq(source,table,...v);return q},or:(...v:any[])=>{db.or(source,table,...v);return q},in:(...v:any[])=>{db.in(source,table,...v);return q},order:(...v:any[])=>{db.order(source,table,...v);return q},limit:(...v:any[])=>{db.limit(source,table,...v);return q},
  maybeSingle:async()=>resolve(table==='communities'?(source==='viewer'?'viewerGroup':'serviceGroup'):table==='categories'?'fallback':'membership'),
  then:(next:any)=>Promise.resolve(resolve(table==='categories'?'scope':table==='community_members'?head?'memberCount':'membership':table)).then(next)};
  return q;
 }
 db.viewerFrom.mockImplementation((table:string)=>from('viewer',table));db.serviceFrom.mockImplementation((table:string)=>from('service',table));
 db.createClient.mockResolvedValue({from:db.viewerFrom,auth:{getUser:db.auth}});
});
afterEach(()=>vi.unstubAllEnvs());
const html=async(id=community.slug)=>renderToStaticMarkup(await CommunityPage(args(id)));
describe('public community detail actual route',()=>{
 test('private or mismatched community response never leaks title/description into metadata',async()=>{
  tables.viewerGroup.data={...community,id:uuid(99),slug:'wrong',is_private:true};
  const metadata=await generateMetadata(args());
  expect(metadata.robots).toEqual({index:false,follow:false});expect(JSON.stringify(metadata)).not.toContain(community.name);
 });
 test('private returned group is unavailable before membership or topic reads',async()=>{
  tables.serviceGroup.data={...community,is_private:true};
  expect(await html()).not.toContain(community.name);
  expect(db.serviceFrom).not.toHaveBeenCalledWith('community_members');expect(db.viewerFrom).not.toHaveBeenCalledWith('topics');
 });
 test('topic list excludes private ancestry and wrong group returned rows',async()=>{
  tables.topics.data.push({...topic,id:uuid(8),title:'PRIVATE_ANCESTRY',category_id:hiddenLeaf.id,category:{id:hiddenLeaf.id,is_private:false}},{...topic,id:uuid(9),title:'WRONG_COMMUNITY',community_id:uuid(99)});
  const markup=await html();expect(markup).toContain(topic.title);expect(markup).not.toMatch(/PRIVATE_ANCESTRY|WRONG_COMMUNITY/);
 });
 test('legacy fallback never redirects into a locally-public child of private ancestor',async()=>{
  tables.serviceGroup.data=null;
  await expect(CommunityPage(args(hiddenLeaf.slug))).rejects.toThrow('synthetic-not-found');
 });
 test('server component only receives consumed community and topic data',async()=>{
  await html();expect(db.detail).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(db.detail.mock.calls[0][0])).not.toMatch(/PRIVATE_BODY|PRIVATE_GROUP_FIELD/);
 });

 test.each(['tr','en'])('public %s metadata + UUID detail preserve exact group, membership and count',async(locale)=>{
  db.locale=locale;tables.viewerGroup.data.is_private=null;tables.serviceGroup.data.is_private=null;
  tables.scope.data[0].is_private=null;tables.scope.data[1].is_private=null;
  const metadata=await generateMetadata(args(community.id));
  expect(metadata.title).toEqual({absolute:community.name+' | EngelsizForum'});
  expect(metadata.alternates?.canonical).toBe('https://engelsizforum.com/communities/'+community.slug);
  expect(metadata.openGraph).toMatchObject({locale:locale==='en'?'en_US':'tr_TR'});
  expect(metadata.robots).toEqual({index:false,follow:false});
  expect(await html(community.id)).toContain(community.name);
  const props=db.detail.mock.calls[0][0];
  expect(props).toMatchObject({community:{id:community.id,slug:community.slug,name:community.name,description:community.description,category_id:leaf.id},
   topics:[{id:topic.id,title:topic.title,comments_count:2}],viewerId:user.id,joined:true,membershipAvailable:true,memberCount:3,topicsFailed:false,preview:true});
  expect(Object.keys(props.community).sort()).toEqual(['id','slug','name','description','category_id'].sort());
  expect(db.eq).toHaveBeenCalledWith('viewer','communities','id',community.id);
  expect(db.eq).toHaveBeenCalledWith('service','communities','id',community.id);
  expect(db.eq).toHaveBeenCalledWith('viewer','topics','community_id',community.id);
  expect(db.in).toHaveBeenCalledWith('viewer','topics','category_id',[root.id,leaf.id]);
  expect(db.or).toHaveBeenCalledWith('viewer','topics','is_private.eq.false,is_private.is.null',{referencedTable:'category'});
  expect(db.limit).toHaveBeenCalledWith('viewer','topics',50);
  expect(db.select).toHaveBeenCalledWith('service','community_members','id',{count:'exact',head:true});
  expect(db.eq).toHaveBeenCalledWith('service','community_members','community_id',community.id);
  expect(db.eq).toHaveBeenCalledWith('service','community_members','user_id',user.id);
 });
 test.each(['wrong-id','wrong-slug','unknown-flag','bad-id','query-error'])('unverified %s service row never reaches count/membership/topic lookup',async(kind)=>{
  const row=tables.serviceGroup.data;
  if(kind==='wrong-id'){row.id=uuid(99);await html(community.id);}
  else{
   if(kind==='wrong-slug')row.slug='wrong';
   if(kind==='unknown-flag')row.is_private=undefined;
   if(kind==='bad-id')row.id='not-uuid';
   if(kind==='query-error')tables.serviceGroup.error={message:'synthetic'};
   expect(await html()).toContain('synthetic-unavailable');
  }
  expect(db.detail).not.toHaveBeenCalled();
  expect(db.serviceFrom).not.toHaveBeenCalledWith('community_members');
  expect(db.viewerFrom).not.toHaveBeenCalledWith('topics');
 });
 test.each(['private','mismatched','error','missing'])('final %s group row discards already-read membership/count/topics',async(kind)=>{
  if(kind==='private')final.serviceGroup=result({...community,is_private:true});
  if(kind==='mismatched')final.serviceGroup=result({...community,id:uuid(99)});
  if(kind==='error')final.serviceGroup={data:null,error:{message:'synthetic'}};
  if(kind==='missing')final.serviceGroup=result(null);
  if(kind==='missing')await expect(CommunityPage(args())).rejects.toThrow('synthetic-not-found');
  else expect(await html()).toContain('synthetic-unavailable');
  expect(db.detail).not.toHaveBeenCalled();
 });
 test.each(['slug','uuid'])('legacy fallback redirects only verified public category by %s',async(kind)=>{
  tables.serviceGroup.data=null;
  await expect(CommunityPage(args(kind==='slug'?leaf.slug:leaf.id))).rejects.toThrow('synthetic-redirect:/category/'+leaf.slug);
  expect(db.serviceFrom).not.toHaveBeenCalledWith('community_members');
 });
 test('no configured service preserves verified legacy category redirect, otherwise unavailable',async()=>{
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','');
  await expect(CommunityPage(args(leaf.slug))).rejects.toThrow('synthetic-redirect:/category/'+leaf.slug);
  expect(await html('unknown')).toContain('synthetic-unavailable');
  expect(db.serviceFrom).not.toHaveBeenCalled();
 });
 test('public group with private own category remains accessible/member; impossible composer link withheld',async()=>{
  tables.serviceGroup.data.category_id=hiddenLeaf.id;
  const markup=await html();
  expect(markup).toContain(community.name);expect(markup).toContain(topic.title);
  expect(db.detail.mock.calls[0][0]).toMatchObject({community:{id:community.id,category_id:null},joined:true,memberCount:3,topicsFailed:false});
 });
 test('changed topic ancestry after topic query hides that title but preserves group and count',async()=>{
  final.scope=result([{...root,is_private:true},{...leaf},{...hiddenRoot},{...hiddenLeaf}]);
  expect(await html()).not.toContain(topic.title);
  expect(db.detail.mock.calls[0][0]).toMatchObject({topics:[],memberCount:3,membershipAvailable:true,joined:true,topicsFailed:false,community:{category_id:null}});
 });
 test.each(['scope','final-scope','topics'])('%s query failure retains group, real membership/count and existing topic retry state',async(kind)=>{
  if(kind==='scope')tables.scope.error={message:'synthetic'};
  if(kind==='final-scope')final.scope={data:null,error:{message:'synthetic'}};
  if(kind==='topics')tables.topics.error={message:'synthetic'};
  expect(await html()).toContain(community.name);
  expect(db.detail.mock.calls[0][0]).toMatchObject({topics:[],topicsFailed:true,memberCount:3,joined:true,membershipAvailable:true});
 });
 test.each(['count-error','count-invalid','membership-error','not-member','wrong-member','anonymous','auth-error'])('%s preserves explicit membership/count confidence',async(kind)=>{
  if(kind==='count-error')tables.memberCount.error={message:'synthetic'};
  if(kind==='count-invalid')tables.memberCount.count=-1;
  if(kind==='membership-error')tables.membership.error={message:'synthetic'};
  if(kind==='not-member')tables.membership.data=null;
  if(kind==='wrong-member')tables.membership.data={...member,user_id:uuid(99)};
  if(kind==='anonymous')db.auth.mockResolvedValue({data:{user:null},error:null});
  if(kind==='auth-error')db.auth.mockResolvedValue({data:{user:{...user}},error:{message:'synthetic'}});
  await html();const props=db.detail.mock.calls[0][0];
  expect(props.memberCount).toBe(kind.startsWith('count-')?null:3);
  expect(props.membershipAvailable).toBe(!['membership-error','wrong-member'].includes(kind));
  expect(props.joined).toBe(kind.startsWith('count-'));
  if(['anonymous','auth-error'].includes(kind)){
   expect(props.viewerId).toBeNull();expect(db.eq.mock.calls.some(c=>c[0]==='service'&&c[1]==='community_members'&&c[2]==='user_id')).toBe(false);
  }
 });
 test('unknown relation, nonpublic ancestry, missing group foreign key and duplicate rows omitted',async()=>{
  tables.topics.data.push({...topic,id:uuid(8),community_id:undefined,title:'UNKNOWN_GROUP'},{...topic,id:uuid(9),category:{id:root.id,is_private:false},title:'WRONG_RELATION'},{...topic,id:uuid(10),category:{id:leaf.id,is_private:undefined},title:'UNKNOWN_FLAG'},{...topic,id:uuid(11),category_id:hiddenLeaf.id,category:{id:hiddenLeaf.id,is_private:false},title:'HIDDEN_ANCESTRY'},topic);
  expect(await html()).not.toMatch(/UNKNOWN_GROUP|WRONG_RELATION|UNKNOWN_FLAG|HIDDEN_ANCESTRY/);
  expect(db.detail.mock.calls[0][0].topics).toEqual([{id:topic.id,title:topic.title,comments_count:2}]);
 });
});
