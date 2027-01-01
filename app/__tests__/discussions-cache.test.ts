import {beforeEach,describe,expect,test,vi} from 'vitest';
import {NextRequest} from 'next/server';
import {GET,OPTIONS,dynamic} from '../api/discussions/route';
const mocks=vi.hoisted(()=>({
 createClient:vi.fn(),
 configured:true,
 serviceRead:vi.fn(()=>{throw new Error('Unexpected privileged read')})
}));
vi.mock('@/lib/supabase/server',()=>({createClient:mocks.createClient}));
vi.mock('@/lib/supabase',()=>({get isSupabaseConfigured(){return mocks.configured}}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:mocks.serviceRead},getSupabaseServer:mocks.serviceRead}));
const queryLog:{table:string;clauses:unknown[][]}[]=[];
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const idFor=(label:string)=>uuid([...label].reduce((n,c)=>((n*31+c.charCodeAt(0))>>>0),1)+100);
const category={id:uuid(1),parent_id:null,is_private:false,name:'Test',slug:'test'};
const row=(label:string)=>({
 id:idFor(label),title:'Synthetic '+label,content:'<p>Preview & text</p>',slug:label,views_count:4,comments_count:2,is_pinned:false,is_solved:true,
 author_id:uuid(2),category_id:category.id,community_id:null,
 author:{id:uuid(2),username:'synthetic',role:'user',avatar_url:null},category:{id:category.id,is_private:false,name:'Test',slug:'test'},created_at:'2026-01-01T00:00:00Z'
});
const success=(data:unknown,count=0)=>({data,count,error:null});
const topicLog=()=>queryLog.filter(x=>x.table==='topics');
function queueClient(results:unknown[]){
 const queue=[...results];
 mocks.createClient.mockImplementation(async()=>({
   from(table:string){
    const record={table,clauses:[] as unknown[][]};queryLog.push(record);
    const next=table==='categories'?success([category],1):table==='communities'?success([],0):queue.shift();
    if(!next)throw new Error('Unexpected data lookup');
    const q:any={then:(resolve:any)=>Promise.resolve(next).then(resolve)};
    for(const op of ['select','eq','ilike','order','in','or','range'])q[op]=(...args:unknown[])=>{record.clauses.push([op,...args]);return q};
    return q;
   }
 }));
}
const request=(query='',viewer='synthetic-anon')=>new NextRequest('https://example.invalid/api/discussions'+query,{
 headers:{cookie:'session='+viewer,authorization:'Bearer '+viewer,origin:'https://external.invalid'}
});
const noStore=(response:Response)=>{
 expect(response.headers.get('cache-control')).toBe('private, no-store');
 expect(response.headers.get('cdn-cache-control')).toBe('no-store');
 expect(response.headers.get('vercel-cdn-cache-control')).toBe('no-store');
 expect(response.headers.get('vary')).toBe('Cookie, Authorization');
 expect(response.headers.get('access-control-allow-origin')).toBe('*');
 expect(response.headers.has('access-control-allow-credentials')).toBe(false);
};
beforeEach(()=>{
 vi.resetAllMocks();
 mocks.configured=true;
 queryLog.length=0;
});
test('route explicitly dynamic; sequential viewers have independent cookie client, never shared response',async()=>{
 expect(dynamic).toBe('force-dynamic');
 queueClient([success([row('first-viewer-fixture')],1),success([row('second-viewer-fixture')],1)]);
 const a=await GET(request('','viewer-a'));
 const b=await GET(request('','viewer-b'));
 noStore(a);noStore(b);
 expect(a.status).toBe(200);expect(b.status).toBe(200);
 expect((await a.json()).discussions.map((r:any)=>r.id)).toEqual([idFor('first-viewer-fixture')]);
 expect((await b.json()).discussions.map((r:any)=>r.id)).toEqual([idFor('second-viewer-fixture')]);
 expect(mocks.createClient).toHaveBeenCalledTimes(2);
 expect(topicLog()).toHaveLength(2);
 expect(queryLog.filter(x=>x.table==='categories')).toHaveLength(4);
 expect(queryLog.filter(x=>x.table==='communities')).toHaveLength(4);
 expect(mocks.serviceRead).not.toHaveBeenCalled();
});
test('response mapping, paging and filters unchanged; requested limit clamped to 50',async()=>{
 queueClient([success([row('sample'),...Array.from({length:49},(_,i)=>row('sample-'+i))],130)]);
 const response=await GET(request('?page=2&limit=999&category=test&q=search'));
 noStore(response);
 expect(response.status).toBe(200);
 const body=await response.json();
 expect(body).toMatchObject({status:'success',meta:{page:2,limit:50,total:130,has_more:true}});
 expect(body.discussions).toHaveLength(50);
 expect(body.discussions[0]).toMatchObject({id:idFor('sample'),title:'Synthetic sample',excerpt:'Preview & text',replies_count:2,is_solved:true,category:{slug:'test'}});
 expect(topicLog()[0].clauses).toContainEqual(['eq','category.slug','test']);
 expect(topicLog()[0].clauses).toContainEqual(['ilike','title','%search%']);
 expect(topicLog()[0].clauses).toContainEqual(['order','is_pinned',{ascending:false}]);
 expect(topicLog()[0].clauses).toContainEqual(['order','created_at',{ascending:false}]);
 expect(topicLog()[0].clauses).toContainEqual(['range',50,99]);
 expect(topicLog()).toHaveLength(1);
});
test.each(['?page=abc','?limit=10abc','?page=1.2','?limit=2e1','?page=9007199254740993','?page=9007199254740991&limit=50'])('invalid range %s rejects before client',async(query)=>{
 const response=await GET(request(query));noStore(response);
 expect(response.status).toBe(400);
 expect(await response.json()).toEqual({status:'error',message:'Geçersiz sayfa veya limit'});
 expect(mocks.createClient).not.toHaveBeenCalled();
});
test.each([['?page=0&limit=-3',1,1],['?page=&limit=',1,20],['',1,20]])('legacy numeric clamp and defaults %s',async(query,page,limit)=>{
 queueClient([success([])]);
 const response=await GET(request(query as string));noStore(response);
 expect(response.status).toBe(200);
 expect(await response.json()).toEqual({status:'success',meta:{page,limit,total:0,has_more:false},discussions:[]});
 expect(topicLog()[0].clauses).toContainEqual(['range',0,(limit as number)-1]);
});
test('deliberately preserve unconfigured preview empty contract without touching database',async()=>{
 mocks.configured=false;
 const response=await GET(request());noStore(response);
 expect(response.status).toBe(200);
 expect(await response.json()).toEqual({status:'success',meta:{page:1,limit:20,total:0,has_more:false},discussions:[]});
 expect(mocks.createClient).not.toHaveBeenCalled();
});
test.each([{data:null,count:0,error:{message:'sensitive fixture'}},{data:[row('partial')],count:1,error:{message:'sensitive fixture'}},{data:null,count:0,error:null}])('failed database read never returns raw errors or partial result',async(result)=>{
 queueClient([result]);
 const response=await GET(request());noStore(response);
 expect(response.status).toBe(500);
 expect(await response.json()).toEqual({status:'error',message:'Tartışmalar getirilemedi'});
});
test('thrown errors return generic private noncached 500',async()=>{
 mocks.createClient.mockRejectedValue(new Error('internal fixture'));
 const response=await GET(request());noStore(response);
 expect(response.status).toBe(500);
 expect(await response.json()).toEqual({status:'error',message:'Tartışmalar getirilemedi'});
});
test('preflight preserves existing methods and CORS, no credentials or shared cache',async()=>{
 const response=await OPTIONS();noStore(response);
 expect(response.status).toBe(204);
 expect(response.headers.get('access-control-allow-methods')).toBe('GET, OPTIONS');
 expect(response.headers.get('access-control-allow-headers')).toBe('Content-Type, Authorization');
 expect(await response.text()).toBe('');
 expect(mocks.createClient).not.toHaveBeenCalled();
});
