import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import CategoryPage,{generateMetadata} from '../category/[slug]/page';
const db=vi.hoisted(()=>({createClient:vi.fn(),from:vi.fn(),select:vi.fn(),eq:vi.fn(),or:vi.fn(),order:vi.fn(),limit:vi.fn(),thread:vi.fn(),locale:'tr'}));
vi.mock('@/lib/supabase/server',()=>({createClient:db.createClient}));
vi.mock('next/navigation',()=>({notFound:()=>{throw Error('synthetic-not-found')}}));
vi.mock('next-intl/server',()=>({getLocale:async()=>db.locale}));
vi.mock('next/link',()=>({default:({children,href,...props}:any)=>React.createElement('a',{href,...props},children)}));
vi.mock('@/components/forum/classic-thread-row',()=>({default:({topic}:any)=>{db.thread(topic);return React.createElement('div',{'data-topic':topic.id},topic.title)}}));
vi.mock('@/components/forum/classic-sidebar',()=>({default:()=>null}));
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const root={id:uuid(1),parent_id:null,is_private:false,slug:'root',name:'Root'};
const category={id:uuid(2),parent_id:root.id,is_private:false,slug:'spor-sanat-hobiler',name:'Spor, sanat ve hobiler',description:'Public category description'};
const child={id:uuid(3),parent_id:category.id,is_private:false,slug:'child',name:'Public child',description:'Public child description'};
const group={id:uuid(4),is_private:false},privateGroup={id:uuid(5),is_private:true};
const author={id:uuid(6),username:'member',avatar_url:null,bio:'PRIVATE_BIO'};
const topic={id:uuid(7),title:'Public topic',category_id:category.id,community_id:null,category:{id:category.id,is_private:false},author_id:author.id,author,created_at:'2027-01-01T00:00:00Z',comments_count:3,views_count:9,is_pinned:false,is_locked:false,is_solved:false,content:'PRIVATE_RAW_CONTENT'};
type Result={data:any,error:any};
let tables:Record<string,Result>,final:Record<string,Result>,late:Record<string,Result>,reads:Record<string,number>;
const result=(data:any)=>({data,error:null});
function args(slug=category.slug){return {params:Promise.resolve({slug})}}
beforeEach(()=>{
 vi.resetAllMocks();db.locale='tr';tables={scope:result([{...root},{...category},{...child}]),detail:result({...category}),children:result([{...child}]),topics:result([{...topic,category:{...topic.category}}]),communities:result([{...group},{...privateGroup}])};final={};late={};reads={};
 db.from.mockImplementation((table:string)=>{
  let fields='',parentFilter=false;
  const resolve=(kind:string)=>{
   reads[kind]=(reads[kind]||0)+1;
   return reads[kind]>2&&late[kind]?late[kind]:reads[kind]>1&&final[kind]?final[kind]:tables[kind];
  };
  const query:any={select:(value:string)=>{fields=value;db.select(table,value);return query},eq:(key:string,value:any)=>{db.eq(table,key,value);if(key==='parent_id')parentFilter=true;return query},
   or:(...values:any[])=>{db.or(table,...values);return query},order:(...values:any[])=>{db.order(table,...values);return query},limit:(...values:any[])=>{db.limit(table,...values);return query},
   maybeSingle:async()=>resolve('detail'),then:(next:any)=>Promise.resolve(resolve(table==='categories'?(parentFilter?'children':'scope'):table)).then(next)};
  return query;
 });db.createClient.mockResolvedValue({from:db.from});
});
afterEach(()=>vi.unstubAllEnvs());
const html=async()=>renderToStaticMarkup(await CategoryPage(args()));
describe('category public ancestry, detail and topic scope',()=>{
 test('private ancestor is denied in both metadata and page before topic read',async()=>{
  tables.scope.data[0].is_private=true;
  const metadata=await generateMetadata(args());
  expect(metadata.robots).toEqual({index:false,follow:false});
  expect(JSON.stringify(metadata)).not.toContain(category.description);
  await expect(CategoryPage(args())).rejects.toThrow('synthetic-not-found');
  expect(db.from).not.toHaveBeenCalledWith('topics');
 });
 test('wrong slug response or detail error cannot give public metadata',async()=>{
  tables.detail.data.slug='wrong-slug';tables.detail.error={message:'synthetic'};
  expect((await generateMetadata(args())).robots).toEqual({index:false,follow:false});
 });
 test('private community and unrelated topic never appear in actual SSR',async()=>{
  tables.topics.data.push({...topic,id:uuid(8),title:'PRIVATE_GROUP_TITLE',community_id:privateGroup.id},{...topic,id:uuid(9),title:'WRONG_CATEGORY_TITLE',category_id:root.id});
  const markup=await html();expect(markup).toContain('Public topic');
  expect(markup).not.toContain('PRIVATE_GROUP_TITLE');expect(markup).not.toContain('WRONG_CATEGORY_TITLE');
 });
 test('unrelated or unknown child row never appears in category SSR',async()=>{
  tables.children.data.push({...child,id:uuid(8),parent_id:root.id,name:'WRONG_CHILD',slug:'wrong-child'},{...child,id:uuid(9),name:'UNKNOWN_CHILD',slug:'unknown-child'});
  const markup=await html();expect(markup).toContain('Public child');
  expect(markup).not.toMatch(/WRONG_CHILD|UNKNOWN_CHILD/);
 });
 test('server row props exclude raw content and unrelated profile fields',async()=>{
  await html();expect(db.thread).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(db.thread.mock.calls[0][0])).not.toMatch(/PRIVATE_BIO|PRIVATE_RAW_CONTENT/);
 });

 test.each(['tr','en'])('public %s metadata and actual SSR preserve labels, actions, visible group and child',async(locale)=>{
  db.locale=locale;vi.stubEnv('VERCEL_ENV','preview');
  tables.scope.data[0].is_private=null;tables.scope.data[1].is_private=null;tables.detail.data.is_private=null;
  tables.communities.data[0].is_private=null;
  tables.topics.data.push({...topic,id:uuid(8),title:'Public community topic',community_id:group.id,category:{id:category.id,is_private:null}});
  const metadata=await generateMetadata(args());
  expect(metadata.title).toEqual({absolute:(locale==='en'?'Sports, arts & hobbies':category.name)+' | EngelsizForum'});
  expect(metadata.alternates?.canonical).toBe('https://engelsizforum.com/category/'+category.slug);
  expect(metadata.robots).toEqual({index:false,follow:false});
  const markup=await html();
  expect(markup).toContain(locale==='en'?'Start a topic here':'Bu bölümde konu aç');
  expect(markup).toContain(locale==='en'?'Subcategories':'Alt kategoriler');
  expect(markup).toContain('Public child');expect(markup).toContain('Public community topic');
  expect(db.or).toHaveBeenCalledWith('topics','community_id.is.null,community_id.in.('+group.id+')');
  expect(db.limit).toHaveBeenCalledWith('topics',100);
  expect(db.eq).toHaveBeenCalledWith('categories','id',category.id);
  expect(db.eq).toHaveBeenCalledWith('categories','slug',category.slug);
  expect(db.eq).toHaveBeenCalledWith('categories','parent_id',category.id);
  expect(db.select.mock.calls.every(([,fields])=>!fields.includes('*'))).toBe(true);
 });
 test.each(['missing-parent','cycle','duplicate','unknown','query-error','ambiguous-slug','missing-detail','detail-parent-mismatch','detail-id-mismatch','detail-unknown-flag'])('fails closed for %s category resolution',async(kind)=>{
  if(kind==='missing-parent')tables.scope.data.shift();
  if(kind==='cycle')tables.scope.data[0].parent_id=category.id;
  if(kind==='duplicate')tables.scope.data.push({...category});
  if(kind==='unknown')tables.scope.data[0].is_private=undefined;
  if(kind==='query-error')tables.scope.error={message:'synthetic'};
  if(kind==='ambiguous-slug')tables.scope.data.push({...category,id:uuid(99)});
  if(kind==='missing-detail')tables.detail.data=null;
  if(kind==='detail-parent-mismatch')tables.detail.data.parent_id=child.id;
  if(kind==='detail-id-mismatch')tables.detail.data.id=uuid(99);
  if(kind==='detail-unknown-flag')tables.detail.data.is_private=undefined;
  expect((await generateMetadata(args())).robots).toEqual({index:false,follow:false});
  await expect(CategoryPage(args())).rejects.toThrow('synthetic-not-found');
  expect(db.from).not.toHaveBeenCalledWith('topics');
 });
 test('category turns private after section query, no heading/body serialized',async()=>{
  late.scope=result([{...root,is_private:true},{...category},{...child}]);
  await expect(CategoryPage(args())).rejects.toThrow('synthetic-not-found');
  expect(db.thread).not.toHaveBeenCalled();
 });
 test('category turns private immediately after detail query, generic metadata only',async()=>{
  final.scope=result([{...root,is_private:true},{...category},{...child}]);
  const metadata=await generateMetadata(args());
  expect(metadata.robots).toEqual({index:false,follow:false});
  expect(JSON.stringify(metadata)).not.toContain(category.description);
 });
 test('public child moves to another parent or slug becomes ambiguous before serialization',async()=>{
  late.scope=result([{...root},{...category},{...child,parent_id:root.id}]);
  const markup=await html();
  expect(markup).not.toContain('Public child');
  expect(markup).toContain('Public topic');
 });
 test('community becomes private during topic read; public noncommunity still renders',async()=>{
  tables.topics.data.push({...topic,id:uuid(8),title:'CHANGED_GROUP',community_id:group.id});
  final.communities=result([{...group,is_private:true},{...privateGroup}]);
  const markup=await html();expect(markup).toContain('Public topic');expect(markup).not.toContain('CHANGED_GROUP');
 });
 test.each(['initial-group','final-group','topic','children'])('localized section failure for %s read error, no unsafe data',async(kind)=>{
  db.locale='en';
  if(kind==='initial-group')tables.communities.error={message:'synthetic'};
  if(kind==='final-group')final.communities={data:null,error:{message:'synthetic'}};
  if(kind==='topic')tables.topics.error={message:'synthetic'};
  if(kind==='children')tables.children.error={message:'synthetic'};
  const markup=await html();
  expect(markup).toContain('Sports, arts &amp; hobbies');
  if(kind==='children'){expect(markup).toContain('Subcategories are currently unavailable.');expect(markup).not.toContain('Public child');expect(markup).toContain('Public topic');}
  else{expect(markup).toContain('Topics could not be loaded.');expect(markup).not.toContain('Public topic');expect(markup).toContain('Public child');}
 });
 test('unknown, missing, mismatched category/community rows and duplicate topic excluded; inaccurate author omitted',async()=>{
  tables.topics.data.push({...topic,id:uuid(8),community_id:undefined,title:'UNKNOWN_GROUP'},{...topic,id:uuid(9),community_id:uuid(99),title:'MISSING_GROUP'},{...topic,id:uuid(10),category:{id:root.id,is_private:false},title:'WRONG_RELATION'},{...topic,id:uuid(11),category:{id:category.id,is_private:undefined},title:'UNKNOWN_FLAG'},{...topic,id:uuid(12),author:{...author,id:uuid(99)},title:'Public missing author'},topic);
  const markup=await html();expect(markup).not.toMatch(/UNKNOWN_GROUP|MISSING_GROUP|WRONG_RELATION|UNKNOWN_FLAG/);
  expect(db.thread).toHaveBeenCalledTimes(2);
  expect(db.thread.mock.calls[1][0].author).toBeNull();
 });
});
