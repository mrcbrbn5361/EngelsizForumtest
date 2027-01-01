import {beforeEach,describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const actor='10000000-0000-4000-8000-000000000001';
const mock=vi.hoisted(()=>({provider:vi.fn(),client:vi.fn(),user:vi.fn(),profile:vi.fn()}));
vi.mock('@/lib/gemini',()=>({generateContentOnce:mock.provider,generateContentWithRetry:mock.provider}));
vi.mock('@/lib/supabase/server',()=>({createClient:mock.client,getServerUser:vi.fn(async()=>({id:'10000000-0000-4000-8000-000000000001'}))}));
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j1ioAAAAASUVORK5CYII=';
const payload={imageBase64:png,mimeType:'image/png',expectedUserId:actor,consent:true,locale:'en'};
const post=async(body:unknown=payload)=>{const {POST}=await import('@/app/api/generate-alt-text/route');return POST(new NextRequest('http://localhost/api/generate-alt-text',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));};
beforeEach(()=>{
 vi.resetAllMocks();vi.resetModules();vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('ENGELSIZ_AI_ALT_TEXT_ENABLED','true');vi.stubEnv('GEMINI_API_KEY','synthetic');
 mock.provider.mockResolvedValue({text:'Synthetic image description'});
 mock.user.mockResolvedValue({data:{user:{id:actor}},error:null});
 mock.profile.mockResolvedValue({data:{id:actor,role:'user',account_status:'active',is_bot:false},error:null});
 mock.client.mockResolvedValue({auth:{getUser:mock.user},from:()=>({select:()=>({eq:()=>({maybeSingle:mock.profile})})})});
});
describe('actual image provider boundary',()=>{
 it('default off despite existing key',async()=>{vi.stubEnv('ENGELSIZ_AI_ALT_TEXT_ENABLED','');expect((await post()).status).toBe(503);expect(mock.provider).not.toHaveBeenCalled();});
 it('blocks preview before authentication',async()=>{vi.stubEnv('VERCEL_ENV','preview');expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();});
 it('requires consent',async()=>{expect((await post({...payload,consent:false})).status).toBe(400);expect(mock.provider).not.toHaveBeenCalled();});
 it('blocks inactive actor',async()=>{mock.profile.mockResolvedValue({data:{id:actor,role:'user',account_status:'suspended',is_bot:false},error:null});expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();});
 it('rejects MIME spoofing',async()=>{expect((await post({...payload,mimeType:'image/jpeg'})).status).toBe(400);expect(mock.provider).not.toHaveBeenCalled();});
 it('returns exact verified alt text shape privately',async()=>{const res=await post();expect(res.status).toBe(200);expect(res.headers.get('cache-control')).toBe('private, no-store');expect(await res.json()).toEqual({altText:'Synthetic image description'});expect(mock.provider).toHaveBeenCalledTimes(1);});
});
describe('configuration, images and bounded provider requests',()=>{
 it('GET reports only availability and no provider calls',async()=>{
  const {GET}=await import('@/app/api/generate-alt-text/route');
  expect(await GET().json()).toEqual({enabled:true});
  vi.stubEnv('VERCEL_ENV','preview');expect(await GET().json()).toEqual({enabled:false});
  vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('ENGELSIZ_AI_ALT_TEXT_ENABLED','false');expect(await GET().json()).toEqual({enabled:false});
  expect(mock.provider).not.toHaveBeenCalled();expect(mock.client).not.toHaveBeenCalled();
 });
 it('missing key disabled with no fake alt text',async()=>{vi.stubEnv('GEMINI_API_KEY','');const res=await post();expect(res.status).toBe(503);expect(await res.json()).toEqual({error:'alt_text_disabled'});expect(mock.provider).not.toHaveBeenCalled();});
 it('guest blocked',async()=>{mock.user.mockResolvedValue({data:{user:null},error:null});expect((await post()).status).toBe(401);expect(mock.provider).not.toHaveBeenCalled();});
 it('stale account blocked',async()=>{mock.user.mockResolvedValue({data:{user:{id:'other'}},error:null});expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();});
 it.each(['bot','role','status','wrong-profile','error'])('rejects %s',async(kind)=>{
  const profile={id:actor,role:'user',account_status:'active',is_bot:false};const data=kind==='bot'?{...profile,is_bot:true}:kind==='role'?{...profile,role:'system'}:kind==='status'?{...profile,account_status:'unknown'}:kind==='wrong-profile'?{...profile,id:'other'}:profile;
  mock.profile.mockResolvedValue({data,error:kind==='error'?new Error('synthetic'):null});
  expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();
 });
 it.each([{}, {...payload,mimeType:undefined},{...payload,mimeType:'image/svg+xml'},{...payload,imageBase64:'aGk='},{...payload,imageBase64:'data:image/png;base64,'+png},{...payload,imageBase64:png+'='},{...payload,imageBase64:'%%%%'},{...payload,expectedUserId:'invalid'}])('rejects invalid input',async(body)=>{expect((await post(body)).status).toBe(400);expect(mock.provider).not.toHaveBeenCalled();});
 it('oversized image rejected',async()=>{expect((await post({...payload,imageBase64:'a'.repeat(7_000_001)})).status).toBe(413);expect(mock.provider).not.toHaveBeenCalled();});
 it('uses only accepted image and selected locale, once',async()=>{
  expect((await post({...payload,privateField:'NOT_SENT'})).status).toBe(200);
  const args=mock.provider.mock.calls[0][0];expect(args.contents.parts[0]).toEqual({inlineData:{mimeType:'image/png',data:png}});
  expect(args.contents.parts[1].text).toContain('English');expect(JSON.stringify(args)).not.toContain('NOT_SENT');expect(mock.provider).toHaveBeenCalledTimes(1);
 });
 it('rejects invalid/empty provider description rather than fabricate',async()=>{mock.provider.mockResolvedValue({text:' '});expect((await post()).status).toBe(500);expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('provides no raw provider error',async()=>{mock.provider.mockRejectedValue(new Error('PRIVATE_ERROR'));const res=await post();expect(res.status).toBe(500);expect(await res.json()).toEqual({error:'alt_text_unavailable'});expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('drops response after account state changed',async()=>{mock.user.mockResolvedValueOnce({data:{user:{id:actor}},error:null}).mockResolvedValueOnce({data:{user:null},error:null});expect((await post()).status).toBe(403);expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('rate limits per verified account and private cache control',async()=>{
  for(let i=0;i<10;i++)expect((await post()).status).toBe(200);
  const denied=await post();expect(denied.status).toBe(429);expect(denied.headers.get('cache-control')).toBe('private, no-store');expect(mock.provider).toHaveBeenCalledTimes(10);
 });
});
