import {beforeEach,describe,expect,test,vi} from 'vitest';
import {NextRequest} from 'next/server';
import {GET} from '../api/discussions/route';
const db=vi.hoisted(()=>({createClient:vi.fn(),from:vi.fn(),select:vi.fn(),or:vi.fn(),in:vi.fn(),eq:vi.fn(),ilike:vi.fn(),order:vi.fn(),range:vi.fn(),service:vi.fn()}));
vi.mock('@/lib/supabase/server',()=>({createClient:db.createClient}));
vi.mock('@/lib/supabase',()=>({isSupabaseConfigured:true}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:db.service},getSupabaseServer:db.service}));
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const root={id:uuid(1),parent_id:null,is_private:false,name:'Root',slug:'root'};
const leaf={id:uuid(2),parent_id:root.id,is_private:false,name:'Leaf',slug:'leaf'};
const privateRoot={id:uuid(3),parent_id:null,is_private:true,name:'PRIVATE_ROOT',slug:'hidden-root'};
const privateChild={id:uuid(4),parent_id:privateRoot.id,is_private:false,name:'PRIVATE_LEAF',slug:'hidden-child'};
const group={id:uuid(5),is_private:false},privateGroup={id:uuid(6),is_private:true};
const author={id:uuid(7),username:'member',role:'user',avatar_url:null,private:'PRIVATE_PROFILE'};
const topic={id:uuid(8),title:'Public topic',content:'<p>Public excerpt</p> [AUDIO]data:audio/wav;base64,PRIVATE_AUDIO[/AUDIO]',slug:'public-topic',author_id:author.id,category_id:leaf.id,community_id:null,author,category:{id:leaf.id,is_private:false,name:leaf.name,slug:leaf.slug},views_count:3,comments_count:2,is_solved:true,is_pinned:false,created_at:'2027-01-01T00:00:00Z'};
type Result={data:any,error:any,count:any};
let tables:Record<string,Result>,final:Record<string,Result>,reads:Record<string,number>;
const result=(data:any,count:number|null=Array.isArray(data)?data.length:null)=>({data,count,error:null});
const request=(query='')=>new NextRequest('https://example.invalid/api/discussions'+query,{headers:{cookie:'session=fixture',authorization:'Bearer synthetic',origin:'https://external.invalid'}});
beforeEach(()=>{
 vi.resetAllMocks();tables={categories:result([{...root},{...leaf},{...privateRoot},{...privateChild}]),communities:result([{...group},{...privateGroup}]),topics:result([{...topic,category:{...topic.category}}])};final={};reads={};
 db.from.mockImplementation((table:string)=>{
  reads[table]=(reads[table]||0)+1;const output=reads[table]>1&&final[table]?final[table]:tables[table];
  const q:any={then:(resolve:any)=>Promise.resolve(output).then(resolve)};
  for(const key of ['select','or','in','eq','ilike','order','range'] as const)q[key]=(...args:any[])=>{db[key](table,...args);return q};
  return q;
 });db.createClient.mockResolvedValue({from:db.from});
});
async function expectFailure(){const r=await GET(request());expect(r.status).toBe(500);expect(await r.json()).toEqual({status:'error',message:'Tartışmalar getirilemedi'});expect(r.headers.get('cache-control')).toBe('private, no-store');}
describe('public REST exact count/visibility boundary',()=>{
 test('private ancestor row returned despite scope must deny entire result and count',async()=>{
  tables.topics=result([{...topic,category_id:privateChild.id,category:{id:privateChild.id,is_private:false,name:privateChild.name,slug:privateChild.slug}}]);
  await expectFailure();
 });
 test('private community row returned despite scope must deny entire result and count',async()=>{
  tables.topics=result([{...topic,community_id:privateGroup.id}]);
  await expectFailure();
 });
 test('unknown exact count must fail rather than substitute page length',async()=>{
  tables.topics.count=null;
  await expectFailure();
 });
 test('out-of-range empty page preserves verified total without fabricating zero',async()=>{
  tables.topics=result([],5);
  const r=await GET(request('?page=2&limit=20'));expect(r.status).toBe(200);
  expect(await r.json()).toEqual({status:'success',meta:{page:2,limit:20,total:5,has_more:false},discussions:[]});
 });
 test('scope changes after topic query mean exact count is no longer trustworthy',async()=>{
  final.categories=result([{...root,is_private:true},{...leaf},{...privateRoot},{...privateChild}]);
  await expectFailure();
 });
 test('incomplete category scope cannot silently report exact public total',async()=>{
  tables.categories.count=99;
  await expectFailure();
 });

 test('ordinary successful public REST response keeps exact keys and excludes raw content/private fields',async()=>{
  tables.topics.data[0].community_id=group.id;
  tables.categories.data[0].is_private=null;tables.categories.data[1].is_private=null;tables.communities.data[0].is_private=null;
  tables.topics.data[0].category={...topic.category,is_private:null};
  const r=await GET(request('?category=leaf&q=public&limit=1'));
  expect(r.status).toBe(200);expect(r.headers.get('access-control-allow-origin')).toBe('*');
  expect(r.headers.get('cache-control')).toBe('private, no-store');
  const body=await r.json();
  expect(body).toEqual({status:'success',meta:{page:1,limit:1,total:1,has_more:false},discussions:[{
   id:topic.id,title:topic.title,excerpt:'Public excerpt ',slug:topic.slug,views_count:3,replies_count:2,is_pinned:false,is_solved:true,
   author:{id:author.id,username:'member',role:'user',avatar_url:null},category:{name:'Leaf',slug:'leaf'},created_at:topic.created_at,url:'https://www.engelsizforum.com/discussions/'+topic.id
  }]});
  expect(JSON.stringify(body)).not.toMatch(/PRIVATE_AUDIO|PRIVATE_PROFILE|"content"|"community_id"|"category_id"/);
  expect(db.in).toHaveBeenCalledWith('topics','category_id',[leaf.id]);
  expect(db.or).toHaveBeenCalledWith('topics','is_private.eq.false,is_private.is.null',{referencedTable:'category'});
  expect(db.or).toHaveBeenCalledWith('topics','community_id.is.null,community_id.in.('+group.id+')');
  expect(db.eq).toHaveBeenCalledWith('topics','category.slug','leaf');
  expect(db.ilike).toHaveBeenCalledWith('topics','title','%public%');
  expect(db.range).toHaveBeenCalledWith('topics',0,0);
  for(const call of db.select.mock.calls)expect(call[2]).toEqual({count:'exact'});
  expect(db.service).not.toHaveBeenCalled();
 });
 test('full verified first page accurately reports exact total and has_more',async()=>{
  tables.topics=result([{...topic,id:uuid(101)},{...topic,id:uuid(102)}],5);
  const body=await (await GET(request('?limit=2'))).json();
  expect(body.meta).toEqual({page:1,limit:2,total:5,has_more:true});
  expect(body.discussions.map((d:any)=>d.id)).toEqual([uuid(101),uuid(102)]);
 });
 test.each([null,-1,1.5,Number.MAX_SAFE_INTEGER+1,0,2])('invalid/inconsistent exact page count %s fails closed',async(count)=>{
  tables.topics.count=count;await expectFailure();
 });
 test.each(['missing-parent','cycle','duplicate-category','unknown-leaf-flag','wrong-category','missing-group','unknown-group','duplicate-topic','bad-id'])('unexpected %s scope/row fails closed without partial totals',async(kind)=>{
  if(kind==='missing-parent')tables.categories.data[1].parent_id=uuid(999);
  if(kind==='cycle'){tables.categories.data[0].parent_id=leaf.id;tables.categories=result([...tables.categories.data,{...root,id:uuid(99),slug:'independent'}]);}
  if(kind==='duplicate-category')tables.categories=result([...tables.categories.data,{...leaf}]);
  if(kind==='unknown-leaf-flag')tables.topics.data[0].category.is_private=undefined;
  if(kind==='wrong-category')tables.topics.data[0].category={id:root.id,is_private:false};
  if(kind==='missing-group')tables.topics.data[0].community_id=uuid(999);
  if(kind==='unknown-group')tables.topics.data[0].community_id=undefined;
  if(kind==='duplicate-topic')tables.topics=result([topic,topic]);
  if(kind==='bad-id')tables.topics.data[0].id='not-a-topic-id';
  await expectFailure();
 });
 test.each(['scope-count','missing-count','duplicate','query-error','final-change','final-error'])('unverified %s community scope denies exact total',async(kind)=>{
  if(kind==='scope-count')tables.communities.count=100;
  if(kind==='missing-count')tables.communities.count=null;
  if(kind==='duplicate')tables.communities=result([...tables.communities.data,{...group}]);
  if(kind==='query-error')tables.communities.error={message:'synthetic'};
  if(kind==='final-change')final.communities=result([{...group,is_private:true},{...privateGroup}]);
  if(kind==='final-error')final.communities={data:[],count:0,error:{message:'synthetic'}};
  await expectFailure();
 });
 test('exact category slug unknown returns verified zero and no topic query',async()=>{
  const response=await GET(request('?category=hidden-child'));
  expect(await response.json()).toEqual({status:'success',meta:{page:1,limit:20,total:0,has_more:false},discussions:[]});
  expect(db.from).not.toHaveBeenCalledWith('topics');
 });
 test('ambiguous public slug denies rather than report invented zero',async()=>{
  tables.categories=result([...tables.categories.data,{...leaf,id:uuid(99)}]);
  const response=await GET(request('?category=leaf'));expect(response.status).toBe(500);
 });
 test('author mismatch uses existing deleted-user placeholder; long and legacy audio text stays bounded',async()=>{
  tables.topics.data[0].author={...author,id:uuid(99)};
  tables.topics.data[0].content='<p>'+ 'a'.repeat(220)+'</p> [AUDIO]PRIVATE_AUDIO';
  const body=await (await GET(request())).json();
  expect(body.discussions[0].excerpt).toBe('a'.repeat(200));
  expect(body.discussions[0].author).toEqual({id:null,username:'Silinmiş kullanıcı',role:'deleted',avatar_url:null,is_deleted:true});
  expect(JSON.stringify(body)).not.toContain('PRIVATE_AUDIO');
 });
});
