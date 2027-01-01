import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import DiscussionDetailPage,{generateMetadata} from '../discussions/[id]/page';
const db=vi.hoisted(()=>({from:vi.fn(),select:vi.fn(),update:vi.fn(),filter:vi.fn(),locale:'tr'}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:db.from}}));
vi.mock('next/navigation',()=>({notFound:()=>{throw Error('synthetic-not-found')}}));
vi.mock('next-intl/server',()=>({getLocale:async()=>db.locale,getTranslations:async()=> (key:string)=>key}));
vi.mock('../discussions/[id]/DiscussionDetailClient',()=>({default:()=>null}));
const id='11111111-1111-4111-8111-111111111111';
const author={id:'author',username:'member',avatar_url:null,role:'user',level:1,xp:0,full_name:'Member',bio:'unneeded-private-bio'};
const category={id:'leaf',name:'Leaf',slug:'leaf',is_private:false};
const publicTopic={id,slug:'synthetic-slug',category_id:'leaf',community_id:null,author_id:'author',title:'Synthetic public title',content:'Synthetic content',created_at:'2027-01-01T00:00:00Z',views_count:0,likes_count:0,comments_count:1,is_pinned:false,is_locked:false,is_solved:false,solution_comment_id:null,author,category,search_vector:'unneeded-vector'};
const publicComment={id:'comment',topic_id:id,author_id:'author',content:'Public reply',visibility:'public',is_solution:false,created_at:'2027-01-01T00:00:00Z',likes_count:0,author,disability_type:'unneeded-private-disability'};
type Result={data:any,error:any};
let results:Record<string,Result>;
function buildQuery(table:string){
 const result=results[table];const query:any={
  eq:vi.fn().mockReturnThis(),or:vi.fn((value:string)=>{db.filter(table,value);return query}),order:vi.fn().mockReturnThis(),
  maybeSingle:async()=>result,then:(resolve:any)=>Promise.resolve(result).then(resolve),
 };
 return query;
}
function args(key=id){return {params:Promise.resolve({id:key})}}
beforeEach(()=>{
 vi.clearAllMocks();db.locale='tr';
 results={topics:{data:{...publicTopic},error:null},categories:{data:[{id:'root',parent_id:null,is_private:false},{id:'leaf',parent_id:'root',is_private:false}],error:null},communities:{data:null,error:null},comments:{data:[{...publicComment}],error:null}};
 db.from.mockImplementation((table:string)=>({select:(fields:string)=>{db.select(table,fields);return buildQuery(table)},update:(patch:any)=>{db.update(table,patch);return {eq:async()=>({data:null,error:null})}}}));
});
afterEach(()=>vi.unstubAllEnvs());
describe('public discussion route boundary',()=>{
 test('private ancestor denies page and generic metadata without comment reads or view updates',async()=>{
  results.categories.data[0].is_private=true;
  await expect(DiscussionDetailPage(args())).rejects.toThrow('synthetic-not-found');
  const metadata=await generateMetadata(args());
  expect(metadata.robots).toEqual({index:false,follow:false});
  expect(JSON.stringify(metadata)).not.toContain(publicTopic.title);
  expect(db.update).not.toHaveBeenCalled();expect(db.from).not.toHaveBeenCalledWith('comments');
 });
 test('wrong resource identity denies slug route metadata',async()=>{
  const metadata=await generateMetadata(args('different-slug'));
  expect(JSON.stringify(metadata)).not.toContain(publicTopic.title);
 });
 test('private/unknown/unrelated comments and unconsumed private fields never reach client',async()=>{
  results.comments.data.push({...publicComment,id:'hidden',visibility:'private',content:'hidden body'},{...publicComment,id:'wrong',topic_id:'wrong',content:'wrong body'},{...publicComment,id:'unknown',visibility:undefined,content:'unknown body'});
  const element:any=await DiscussionDetailPage(args());
  expect(element.props.initialComments).toHaveLength(1);
  expect(element.props.initialComments[0].id).toBe('comment');
  expect(JSON.stringify(element.props)).not.toMatch(/unneeded-private|unneeded-vector|hidden body|wrong body|unknown body/);
  expect(db.select.mock.calls.filter(([table])=>table==='topics'||table==='comments').every(([,fields])=>!fields.includes('*'))).toBe(true);
 });

 test.each(['missing','cycle','duplicate','error','unknown','relation-mismatch','missing-topic','topic-error','wrong-id'])('fails closed for %s ancestry/topic',async(kind)=>{
  if(kind==='missing')results.categories.data.shift();
  if(kind==='cycle')results.categories.data[0].parent_id='leaf';
  if(kind==='duplicate')results.categories.data.push({...results.categories.data[0]});
  if(kind==='error')results.categories.error={message:'synthetic error'};
  if(kind==='unknown')results.categories.data[0].is_private=undefined;
  if(kind==='relation-mismatch')results.topics.data.category={...category,id:'other'};
  if(kind==='missing-topic')results.topics.data=null;
  if(kind==='topic-error')results.topics.error={message:'synthetic error'};
  if(kind==='wrong-id')results.topics.data.id='22222222-2222-4222-8222-222222222222';
  const metadata=await generateMetadata(args());
  expect(metadata.robots).toEqual({index:false,follow:false});
  expect(JSON.stringify(metadata)).not.toContain(publicTopic.title);
  await expect(DiscussionDetailPage(args())).rejects.toThrow('synthetic-not-found');
  expect(db.update).not.toHaveBeenCalled();expect(db.from).not.toHaveBeenCalledWith('comments');
 });
 test.each(['private','missing','error','unknown','wrong-id','invalid-foreign-key'])('fails closed for %s community even when category public',async(kind)=>{
  results.topics.data.community_id='community';
  results.communities.data={id:'community',is_private:false};
  if(kind==='private')results.communities.data.is_private=true;
  if(kind==='missing')results.communities.data=null;
  if(kind==='error')results.communities.error={message:'synthetic error'};
  if(kind==='unknown')results.communities.data.is_private=undefined;
  if(kind==='wrong-id')results.communities.data.id='wrong';
  if(kind==='invalid-foreign-key')results.topics.data.community_id=undefined;
  await expect(DiscussionDetailPage(args())).rejects.toThrow('synthetic-not-found');
  expect((await generateMetadata(args())).robots).toEqual({index:false,follow:false});
  expect(db.update).not.toHaveBeenCalled();
 });
 test.each(['tr','en'])('public %s slug and legacy null chain retain UI and SEO in preview',async(locale)=>{
  db.locale=locale;vi.stubEnv('VERCEL_ENV','preview');
  results.categories.data[0].is_private=null;
  results.categories.data[1].is_private=null;
  results.topics.data.category={...category,is_private:null};
  results.topics.data.community_id='community';
  results.communities.data={id:'community',is_private:null};
  results.comments.data.push({...publicComment,id:'legacy',visibility:null});
  const metadata=await generateMetadata(args('synthetic-slug'));
  expect(metadata.title).toEqual({absolute:'Synthetic public title | EngelsizForum'});
  expect(metadata.alternates?.canonical).toBe('https://engelsizforum.com/discussions/'+id);
  expect(metadata.openGraph).toMatchObject({locale:locale==='tr'?'tr_TR':'en_US',type:'article'});
  expect(metadata.robots).toEqual({index:false,follow:false});
  const element:any=await DiscussionDetailPage(args('synthetic-slug'));
  expect(element.props.initialTopic).toMatchObject({id,title:publicTopic.title,author:{id:'author',username:'member'},category:{id:'leaf',is_private:null}});
  expect(element.props.initialComments.map((c:any)=>c.id)).toEqual(['comment','legacy']);
  expect(db.filter).toHaveBeenCalledWith('comments','visibility.eq.public,visibility.is.null');
  expect(db.update).not.toHaveBeenCalled();
 });
 test('public production-format read increments views only after authorization',async()=>{
  vi.stubEnv('VERCEL_ENV','production');
  await DiscussionDetailPage(args());
  expect(db.update).toHaveBeenCalledExactlyOnceWith('topics',{views_count:1});
 });
 test('hidden solution pointer and mismatched embedded author never serialized',async()=>{
  results.topics.data.is_solved=true;results.topics.data.solution_comment_id='hidden';
  results.topics.data.author={...author,id:'wrong-author',full_name:'wrong author private context'};
  results.comments.data.push({...publicComment,id:'hidden',visibility:'private'});
  const element:any=await DiscussionDetailPage(args());
  expect(element.props.initialTopic.solution_comment_id).toBeNull();
  expect(element.props.initialTopic.is_solved).toBe(true);
  expect(element.props.initialTopic.author).toBeUndefined();
  expect(JSON.stringify(element.props)).not.toContain('wrong author private context');
 });
 test('comment query failure does not serialize returned data but keeps public discussion',async()=>{
  results.comments.error={message:'synthetic error'};
  const element:any=await DiscussionDetailPage(args());
  expect(element.props.initialTopic.id).toBe(id);
  expect(element.props.initialComments).toEqual([]);
 });
});
