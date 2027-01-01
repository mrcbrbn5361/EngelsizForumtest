import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import {NextRequest} from 'next/server';
import {GET} from '../api/search/route';
const db=vi.hoisted(()=>({createClient:vi.fn(),from:vi.fn(),select:vi.fn(),or:vi.fn(),in:vi.fn(),order:vi.fn(),limit:vi.fn()}));
vi.mock('@supabase/supabase-js',()=>({createClient:db.createClient}));
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const root={id:uuid(1),parent_id:null,name:'Root',slug:'root',is_private:false};
const leaf={id:uuid(2),parent_id:root.id,name:'Public leaf',slug:'leaf',is_private:false};
const privateRoot={id:uuid(3),parent_id:null,name:'PRIVATE_ROOT',slug:'private-root',is_private:true};
const hiddenChild={id:uuid(4),parent_id:privateRoot.id,name:'PRIVATE_LEAF',slug:'hidden-child',is_private:false};
const group={id:uuid(5),is_private:false};
const privateGroup={id:uuid(6),is_private:true};
const author={id:uuid(7),username:'member',avatar_url:null,privacy_prefs:{secret:'PRIVATE_PREFS'}};
const topic={id:uuid(8),title:'Public search result',content:'**Public snippet** [AUDIO]data:audio/wav;base64,PRIVATE_AUDIO[/AUDIO] '+'x'.repeat(600),
 author_id:author.id,category_id:leaf.id,community_id:null,category:{id:leaf.id,is_private:false},author,created_at:'2027-01-01T00:00:00Z',is_pinned:false,is_locked:false,is_solved:false,comments_count:2,views_count:8,secret:'RAW_TOPIC'};
type Result={data:any,error:any};
let tables:Record<string,Result>,final:Record<string,Result>,reads:Record<string,number>;
function request(q:string){return new NextRequest('https://example.invalid/api/search?'+q)}
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://synthetic.invalid');vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','fixture-anon-not-a-real-key');
 tables={categories:{data:[{...root},{...leaf},{...privateRoot},{...hiddenChild}],error:null},communities:{data:[{...group},{...privateGroup}],error:null},topics:{data:[{...topic,category:{...topic.category}}],error:null}};
 final={};reads={};
 db.from.mockImplementation((name:string)=>{
  reads[name]=(reads[name]||0)+1;
  const result=reads[name]>1&&final[name]?final[name]:tables[name];
  const query:any={select:(field:string)=>{db.select(name,field);return query},in:(...args:any[])=>{db.in(name,...args);return query},or:(...args:any[])=>{db.or(name,...args);return query},
   order:(...args:any[])=>{db.order(name,...args);return query},limit:(...args:any[])=>{db.limit(name,...args);return query},then:(resolve:any)=>Promise.resolve(result).then(resolve)};
  return query;
 });db.createClient.mockReturnValue({from:db.from});
});
afterEach(()=>vi.unstubAllEnvs());
describe('public search actual server route',()=>{
 test('category chooser only returns complete public ancestors and display fields',async()=>{
  const response=await GET(request('mode=categories'));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({categories:[{id:root.id,name:'Root',slug:'root'},{id:leaf.id,name:'Public leaf',slug:'leaf'}]});
  expect(db.from).toHaveBeenCalledExactlyOnceWith('categories');
 });
 test('search retains bounded title/content matching, category slug/id, sort and explicit response projection',async()=>{
  const response=await GET(request('q=engelli&category=leaf'));
  expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(db.createClient).toHaveBeenCalledExactlyOnceWith('https://synthetic.invalid','fixture-anon-not-a-real-key',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  expect(db.in).toHaveBeenCalledWith('topics','category_id',[leaf.id]);
  expect(db.or).toHaveBeenCalledWith('topics','is_private.eq.false,is_private.is.null',{referencedTable:'category'});
  const filter=db.or.mock.calls.find(call=>String(call[1]).startsWith('and('))?.[1];
  expect(filter).toContain('community_id.is.null,community_id.in.('+group.id+')');
  expect(filter).not.toContain(privateGroup.id);expect(filter).toContain('title.ilike.%engelli%');expect(filter).toContain('content.ilike.%engelli%');
  expect(db.order.mock.calls.filter(c=>c[0]==='topics')).toEqual([['topics','created_at',{ascending:false}],['topics','id',{ascending:false}]]);
  expect(db.limit).toHaveBeenCalledExactlyOnceWith('topics',51);
  const body=await response.json();expect(body.truncated).toBe(false);expect(body.results).toHaveLength(1);
  const row=body.results[0];expect(row).toMatchObject({id:topic.id,title:topic.title,category:{id:leaf.id,name:leaf.name,slug:leaf.slug},author:{id:author.id,username:'member',avatar_url:null},replyCount:2,viewCount:8});
  expect(row.snippet.length).toBeLessThanOrEqual(400);expect(row.snippet).toContain('Public snippet');
  expect(JSON.stringify(body)).not.toMatch(/PRIVATE_AUDIO|PRIVATE_PREFS|RAW_TOPIC|"content"|"community_id"/);
  expect(db.select.mock.calls.every(([,s])=>!s.includes('*'))).toBe(true);
 });
 test('literal public group/null legacy remains and private, missing, mismatched, unknown rows never serialize',async()=>{
  tables.categories.data[0].is_private=null;tables.categories.data[1].is_private=null;
  tables.communities.data[0].is_private=null;
  tables.topics.data=[
   {...topic,category:{id:leaf.id,is_private:null}},
   {...topic,id:uuid(9),community_id:group.id},
   {...topic,id:uuid(10),community_id:privateGroup.id,title:'PRIVATE_GROUP'},
   {...topic,id:uuid(11),community_id:uuid(987),title:'MISSING_GROUP'},
   {...topic,id:uuid(12),community_id:undefined,title:'UNKNOWN_GROUP'},
   {...topic,id:uuid(13),category_id:hiddenChild.id,category:{id:hiddenChild.id,is_private:false},title:'PRIVATE_ANCESTOR'},
   {...topic,id:uuid(14),category:{id:hiddenChild.id,is_private:false},title:'MISMATCH_LEAF'},
   {...topic,id:uuid(15),category:{id:leaf.id,is_private:undefined},title:'UNKNOWN_LEAF'},
   {...topic,id:uuid(16),author:{...author,id:uuid(999)}}
  ];
  const body=await (await GET(request('q=public'))).json();
  expect(body.results.map((r:any)=>r.id)).toEqual([uuid(8),uuid(9),uuid(16)]);
  expect(body.results[2].author).toBeNull();
  expect(JSON.stringify(body)).not.toMatch(/PRIVATE_GROUP|MISSING_GROUP|UNKNOWN_GROUP|PRIVATE_ANCESTOR|MISMATCH_LEAF|UNKNOWN_LEAF/);
 });
 test.each(['missing','cycle','duplicate','unknown','private'])('denies %s category chain before topic lookup',async(kind)=>{
  if(kind==='missing')tables.categories.data.shift();
  if(kind==='cycle')tables.categories.data[0].parent_id=leaf.id;
  if(kind==='duplicate')tables.categories.data.push({...root});
  if(kind==='unknown')tables.categories.data[0].is_private=undefined;
  if(kind==='private')tables.categories.data[0].is_private=true;
  expect(await (await GET(request('category='+leaf.id))).json()).toEqual({results:[],truncated:false});
  expect(db.from).not.toHaveBeenCalledWith('topics');
 });
 test('ambiguous slug cannot select one arbitrary public category',async()=>{
  tables.categories.data.push({...leaf,id:uuid(99)});
  expect(await (await GET(request('category=leaf'))).json()).toEqual({results:[],truncated:false});
  expect(db.from).not.toHaveBeenCalledWith('topics');
 });
 test('privacy change during query removes previously public topic',async()=>{
  final.categories={data:[{...root,is_private:true},{...leaf}],error:null};
  expect(await (await GET(request('q=public'))).json()).toEqual({results:[],truncated:false});
 });
 test('community privacy change or duplicate relation during read excludes group',async()=>{
  tables.topics.data.push({...topic,id:uuid(9),community_id:group.id});
  final.communities={data:[{...group},{...group,is_private:true}],error:null};
  const body=await (await GET(request('q=public'))).json();
  expect(body.results.map((r:any)=>r.id)).toEqual([topic.id]);
 });
 test.each(['categories','communities','topics','final-category','final-community'])('fails closed for %s read error and no cached data',async(kind)=>{
  if(kind.startsWith('final-'))final[kind==='final-category'?'categories':'communities']={data:[],error:{message:'synthetic failure'}};
  else tables[kind].error={message:'synthetic failure'};
  const response=await GET(request('q=public'));
  expect(response.status).toBe(503);expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(await response.json()).toEqual({error:'Search unavailable'});
 });
 test('50 visible rows plus one sentinel preserves bounded truncation',async()=>{
  tables.topics.data=Array.from({length:51},(_,i)=>({...topic,id:uuid(100+i)}));
  const body=await (await GET(request('q=public'))).json();
  expect(body.results).toHaveLength(50);expect(body.truncated).toBe(true);
 });
 test.each(['','q=%25%2A','category=%28invalid%29'])('empty/invalid %s query returns valid empty without DB reads',async(q)=>{
  expect(await (await GET(request(q))).json()).toEqual({results:[],truncated:false});
  expect(db.createClient).not.toHaveBeenCalled();
 });
 test('valid UUID category lookup retains category-only browsing without term filter',async()=>{
  const body=await (await GET(request('category='+leaf.id))).json();
  expect(body.results).toHaveLength(1);
  expect(db.in).toHaveBeenCalledWith('topics','category_id',[leaf.id]);
  expect(db.or.mock.calls.some(c=>String(c[1]).includes('title.ilike'))).toBe(false);
 });
});
