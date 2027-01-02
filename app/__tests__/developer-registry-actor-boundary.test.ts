import {beforeEach,describe,expect,test,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mocked=vi.hoisted(()=>({createClient:vi.fn(),getUser:vi.fn(),from:vi.fn(),select:vi.fn(),eq:vi.fn(),order:vi.fn(),crypto:vi.fn()}));
vi.mock('@/lib/supabase/server',()=>({createClient:mocked.createClient}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:mocked.from}}));
vi.mock('@/lib/oauth/crypto',()=>({generateClientId:mocked.crypto,generateClientSecret:mocked.crypto,hashClientSecret:mocked.crypto}));
import {GET} from '../api/developer/apps/route';
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const publicApp={client_id:'synthetic-client-a',client_name:'Synthetic app A',redirect_uris:['https://example.invalid/callback'],description:null,logo_url:null,created_at:'2027-01-01T00:00:00Z',updated_at:'2027-01-01T00:00:00Z'};
const row={...publicApp,owner_id:A};
const request=(expected?:string)=>new NextRequest('https://example.invalid/api/developer/apps',{headers:expected===undefined?{}:{'x-ef-expected-actor':expected}});
const call=(expected?:string)=>(GET as unknown as (req:NextRequest)=>Promise<Response>)(request(expected));
const noCache=(r:Response)=>{expect(r.headers.get('cache-control')).toContain('private');expect(r.headers.get('cache-control')).toContain('no-store')};
beforeEach(()=>{
 vi.resetAllMocks();mocked.createClient.mockResolvedValue({auth:{getUser:mocked.getUser}});
 mocked.getUser.mockResolvedValue({data:{user:{id:A}},error:null});
 mocked.from.mockReturnValue({select:mocked.select});mocked.select.mockReturnValue({eq:mocked.eq});mocked.eq.mockReturnValue({order:mocked.order});
 mocked.order.mockResolvedValue({data:[row],error:null});
});
describe('Developer registry GET exact actor and owner boundary',()=>{
 test('matching browser actor gets an exact receipt and no raw owner or secret fields',async()=>{
  mocked.order.mockResolvedValue({data:[{...row,client_secret_hash:'SYNTHETIC_NOT_PUBLIC'}],error:null});
  const r=await call(A);expect(r.status).toBe(200);noCache(r);
  expect(await r.json()).toEqual({apps:[publicApp],total:1,actorId:A});
  expect(mocked.from).toHaveBeenCalledWith('oauth_clients');expect(mocked.select.mock.calls[0][0]).toContain('owner_id');expect(mocked.eq).toHaveBeenCalledWith('owner_id',A);
  expect(mocked.crypto).not.toHaveBeenCalled();
 });
 test('legacy authorized GET preserves success payload without actor receipt',async()=>{
  const r=await call();expect(r.status).toBe(200);noCache(r);expect(await r.json()).toEqual({apps:[publicApp],total:1});
 });
 test('stale expected actor is rejected before database access',async()=>{
  mocked.getUser.mockResolvedValue({data:{user:{id:B}},error:null});const r=await call(A);expect(r.status).toBe(403);noCache(r);expect(mocked.from).not.toHaveBeenCalled();expect(await r.json()).not.toHaveProperty('apps');
 });
 test('blank expected actor fails closed rather than falling back to legacy',async()=>{
  const r=await call('');expect(r.status).toBe(403);noCache(r);expect(mocked.from).not.toHaveBeenCalled();
 });
 test.each(['wrong-owner','missing-owner','null-rows','non-array'])('unverified %s data does not reach caller',async(kind)=>{
  const data=kind==='wrong-owner'?[{...row,owner_id:B}]:kind==='missing-owner'?[publicApp]:kind==='null-rows'?null:{...row};
  mocked.order.mockResolvedValue({data,error:null});const r=await call(A);expect(r.status).not.toBe(200);noCache(r);expect(await r.json()).not.toHaveProperty('apps');
 });
 test('empty verified list remains a valid receipt',async()=>{
  mocked.order.mockResolvedValue({data:[],error:null});const r=await call(A);expect(r.status).toBe(200);noCache(r);expect(await r.json()).toEqual({apps:[],total:0,actorId:A});
 });
 test('unauthenticated owner denied without query',async()=>{
  mocked.getUser.mockResolvedValue({data:{user:null},error:null});const r=await call(A);expect(r.status).toBe(401);noCache(r);expect(mocked.from).not.toHaveBeenCalled();
 });
 test('database failure remains distinct from an empty list',async()=>{
  mocked.order.mockResolvedValue({data:null,error:{message:'SYNTHETIC_DATABASE_FAILURE'}});const r=await call(A);expect(r.status).toBe(500);noCache(r);expect(await r.json()).not.toHaveProperty('apps');
 });
});
describe('Developer registry GET diagnostic boundary',()=>{
 const canary='SYNTHETIC_DIAGNOSTIC_CANARY';
 test('database failure exposes only stable generic response and a non-diagnostic log',async()=>{
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try {
   mocked.order.mockResolvedValue({data:null,error:{message:canary,details:canary,hint:canary,code:'SYNTHETIC'}});
   const r=await call(A);expect(r.status).toBe(500);noCache(r);
   const body=await r.json();expect(body).toEqual({error:'database_error',message:'Uygulamalar listelenirken bir hata oluştu.'});
   expect(JSON.stringify(body)).not.toContain(canary);
   expect(log).toHaveBeenCalledOnce();expect(log.mock.calls[0]).toHaveLength(1);
   expect(typeof log.mock.calls[0][0]).toBe('string');expect(log.mock.calls[0][0]).not.toContain(canary);
  } finally {log.mockRestore()}
 });
 test.each(['error-object','plain-object'])('unexpected %s never leaks to response or logs',async(kind)=>{
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try {
   mocked.createClient.mockRejectedValue(kind==='error-object'?new Error(canary):{message:canary,detail:canary});
   const r=await call(A);expect(r.status).toBe(500);noCache(r);
   expect(await r.json()).toEqual({error:'server_error',message:'Sunucu hatası oluştu.'});
   expect(log).toHaveBeenCalledOnce();expect(log.mock.calls[0]).toHaveLength(1);
   expect(typeof log.mock.calls[0][0]).toBe('string');expect(log.mock.calls[0][0]).not.toContain(canary);
   expect(mocked.from).not.toHaveBeenCalled();
  } finally {log.mockRestore()}
 });
});
