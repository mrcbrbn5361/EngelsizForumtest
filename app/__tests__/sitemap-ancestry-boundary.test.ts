import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import sitemap from '../sitemap';
import {canonicalUrl,PUBLIC_STATIC_PATHS} from '@/lib/site-seo';
const {createClient,from,select}=vi.hoisted(()=>({createClient:vi.fn(),from:vi.fn(),select:vi.fn()}));
vi.mock('@supabase/supabase-js',()=>({createClient}));
const root={id:'root',slug:'root',parent_id:null,is_private:false};
const leaf={id:'leaf',slug:'leaf',parent_id:root.id,is_private:false};
const topic={id:'topic',category_id:leaf.id,community_id:null,category:{id:leaf.id,is_private:false}};
const group={id:'group',slug:'group',is_private:false};
let tables:Record<string,{data:any,error:any}>;
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://synthetic.invalid');vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','synthetic-anon-key');
 tables={categories:{data:[{...root},{...leaf}],error:null},communities:{data:[{...group}],error:null},topics:{data:[{...topic,category:{...topic.category}}],error:null}};
 from.mockImplementation((name:string)=>{
  const query:any={select:(fields:string)=>{select(name,fields);return query},or:vi.fn().mockReturnThis(),order:vi.fn().mockReturnThis(),limit:vi.fn().mockReturnThis(),then:(resolve:any)=>Promise.resolve(tables[name]).then(resolve)};
  return query;
 });createClient.mockReturnValue({from});
});
afterEach(()=>vi.unstubAllEnvs());
const urls=async()=> (await sitemap()).map(x=>x.url);
describe('sitemap public ancestry and community boundary',()=>{
 test('private ancestor with public leaf cannot advertise category or topic URLs',async()=>{
  tables.categories.data[0].is_private=true;
  const found=await urls();
  expect(found).not.toContain(canonicalUrl('/category/leaf'));
  expect(found).not.toContain(canonicalUrl('/discussions/topic'));
 });
 test('missing ancestor cannot advertise its apparently public child or topic',async()=>{
  tables.categories.data.shift();
  const found=await urls();
  expect(found).not.toContain(canonicalUrl('/category/leaf'));
  expect(found).not.toContain(canonicalUrl('/discussions/topic'));
 });
 test('missing community foreign key and mismatched category relation deny topic',async()=>{
  tables.topics.data=[{...topic,community_id:undefined},{...topic,id:'mismatch',category:{id:'wrong',is_private:false}}];
  const found=await urls();
  expect(found).not.toContain(canonicalUrl('/discussions/topic'));
  expect(found).not.toContain(canonicalUrl('/discussions/mismatch'));
 });

 test.each(['cycle','duplicate','unknown','missing-parent-field','categories-error'])('denies %s category ancestry',async(kind)=>{
  if(kind==='cycle')tables.categories.data[0].parent_id=leaf.id;
  if(kind==='duplicate')tables.categories.data.push({...root});
  if(kind==='unknown')tables.categories.data[0].is_private=undefined;
  if(kind==='missing-parent-field')tables.categories.data[0].parent_id=undefined;
  if(kind==='categories-error')tables.categories.error={message:'synthetic'};
  const found=await urls();
  expect(found).not.toContain(canonicalUrl('/category/leaf'));
  expect(found).not.toContain(canonicalUrl('/discussions/topic'));
  expect(found).toContain(canonicalUrl('/communities/group'));
  for(const path of PUBLIC_STATIC_PATHS)expect(found).toContain(canonicalUrl(path));
 });
 test.each(['private','missing','unknown','duplicate','query-error','invalid-key'])('denies %s community and preserves public noncommunity topic',async(kind)=>{
  tables.topics.data.push({...topic,id:'group-topic',community_id:group.id});
  if(kind==='private')tables.communities.data[0].is_private=true;
  if(kind==='missing')tables.communities.data=[];
  if(kind==='unknown')tables.communities.data[0].is_private=undefined;
  if(kind==='duplicate')tables.communities.data.push({...group,is_private:true});
  if(kind==='query-error')tables.communities.error={message:'synthetic'};
  if(kind==='invalid-key')tables.topics.data[1].community_id='';
  const found=await urls();
  expect(found).not.toContain(canonicalUrl('/discussions/group-topic'));
  expect(found).toContain(canonicalUrl('/discussions/topic'));
 });
 test.each(['private','null','multi','unknown'])('denies %s embedded category relationship except explicit public-null flag',async(kind)=>{
  if(kind==='private')tables.topics.data[0].category.is_private=true;
  if(kind==='null')tables.topics.data[0].category=null;
  if(kind==='multi')tables.topics.data[0].category=[{id:leaf.id,is_private:false},{id:leaf.id,is_private:false}];
  if(kind==='unknown')tables.topics.data[0].category.is_private=undefined;
  expect(await urls()).not.toContain(canonicalUrl('/discussions/topic'));
 });
 test('public root and child including legacy null flags, public groups and exact canonical URLs remain',async()=>{
  tables.categories.data[0].is_private=null;
  tables.categories.data[1].is_private=null;
  tables.communities.data[0].is_private=null;
  tables.topics.data[0].category={id:leaf.id,is_private:null};
  tables.topics.data.push({...topic,id:'group-topic',category:[{id:leaf.id,is_private:null}],community_id:group.id});
  const entries=await sitemap();
  expect(entries.map(x=>x.url)).toEqual([...PUBLIC_STATIC_PATHS.map(canonicalUrl),...['/category/root','/category/leaf','/communities/group','/discussions/topic','/discussions/group-topic'].map(canonicalUrl)]);
  expect(select.mock.calls).toEqual([['categories','id,slug,parent_id,is_private,created_at'],['communities','id,slug,is_private,created_at'],['topics','id,category_id,community_id,created_at,updated_at,category:categories!inner(id,is_private)']]);
 });
 test('topic query error retains independently public categories and communities, no dynamic topics',async()=>{
  tables.topics.error={message:'synthetic'};
  const found=await urls();
  expect(found).toContain(canonicalUrl('/category/leaf'));
  expect(found).toContain(canonicalUrl('/communities/group'));
  expect(found).not.toContain(canonicalUrl('/discussions/topic'));
 });
});
