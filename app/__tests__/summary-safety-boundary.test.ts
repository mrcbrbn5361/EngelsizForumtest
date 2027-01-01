import {beforeEach,describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const uuid=(n:number)=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const actor=uuid(1),topic=uuid(2),cat=uuid(3),root=uuid(4),group=uuid(5);
const mock=vi.hoisted(()=>({provider:vi.fn(),client:vi.fn(),user:vi.fn(),query:vi.fn()}));
vi.mock('@/lib/yeterly',()=>({summarizeWithYeterly:mock.provider,summarizeWithYeterlyOnce:mock.provider}));
vi.mock('@/lib/supabase/server',()=>({createClient:mock.client}));
const payload={mode:'external',topicId:topic,expectedUserId:actor,consent:true,locale:'en'};
let rows:Record<string,any>;
const post=async(body:unknown=payload)=>{const {POST}=await import('@/app/api/summarize/route');return POST(new NextRequest('http://localhost/api/summarize',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));};
beforeEach(()=>{
 vi.resetAllMocks();vi.resetModules();vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('ENGELSIZ_AI_SUMMARY_ENABLED','true');vi.stubEnv('YETERLY_ENGELSIZFORUM_API_KEY','synthetic');
 mock.provider.mockResolvedValue({summary:'Synthetic summary',model:'synthetic'});
 mock.user.mockResolvedValue({data:{user:{id:actor}},error:null});
 rows={profiles:{id:actor,role:'user',account_status:'active',is_bot:false},topics:{id:topic,author_id:actor,category_id:cat,community_id:group,title:'Own title',content:'Own content.'},categories:[{id:cat,parent_id:root,is_private:false},{id:root,parent_id:null,is_private:false}],communities:{id:group,is_private:false}};
 mock.query.mockImplementation((table:string)=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:rows[table],error:null})}),then:(resolve:any)=>resolve({data:rows[table],error:null})})}));
 mock.client.mockResolvedValue({auth:{getUser:mock.user},from:mock.query});
});
describe('actual summary provider boundary',()=>{
 it('legacy local guest summary never calls external provider',async()=>{
  const res=await post({title:'Manual',content:'Sentence one. Sentence two.',locale:'en'});expect(res.status).toBe(200);expect((await res.json()).source).toBe('local-extractor');expect(mock.provider).not.toHaveBeenCalled();
 });
 it('default off even with key',async()=>{vi.stubEnv('ENGELSIZ_AI_SUMMARY_ENABLED','');expect((await post()).status).toBe(503);expect(mock.provider).not.toHaveBeenCalled();});
 it('preview explicit external blocked',async()=>{vi.stubEnv('VERCEL_ENV','preview');expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();});
 it('requires author consent',async()=>{expect((await post({...payload,consent:false})).status).toBe(400);expect(mock.provider).not.toHaveBeenCalled();});
 it('rejects reader not author',async()=>{rows.topics.author_id=uuid(7);expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();});
 it('rejects private ancestor',async()=>{rows.categories[1].is_private=true;expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();});
 it('uses verified persisted own text not supplied body',async()=>{const res=await post({...payload,content:'PRIVATE_SPOOF'});expect(res.status).toBe(200);expect(res.headers.get('cache-control')).toBe('private, no-store');expect(await res.json()).toMatchObject({text:'Synthetic summary',summary:'Synthetic summary',source:'yeterly'});expect(mock.provider).toHaveBeenCalledTimes(1);expect(JSON.stringify(mock.provider.mock.calls)).not.toContain('PRIVATE_SPOOF');expect(JSON.stringify(mock.provider.mock.calls)).toContain('Own content.');});
});
describe('scope, fallback and legacy compatibility',()=>{
 it('preview local still returns real extracted text with no provider',async()=>{vi.stubEnv('VERCEL_ENV','preview');const res=await post({text:'Readable content. More context.',locale:'en'});expect(await res.json()).toMatchObject({source:'local-extractor',summary:'Readable content. More context.'});expect(mock.provider).not.toHaveBeenCalled();});
 it('empty local result truthful',async()=>{const res=await post({title:'Title',content:'',locale:'en'});expect(await res.json()).toMatchObject({source:'empty-content',text:'No text available to summarize.'});expect(mock.provider).not.toHaveBeenCalled();});
 it('legacy route local regardless of existing key or external flag',async()=>{
  const {POST}=await import('@/app/api/yeterly/summarize/route');
  const res=await POST(new NextRequest('http://localhost/api/yeterly/summarize',{method:'POST',body:JSON.stringify({text:'A fairly long own text. '.repeat(20),mode:'external',consent:true})}));
  expect(res.status).toBe(200);expect(res.headers.get('cache-control')).toBe('private, no-store');expect(await res.json()).toMatchObject({project_id:'engelsizforum',model:'local-extractor',source:'local-extractor'});expect(mock.provider).not.toHaveBeenCalled();expect(mock.client).not.toHaveBeenCalled();
 });
 it.each(['private','unknown','missing','wrong-id'])('blocks %s group',async(kind)=>{
  rows.communities=kind==='missing'?null:kind==='private'?{id:group,is_private:true}:kind==='unknown'?{id:group}: {id:uuid(7),is_private:false};
  expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();
 });
 it('rejects missing category parent',async()=>{rows.categories.pop();expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();});
 it('guest cannot request external summary',async()=>{mock.user.mockResolvedValue({data:{user:null},error:null});expect((await post()).status).toBe(401);expect(mock.provider).not.toHaveBeenCalled();});
 it('stale account rejected',async()=>{mock.user.mockResolvedValue({data:{user:{id:uuid(8)}},error:null});expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();});
 it.each(['suspended','bot','unknown-role','wrong-profile'])('rejects %s actor',async(kind)=>{
  rows.profiles={...rows.profiles,...(kind==='suspended'?{account_status:'suspended'}:kind==='bot'?{is_bot:true}:kind==='unknown-role'?{role:'system'}:{id:uuid(8)})};
  expect((await post()).status).toBe(403);expect(mock.provider).not.toHaveBeenCalled();
 });
 it('strips balanced third-party forum quotes before provider',async()=>{
  rows.topics.content='Own text. [QUOTE="Other"]THIRD_PARTY_PRIVATE[/QUOTE] My remaining question.';
  expect((await post()).status).toBe(200);const call=mock.provider.mock.calls[0][0];expect(call.text).toContain('Own text. My remaining question.');expect(call.text).not.toContain('THIRD_PARTY_PRIVATE');
 });
 it.each(['[QUOTE="Other"]unbalanced','> quote text','<blockquote>quote text</blockquote>','[AUDIO]data:audio/wav;base64,FAKE[/AUDIO]','x'.repeat(20_001)])('rejects ambiguous quoted, audio or oversized author text',async(content)=>{
  rows.topics.content=content;expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();
 });
 it('provider failure produces honest local extraction',async()=>{mock.provider.mockRejectedValue(new Error('PRIVATE_PROVIDER_ERROR'));const res=await post();expect(res.status).toBe(200);expect(await res.json()).toMatchObject({source:'local-extractor',summary:'Own title\n\nOwn content.'});expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('visibility changes during provider call never convey result',async()=>{mock.provider.mockImplementationOnce(async()=>{rows.communities.is_private=true;return {summary:'Should not deliver'};});expect((await post()).status).toBe(404);expect(mock.provider).toHaveBeenCalledTimes(1);});
 it('changed topic author text during authorization never sent',async()=>{let count=0;mock.query.mockImplementation((table:string)=>({select:()=>({eq:()=>({maybeSingle:async()=>{if(table==='topics'&&++count===2)rows.topics.content='Changed';return {data:rows[table],error:null};}}),then:(resolve:any)=>resolve({data:rows[table],error:null})})}));expect((await post()).status).toBe(404);expect(mock.provider).not.toHaveBeenCalled();});
 it('bounded local request body',async()=>{expect((await post({content:'x'.repeat(140000)})).status).toBe(400);expect(mock.provider).not.toHaveBeenCalled();});
});
