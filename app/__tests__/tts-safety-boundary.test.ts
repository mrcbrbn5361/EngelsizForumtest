import {beforeEach,describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const uuid=(n:number)=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const actor=uuid(1),topic=uuid(2),cat=uuid(3),root=uuid(4),group=uuid(5);
const mock=vi.hoisted(()=>({provider:vi.fn(),client:vi.fn(),user:vi.fn(),query:vi.fn()}));
vi.mock('@/lib/yeterly',()=>({generateTTSWithYeterly:mock.provider,generateTTSWithYeterlyOnce:mock.provider}));
vi.mock('@/lib/supabase/server',()=>({createClient:mock.client}));
const payload={mode:'external',topicId:topic,expectedUserId:actor,consent:true,locale:'en'};
const mp3=Buffer.from([0x49,0x44,0x33,0x03,0x00,0x00,0x00,0x00,0x00,0x00,0xff,0xfb,0x90,0x00]).toString('base64');
let rows:Record<string,any>;
const post=async(body:unknown=payload)=>{const {POST}=await import('@/app/api/yeterly/tts/route');return POST(new NextRequest('http://localhost/api/yeterly/tts',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));};
beforeEach(()=>{
 vi.resetAllMocks();vi.resetModules();vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('ENGELSIZ_AI_TTS_ENABLED','true');vi.stubEnv('YETERLY_ENGELSIZFORUM_API_KEY','synthetic');
 mock.provider.mockResolvedValue({audio_base64:mp3,format:'mp3'});
 mock.user.mockResolvedValue({data:{user:{id:actor}},error:null});
 rows={profiles:{id:actor,role:'user',account_status:'active',is_bot:false},topics:{id:topic,author_id:actor,category_id:cat,community_id:group,content:'Own content.'},categories:[{id:cat,parent_id:root,is_private:false},{id:root,parent_id:null,is_private:false}],communities:{id:group,is_private:false}};
 mock.query.mockImplementation((table:string)=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:rows[table],error:null})}),then:(resolve:any)=>resolve({data:rows[table],error:null})})}));
 mock.client.mockResolvedValue({auth:{getUser:mock.user},from:mock.query});
});
describe('actual TTS provider boundary',()=>{
 it('legacy arbitrary text gets honest native fallback not provider',async()=>{const res=await post({text:'Untrusted third-party text'});expect(res.status).toBe(200);expect(await res.json()).toMatchObject({success:false,fallback:'web_speech'});expect(mock.provider).not.toHaveBeenCalled();});
 it('default off even with key',async()=>{vi.stubEnv('ENGELSIZ_AI_TTS_ENABLED','');expect((await post()).status).toBe(503);expect(mock.provider).not.toHaveBeenCalled();});
 it('Preview external refuses',async()=>{vi.stubEnv('VERCEL_ENV','preview');expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();});
 it('requires consent',async()=>{expect((await post({...payload,consent:false})).status).toBe(400);expect(mock.provider).not.toHaveBeenCalled();});
 it('rejects nonauthor',async()=>{rows.topics.author_id=uuid(7);expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();});
 it('rejects private ancestry',async()=>{rows.categories[1].is_private=true;expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();});
 it('uses only persisted author content and preserves audio response',async()=>{const res=await post({...payload,text:'SPOOF_PRIVATE'});expect(res.status).toBe(200);expect(res.headers.get('cache-control')).toBe('private, no-store');expect(await res.json()).toMatchObject({success:true,source:'yeterly',audio_base64:mp3,format:'mp3'});expect(mock.provider).toHaveBeenCalledExactlyOnceWith({text:'Own content.',language:'en-US',format:'mp3'});});
});
describe('authorized own public text and safe audio result',()=>{
 it('missing key refuses without provider',async()=>{vi.stubEnv('YETERLY_ENGELSIZFORUM_API_KEY','');expect((await post()).status).toBe(503);expect(mock.provider).not.toHaveBeenCalled();});
 it('legacy Preview fallback still available',async()=>{vi.stubEnv('VERCEL_ENV','preview');const res=await post({text:'Read locally',locale:'en'});expect(await res.json()).toMatchObject({success:false,fallback:'web_speech',language:'en-US'});expect(mock.provider).not.toHaveBeenCalled();expect(mock.client).not.toHaveBeenCalled();});
 it('unauthenticated external blocked',async()=>{mock.user.mockResolvedValue({data:{user:null},error:null});expect((await post()).status).toBe(401);expect(mock.provider).not.toHaveBeenCalled();});
 it('stale account refused',async()=>{mock.user.mockResolvedValue({data:{user:{id:uuid(8)}},error:null});expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();});
 it.each(['suspended','bot','unknown-role','wrong-profile'])('rejects %s actor',async(kind)=>{
  rows.profiles={...rows.profiles,...(kind==='suspended'?{account_status:'suspended'}:kind==='bot'?{is_bot:true}:kind==='unknown-role'?{role:'system'}:{id:uuid(8)})};
  expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();
 });
 it.each(['private','unknown','missing','wrong-id'])('refuses %s community',async(kind)=>{
  rows.communities=kind==='missing'?null:kind==='private'?{id:group,is_private:true}:kind==='unknown'?{id:group}: {id:uuid(7),is_private:false};
  expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();
 });
 it('removes balanced third-party quotes',async()=>{rows.topics.content='Own text. [QUOTE="Other"]PRIVATE_QUOTE[/QUOTE] Rest.';expect((await post()).status).toBe(200);expect(mock.provider.mock.calls[0][0].text).toBe('Own text. Rest.');});
 it.each(['[QUOTE="Other"]unbalanced','> markdown quote','<blockquote>HTML quote</blockquote>','[AUDIO]data:audio/wav;base64,FAKE[/AUDIO]','x'.repeat(4001)])('rejects ambiguous, recording or too long text',async(content)=>{rows.topics.content=content;expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();});
 it('refuses provider response containing only a remote URL',async()=>{mock.provider.mockResolvedValue({audio_url:'https://invalid.example/private'});const res=await post();expect(await res.json()).toMatchObject({success:false,fallback:'web_speech'});expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('refuses invalid audio base64 or format',async()=>{mock.provider.mockResolvedValue({audio_base64:'aGVsbG8=',format:'mp3'});const res=await post();expect(await res.json()).toMatchObject({success:false,fallback:'web_speech'});expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('provider error not leaked, no retry',async()=>{mock.provider.mockRejectedValue(new Error('PRIVATE_ERROR'));const res=await post();expect(await res.json()).toMatchObject({success:false,fallback:'web_speech'});expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('post-call visibility change rejects result',async()=>{mock.provider.mockImplementationOnce(async()=>{rows.categories[1].is_private=true;return {audio_base64:mp3,format:'mp3'};});expect((await post()).status).toBe(404);expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('per-user quota and no-store',async()=>{for(let i=0;i<5;i++)expect((await post()).status).toBe(200);const res=await post();expect(res.status).toBe(429);expect(res.headers.get('cache-control')).toBe('private, no-store');expect(mock.provider).toHaveBeenCalledTimes(5);});
 it('unknown mode and oversized body refused',async()=>{expect((await post({mode:'bad'})).status).toBe(400);expect((await post({text:'x'.repeat(150000)})).status).toBe(400);expect(mock.provider).not.toHaveBeenCalled();});
});
