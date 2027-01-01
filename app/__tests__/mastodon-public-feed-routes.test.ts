import { beforeEach, afterEach, describe, test, expect, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as publicGET } from '../api/v1/timelines/public/route';
import { GET as homeGET } from '../api/v1/timelines/home/route';
import { GET as trendsGET } from '../api/v1/trends/statuses/route';
import { GET as accountGET } from '../api/v1/accounts/[id]/statuses/route';

const mocked = vi.hoisted(() => ({
  createClient: vi.fn(),
  verify: vi.fn(),
  privilegedReads: vi.fn(() => { throw new Error('Unexpected service-role access'); }),
}));
vi.mock('server-only', () => ({}));
vi.mock('@supabase/supabase-js', () => ({ createClient: mocked.createClient }));
vi.mock('@/lib/mastodon-auth', () => ({ verifyMastodonRequest: mocked.verify }));
vi.mock('@/lib/supabase-server', () => ({ supabaseServer: { from: mocked.privilegedReads } }));

const category = (id: string, parent_id: string|null, is_private: boolean|null = false) => ({id,parent_id,is_private});
const root=category('root',null), child=category('child','root'), secret=category('secret',null,true);
const unsafeChild=category('unsafe','secret'), legacy=category('legacy',null,null), orphan=category('orphan','unknown');
const categories=[root,child,secret,unsafeChild,legacy,orphan];
const profile={id:'author',username:'testuser',full_name:'Synthetic user',avatar_url:null,bio:'<script>bad</script>',level:2,xp:5,created_at:'2026-01-01T00:00:00Z'};
const topic=(id:string, category_id:string, community_id:string|null=null, is_private:boolean|null=false) => ({
  id, category_id,community_id,category:{id:category_id,is_private},author_id:profile.id,
  title:'Safe <Title>',content:'Hello & bye',created_at:'2026-02-01T00:00:00Z',updated_at:null,comments_count:2,likes_count:3,
  // Verify extraneous DB fixture fields are not serialized even when mock ignores projection.
  sensitiveFixture:'not in payload'
});
const topicRows=[topic('valid','child'),topic('private','secret',null,true),topic('private-ancestor','unsafe'),topic('legacy','legacy',null,null),topic('community','root','other'),topic('orphan','orphan'),topic('inline-private','root',null,true)];
type ResponseStub={data:unknown,error:unknown};
type Record={table:string,steps:unknown[][]};
const data=(value:unknown):ResponseStub=>({data:value,error:null});
const error:ResponseStub={data:null,error:{message:'synthetic error'}};
let records:Record[]=[];
function queueClient(results:ResponseStub[]){
  const queue=[...results];
  mocked.createClient.mockImplementation(() => ({
    from(table:string){
      const record:Record={table,steps:[]};records.push(record);
      const next=queue.shift();
      if(!next)throw Error('Unexpected anonymous query');
      const q:any={then(resolve:(x:ResponseStub)=>unknown){return Promise.resolve(next).then(resolve)}};
      for(const name of ['select','in','is','eq','order','limit','single']){
        q[name]=(...args:unknown[])=>{record.steps.push([name,...args]);return q;};
      }
      return q;
    }
  }));
}
const req=(path:string)=>new NextRequest('https://example.invalid'+path,{headers:{host:'example.invalid','x-forwarded-proto':'https',cookie:'synthetic=not-a-session',authorization:'Bearer test'}});
const routes=[
 {name:'public',limit:20,path:'/api/v1/timelines/public',get:()=>publicGET(req('/api/v1/timelines/public?limit=999&max_id=not-supported'))},
 {name:'home',limit:20,path:'/api/v1/timelines/home',get:()=>homeGET(req('/api/v1/timelines/home?limit=999'))},
 {name:'trends',limit:5,path:'/api/v1/trends/statuses',get:()=>trendsGET(req('/api/v1/trends/statuses?limit=999'))},
 {name:'account',limit:20,path:'/api/v1/accounts/author/statuses',get:()=>accountGET(req('/api/v1/accounts/author/statuses?limit=999'),{params:Promise.resolve({id:'author'})})},
];
const rowsFor=(name:string,first:ResponseStub,second:ResponseStub,third:ResponseStub,includeProfiles=true):ResponseStub[]=> name==='account'?[data(profile),first,second,third]:[first,second,third,...(includeProfiles?[data([profile])]:[])];
beforeEach(()=>{
 records=[];vi.resetAllMocks();
 mocked.verify.mockResolvedValue({id:'synthetic-active-client'});
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://synthetic.invalid');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','synthetic-anon-key');
 vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-privileged-key');
 vi.spyOn(console,'error').mockImplementation(()=>{});
});
afterEach(()=>{vi.unstubAllEnvs();vi.restoreAllMocks();});

describe.each(routes)('$name actual GET handler', ({name,limit,get})=>{
 test('public-only result, response fields, bounded limit, no service data or shared cache',async()=>{
  queueClient(rowsFor(name,data(categories),data(topicRows),data(categories)));
  const response=await get();
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toContain('application/json');
  expect(response.headers.get('access-control-allow-origin')).toBe('*');
  expect(response.headers.get('cache-control') || '').not.toMatch(/public|s-maxage/i);
  const payload=await response.json();
  expect(payload).toHaveLength(1);
  expect(payload[0]).toMatchObject({id:'valid',visibility:'public',replies_count:2,favourites_count:3,uri:'https://example.invalid/api/v1/statuses/valid',account:{id:'author',username:'testuser'}});
  expect(payload[0].content).toContain('&lt;Title&gt;');
  expect(payload[0].content).toContain('Hello &amp; bye');
  expect(JSON.stringify(payload)).not.toContain('sensitiveFixture');
  expect(JSON.stringify(payload)).not.toContain('<script>');
  expect(mocked.createClient).toHaveBeenCalledExactlyOnceWith('https://synthetic.invalid','synthetic-anon-key',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  expect(mocked.privilegedReads).not.toHaveBeenCalled();
  const q=records.find(x=>x.table==='topics')!;
  expect(q.steps).toContainEqual(['in','category_id',['root','child']]);
  expect(q.steps).toContainEqual(['is','community_id',null]);
  expect(q.steps).toContainEqual(['eq','category.is_private',false]);
  expect(q.steps).toContainEqual(['order','created_at',{ascending:false}]);
  expect(q.steps).toContainEqual(['limit',limit]);
  expect(q.steps).not.toContainEqual(['select','*']);
  if(name==='account')expect(q.steps).toContainEqual(['eq','author_id','author']);
  if(name==='home')expect(mocked.verify).toHaveBeenCalledOnce();
 });
 test('category privacy changed after topic read -> empty response',async()=>{
  const changed=[category('root',null,true),child];
  queueClient(rowsFor(name,data(categories),data([topic('valid','child')]),data(changed),false));
  const response=await get();
  expect(response.status).toBe(200);expect(await response.json()).toEqual([]);
  expect(response.headers.get('cache-control') || '').not.toMatch(/public|s-maxage/i);
  expect(mocked.privilegedReads).not.toHaveBeenCalled();
 });
 test('category read fails closed; trend legacy behavior empty 200, others 500',async()=>{
  queueClient(name==='account'?[data(profile),error]:[error]);
  const response=await get();
  expect(response.status).toBe(name==='trends'?200:500);
  expect(await response.json()).toEqual(name==='trends'?[]:{error:'Database error'});
  expect(response.headers.get('cache-control') || '').not.toMatch(/public|s-maxage/i);
  expect(records.some(x=>x.table==='topics')).toBe(false);
 });
 test('topic query failure never returns a partial payload',async()=>{
  queueClient(name==='account'?[data(profile),data(categories),error]:[data(categories),error]);
  const response=await get();
  expect(response.status).toBe(name==='trends'?200:500);
  expect(await response.json()).toEqual(name==='trends'?[]:{error:'Database error'});
 });
});
test('home denies gate before anonymous feed/query',async()=>{
 mocked.verify.mockResolvedValue(null);queueClient([]);
 const response=await routes[1].get();
 expect(response.status).toBe(401);expect(await response.json()).toEqual({error:'Unauthorized'});
 expect(mocked.createClient).not.toHaveBeenCalled();expect(records).toEqual([]);
 expect(response.headers.get('cache-control') || '').not.toMatch(/public|s-maxage/i);
});
test('account missing profile -> 404 without fetching topics',async()=>{
 queueClient([data(null)]);
 const response=await routes[3].get();
 expect(response.status).toBe(404);expect(await response.json()).toEqual({error:'Account not found'});
 expect(records.map(x=>x.table)).toEqual(['profiles']);
});
