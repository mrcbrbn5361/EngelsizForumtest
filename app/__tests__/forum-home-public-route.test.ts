import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import {NextRequest} from 'next/server';
import {GET} from '../api/forum-home/route';
const db=vi.hoisted(()=>({createClient:vi.fn(),from:vi.fn(),select:vi.fn(),in:vi.fn(),or:vi.fn(),order:vi.fn(),limit:vi.fn(),gte:vi.fn()}));
vi.mock('@supabase/supabase-js',()=>({createClient:db.createClient}));
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const root={id:uuid(1),parent_id:null,is_private:false,name:'Root',slug:'root',description:'Root description'};
const child={id:uuid(2),parent_id:root.id,is_private:false,name:'Child',slug:'child',description:'Public child',topic_count:999,private:'PRIVATE_CATEGORY_FIELD'};
const hiddenRoot={id:uuid(3),parent_id:null,is_private:true,name:'HIDDEN_ROOT',slug:'hidden-root'};
const hiddenChild={id:uuid(4),parent_id:hiddenRoot.id,is_private:false,name:'HIDDEN_CHILD',slug:'hidden-child'};
const group={id:uuid(5),is_private:false},privateGroup={id:uuid(6),is_private:true};
const author={id:uuid(7),username:'member',avatar_url:null,full_name:'Member',private:'PRIVATE_AUTHOR_FIELD'};
const topic={id:uuid(8),category_id:child.id,community_id:null,category:{id:child.id,is_private:false},author_id:author.id,author,title:'Public topic',content:'A long private-to-transport body with **needleterm** [AUDIO]data:audio/wav;base64,PRIVATE_AUDIO[/AUDIO]',comments_count:2,views_count:5,is_pinned:false,is_locked:false,is_solved:false,created_at:'2027-01-01T00:00:00Z',private:'PRIVATE_TOPIC_FIELD'};
type Result={data:any,error:any,count:any};
const result=(data:any,count:number|null=Array.isArray(data)?data.length:null)=>({data,count,error:null});
let tables:Record<string,Result>,final:Record<string,Result>,reads:Record<string,number>;
const request=(query:string)=>new NextRequest('https://example.invalid/api/forum-home?'+query);
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://synthetic.invalid');vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','fixture-only');
 const cats=[{...root},{...child},{...hiddenRoot},{...hiddenChild}];
 tables={scope:result(cats),categories:result(cats.map(c=>({...c}))),communities:result([{...group},{...privateGroup}]),topics:result([{...topic,category:{...topic.category}}]),comments:result(null,3),members:result(null,7),online:result(null,2)};
 final={};reads={};
 db.from.mockImplementation((table:string)=>{
  let categoryDetails=false,online=false;
  const resolved=()=>{
   const kind=table==='categories'?(categoryDetails?'categories':'scope'):table==='profiles'?(online?'online':'members'):table;
   reads[kind]=(reads[kind]||0)+1;
   return reads[kind]>1&&final[kind]?final[kind]:tables[kind];
  };
  const q:any={select:(fields:string,options:any)=>{db.select(table,fields,options);categoryDetails=fields.includes('description');return q},gte:(...args:any[])=>{online=true;db.gte(table,...args);return q},then:(next:any)=>Promise.resolve(resolved()).then(next)};
  for(const field of ['in','or','order','limit'] as const)q[field]=(...args:any[])=>{db[field](table,...args);return q};
  return q;
 });db.createClient.mockReturnValue({from:db.from});
});
afterEach(()=>vi.unstubAllEnvs());
describe('home scoped public endpoint',()=>{
 test('recent 50 public topic display fields only and no raw body read/response',async()=>{
  tables.topics.data.push({...topic,id:uuid(9),title:'Public group topic',community_id:group.id});
  const response=await GET(request('mode=topics'));expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  const body=await response.json();
  expect(body.topics).toHaveLength(2);
  expect(body.topics[0]).toMatchObject({id:topic.id,title:topic.title,category_id:child.id,category:{id:child.id,name:child.name,slug:child.slug},author:{id:author.id,username:author.username,full_name:author.full_name},comments_count:2,views_count:5});
  expect(JSON.stringify(body)).not.toMatch(/PRIVATE_|"content"|"community_id"/);
  const field=db.select.mock.calls.find(c=>c[0]==='topics')?.[1];
  expect(field).not.toContain('content');expect(field).not.toContain('*');
  expect(db.limit).toHaveBeenCalledWith('topics',50);
  expect(db.in).toHaveBeenCalledWith('topics','category_id',[root.id,child.id]);
  expect(db.or).toHaveBeenCalledWith('topics','community_id.is.null,community_id.in.('+group.id+')');
  expect(db.createClient).toHaveBeenCalledWith('https://synthetic.invalid','fixture-only',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 });
 test('recent filter matches public body anywhere in bounded loaded IDs but returns no raw content',async()=>{
  tables.topics.data.push({...topic,id:uuid(9),title:'Other',content:'needleterm',category_id:child.id});
  const body=await (await GET(request('mode=topics&q=needleterm&ids='+topic.id))).json();
  expect(body.topics.map((t:any)=>t.id)).toEqual([topic.id]);
  expect(db.in).toHaveBeenCalledWith('topics','id',[topic.id]);
  expect(db.select.mock.calls.find(c=>c[0]==='topics')?.[1]).toContain('content');
  expect(JSON.stringify(body)).not.toMatch(/needleterm|PRIVATE_AUDIO|"content"/);
 });
 test.each(['','ids=invalid','ids='+Array.from({length:51},(_,i)=>uuid(i+10)).join(','),'ids='+topic.id+','+topic.id])('unbounded or invalid recent search scope denied %s',async(extra)=>{
  const response=await GET(request('mode=topics&q=needleterm'+(extra?'&'+extra:'')));
  expect(response.status).toBe(400);expect(db.createClient).not.toHaveBeenCalled();
 });
 test('private ancestry/group, unknown group, wrong relation and duplicate rows omitted',async()=>{
  tables.topics.data.push({...topic,id:uuid(9),title:'PRIVATE_ANCESTOR',category_id:hiddenChild.id,category:{id:hiddenChild.id,is_private:false}},{...topic,id:uuid(10),title:'PRIVATE_GROUP',community_id:privateGroup.id},{...topic,id:uuid(11),title:'UNKNOWN_GROUP',community_id:undefined},{...topic,id:uuid(12),title:'WRONG_RELATION',category:{id:root.id,is_private:false}},topic);
  const body=await (await GET(request('mode=topics'))).json();expect(body.topics.map((t:any)=>t.id)).toEqual([topic.id]);
 });
 test('category scope changes after read suppress topic content',async()=>{
  final.scope=result([{...root,is_private:true},{...child}]);
  expect(await (await GET(request('mode=topics'))).json()).toEqual({topics:[]});
 });
 test('category directory excludes private/orphan/unknown rows and unverified stored counters',async()=>{
  tables.categories.data.push({...child,id:uuid(99),name:'UNKNOWN_ROW'});
  const body=await (await GET(request('mode=categories'))).json();
  expect(body.categories).toEqual([{id:root.id,name:root.name,slug:root.slug,description:root.description,parent_id:null,is_private:false},{id:child.id,name:child.name,slug:child.slug,description:child.description,parent_id:root.id,is_private:false}]);
  expect(JSON.stringify(body)).not.toMatch(/HIDDEN|PRIVATE_|999|UNKNOWN_ROW|topic_count/);
 });
 test('exact finite public topic/category and public-comment count, independent aggregate member counts',async()=>{
  const response=await GET(request('mode=stats'));expect(response.status).toBe(200);
  expect(await response.json()).toEqual({stats:{totalTopics:1,totalComments:3,totalMembers:7,onlineCount:2},categoryTopicCounts:{[root.id]:0,[child.id]:1}});
  expect(db.select).toHaveBeenCalledWith('categories','id,parent_id,is_private,name,slug',{count:'exact'});
  expect(db.select).toHaveBeenCalledWith('communities','id,is_private',{count:'exact'});
  expect(db.select).toHaveBeenCalledWith('comments','id',{count:'exact',head:true});
  expect(db.in).toHaveBeenCalledWith('comments','topic_id',[topic.id]);
  expect(db.or).toHaveBeenCalledWith('comments','visibility.eq.public,visibility.is.null');
  expect(db.select.mock.calls.filter(c=>c[0]==='profiles')).toEqual([['profiles','id',{count:'exact',head:true}],['profiles','id',{count:'exact',head:true}]]);
 });
 test.each(['scope-count','missing-count','wrong-length','private-topic','changed-topic','changed-group','changed-ancestry'])('unknown exact public count %s returns null not false zero',async(kind)=>{
  if(kind==='scope-count')tables.scope.count=999;
  if(kind==='missing-count')tables.topics.count=null;
  if(kind==='wrong-length')tables.topics.count=2;
  if(kind==='private-topic')tables.topics.data[0].community_id=privateGroup.id;
  if(kind==='changed-topic')final.topics=result([{...topic,category_id:root.id,category:{id:root.id,is_private:false}}]);
  if(kind==='changed-group')final.communities=result([{...group,is_private:true},{...privateGroup}]);
  if(kind==='changed-ancestry')final.scope=result([{...root,is_private:true},{...child}]);
  const body=await (await GET(request('mode=stats'))).json();
  expect(body).toEqual({stats:{totalTopics:null,totalComments:null,totalMembers:7,onlineCount:2},categoryTopicCounts:null});
 });
 test('bounded topic enumeration cannot invent all-comment/category counts above 1000',async()=>{
  tables.topics=result(Array.from({length:1000},(_,i)=>({...topic,id:uuid(100+i)})),1001);
  const body=await (await GET(request('mode=stats'))).json();
  expect(body).toEqual({stats:{totalTopics:1001,totalComments:null,totalMembers:7,onlineCount:2},categoryTopicCounts:null});
  expect(db.from).not.toHaveBeenCalledWith('comments');
 });
 test('verified empty material is true zero; independent unavailable comment/member count remains null',async()=>{
  tables.topics=result([]);tables.members={data:null,count:null,error:{message:'synthetic'}};
  const body=await (await GET(request('mode=stats'))).json();
  expect(body).toEqual({stats:{totalTopics:0,totalComments:0,totalMembers:null,onlineCount:2},categoryTopicCounts:{[root.id]:0,[child.id]:0}});
 });
 test('public comment count unavailable does not overwrite verified topic/member counts',async()=>{
  tables.comments={data:null,count:null,error:{message:'synthetic'}};
  const body=await (await GET(request('mode=stats'))).json();
  expect(body).toEqual({stats:{totalTopics:1,totalComments:null,totalMembers:7,onlineCount:2},categoryTopicCounts:{[root.id]:0,[child.id]:1}});
 });
});
