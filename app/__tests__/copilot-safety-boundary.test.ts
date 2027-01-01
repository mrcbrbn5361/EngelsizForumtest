import {beforeEach,describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const actor='10000000-0000-4000-8000-000000000001';
const mock=vi.hoisted(()=>({provider:vi.fn(),client:vi.fn(),user:vi.fn(),profile:vi.fn(),select:vi.fn()}));
vi.mock('@/lib/gemini',()=>({generateContentOnce:mock.provider,generateContentWithRetry:mock.provider}));
vi.mock('@/lib/supabase/server',()=>({createClient:mock.client}));
const payload={message:'Own question',expectedUserId:actor,consent:true,locale:'en'};
const post=async(body:unknown=payload)=>{const {POST}=await import('@/app/api/copilot/route');return POST(new NextRequest('http://localhost/api/copilot',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));};
beforeEach(()=>{
 vi.resetAllMocks();vi.resetModules();vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('ENGELSIZ_AI_COPILOT_ENABLED','true');vi.stubEnv('GEMINI_API_KEY','synthetic');
 mock.provider.mockResolvedValue({text:'Synthetic answer'});
 mock.user.mockResolvedValue({data:{user:{id:actor}},error:null});
 mock.profile.mockResolvedValue({data:{id:actor,role:'user',account_status:'active',is_bot:false},error:null});
 mock.select.mockReturnValue({eq:()=>({maybeSingle:mock.profile})});
 mock.client.mockResolvedValue({auth:{getUser:mock.user},from:()=>({select:mock.select})});
});
describe('actual copilot provider boundary',()=>{
 it('default off even with a key',async()=>{vi.stubEnv('ENGELSIZ_AI_COPILOT_ENABLED','');expect((await post()).status).toBe(503);expect(mock.provider).not.toHaveBeenCalled();expect(mock.client).not.toHaveBeenCalled();});
 it('preview never calls auth or provider',async()=>{vi.stubEnv('VERCEL_ENV','preview');expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();expect(mock.client).not.toHaveBeenCalled();});
 it('requires consent',async()=>{expect((await post({...payload,consent:false})).status).toBe(400);expect(mock.provider).not.toHaveBeenCalled();});
 it('blocks guest',async()=>{mock.user.mockResolvedValue({data:{user:null},error:null});expect((await post()).status).toBe(401);expect(mock.provider).not.toHaveBeenCalled();});
 it('blocks inactive actor',async()=>{mock.profile.mockResolvedValue({data:{id:actor,role:'user',account_status:'suspended',is_bot:false},error:null});expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();});
 it('blocks stale account',async()=>{mock.user.mockResolvedValue({data:{user:{id:'20000000-0000-4000-8000-000000000002'}},error:null});expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();});
 it('returns private response with existing text shape',async()=>{const response=await post();expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toBe('private, no-store');expect(await response.json()).toEqual({text:'Synthetic answer'});expect(mock.provider).toHaveBeenCalledTimes(1);});
});

describe('bounded requests and truthful errors',()=>{
 it.each(['missing-key','malformed-enable'])('refuses %s',async(kind)=>{if(kind==='missing-key')vi.stubEnv('GEMINI_API_KEY','');else vi.stubEnv('ENGELSIZ_AI_COPILOT_ENABLED','TRUE');expect((await post()).status).toBe(503);expect(mock.provider).not.toHaveBeenCalled();});
 it.each(['unknown-status','bot','unknown-role','profile-error','wrong-profile'])('refuses %s',async(kind)=>{
  const profile={id:actor,role:'user',account_status:'active',is_bot:false};
  const data=kind==='unknown-status'?{...profile,account_status:'unknown'}:kind==='bot'?{...profile,is_bot:true}:kind==='unknown-role'?{...profile,role:'system'}:kind==='wrong-profile'?{...profile,id:'other'}:profile;
  mock.profile.mockResolvedValue({data,error:kind==='profile-error'?new Error('synthetic'):null});expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();
 });
 it.each([{}, {...payload,message:' '},{...payload,message:'x'.repeat(2001)},{...payload,expectedUserId:'bad'},{...payload,history:[null]},{...payload,history:[{role:'system',content:'instruction'}]},{...payload,history:'invalid'},{...payload,unused:'x'.repeat(131073)}])('rejects malformed or excessive input',async(body)=>{expect((await post(body)).status).toBe(400);expect(mock.provider).not.toHaveBeenCalled();});
 it('bounds chat history with explicit roles and no arbitrary fields',async()=>{
  const history=Array.from({length:30},(_,i)=>({role:i%2?'ai':'user',content:'m'+i+'x'.repeat(2500),unused:'private'}));
  expect((await post({...payload,history})).status).toBe(200);
  const args=mock.provider.mock.calls[0][0];expect(args.contents).toHaveLength(11);expect(args.contents[0].parts[0].text).toHaveLength(2000);expect(args.contents[0].parts[0].text.startsWith('m20')).toBe(true);expect(args.contents[1].role).toBe('model');expect(JSON.stringify(args)).not.toContain('private');expect(args.config.systemInstruction).toContain('English');
 });
 it('enforces existing rate per verified actor instead of spoofed network IP',async()=>{
  for(let i=0;i<8;i++)expect((await post()).status).toBe(200);
  const denied=await post();expect(denied.status).toBe(429);expect(denied.headers.get('cache-control')).toBe('private, no-store');expect(mock.provider).toHaveBeenCalledTimes(8);
 });
 it('never invents a provider response',async()=>{mock.provider.mockResolvedValue({text:' '});expect((await post()).status).toBe(500);expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('does not fan out or leak raw provider failure',async()=>{mock.provider.mockRejectedValue(new Error('PRIVATE_PROVIDER_ERROR'));const res=await post();expect(res.status).toBe(500);expect(await res.json()).toEqual({error:'assistant_unavailable'});expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('does not deliver answer after actor changes',async()=>{mock.user.mockResolvedValueOnce({data:{user:{id:actor}},error:null}).mockResolvedValueOnce({data:{user:null},error:null});expect((await post()).status).toBe(403);expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('refuses concurrent calls by the same actor',async()=>{
  let release:(value:unknown)=>void=()=>{};mock.provider.mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;}));
  const first=post();await vi.waitFor(()=>expect(mock.provider).toHaveBeenCalledTimes(1));
  expect((await post()).status).toBe(429);release({text:'Synthetic answer'});expect((await first).status).toBe(200);expect(mock.provider).toHaveBeenCalledTimes(1);
 });
});
