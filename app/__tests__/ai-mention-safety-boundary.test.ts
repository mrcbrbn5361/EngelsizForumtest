import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mock=vi.hoisted(()=>({generate:vi.fn(),createClient:vi.fn(),getUser:vi.fn(),service:vi.fn(),viewerFrom:vi.fn(),serviceFrom:vi.fn(),admin:vi.fn(),insert:vi.fn(),update:vi.fn(),select:vi.fn(),rate:vi.fn(),revalidate:vi.fn()}));
vi.mock('next/cache',()=>({revalidatePath:mock.revalidate}));
vi.mock('@/lib/rate-limit',async(importOriginal)=>({...await importOriginal<typeof import('@/lib/rate-limit')>(),checkLimits:mock.rate}));
vi.mock('@/lib/gemini',()=>({generateContentWithRetry:mock.generate,generateContentOnce:mock.generate}));
vi.mock('@/lib/supabase/server',()=>({createClient:mock.createClient,getServerUser:async()=>({id:'00000000-0000-4000-8000-000000000001'})}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:mock.service}));
import {POST} from '../api/ai/mention/route';
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const actor={id:uuid(1),role:'user',account_status:'active',is_bot:false};
const bot={id:uuid(2),username:'EngelsizAI',role:'user',account_status:'active',is_bot:true,avatar_url:null,level:1,xp:0};
const root={id:uuid(3),parent_id:null,is_private:false},leaf={id:uuid(4),parent_id:root.id,is_private:false};
const topic={id:uuid(5),title:'THIRD_PARTY_TITLE',content:'THIRD_PARTY_PRIVATE_TO_PROVIDER',category_id:leaf.id,community_id:null,is_locked:false,author_id:uuid(6),comments_count:2};
const event={id:uuid(7),author_id:actor.id,topic_id:topic.id,visibility:null,content:'@EngelsizAI own question',created_at:'2027-01-01T00:00:00Z'};
type Result={data:any,error:any};
const result=(data:any)=>({data,error:null});
let tables:Record<string,Result>,final:Record<string,Result>,reads:Record<string,number>,lastInserted:any;
const req=(patch:Record<string,unknown>={})=>new NextRequest('https://example.invalid/api/ai/mention',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topicId:topic.id,eventId:event.id,expectedUserId:actor.id,consent:true,userPrompt:event.content,...patch})});
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('ENGELSIZ_AI_MENTION_ENABLED','true');vi.stubEnv('ENGELSIZ_AI_BOT_PROFILE_ID',bot.id);vi.stubEnv('GEMINI_API_KEY','synthetic-key');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-key');
 tables={actor:result({...actor}),bot:result({...bot}),topic:result({...topic}),categories:result([{...root},{...leaf}]),group:result(null),event:result({...event}),existing:result(null),recipient:result({id:topic.author_id,notification_prefs:{}})};final={};reads={};lastInserted=null;
 mock.getUser.mockResolvedValue({data:{user:{id:actor.id}},error:null});
 mock.generate.mockResolvedValue({text:'Synthetic answer'});mock.rate.mockReturnValue(null);
 function from(source:string,table:string){
  let fields='',op='',payload:any;
  const resolve=(kind:string)=>{reads[kind]=(reads[kind]||0)+1;return reads[kind]>1&&final[kind]?final[kind]:tables[kind]};
  const q:any={select:(value:string)=>{fields=value;mock.select(source,table,value);return q},eq:()=>q,is:()=>q,
   insert:(value:any)=>{op='insert';payload=Array.isArray(value)?value[0]:value;mock.insert(source,table,payload);if(table==='comments')lastInserted=payload;return q},
   update:(value:any)=>{op='update';payload=value;mock.update(source,table,value);return q},
   upsert:async(value:any)=>{mock.admin('upsert',value);return {error:null}},
   maybeSingle:async()=>{
    if(table==='profiles')return resolve(source==='viewer'?'actor':fields.includes('notification_prefs')?'recipient':'bot');
    if(table==='topics')return source==='viewer'?resolve('topic'):op==='update'?result({id:topic.id,...payload}):resolve('topic');
    if(table==='communities')return resolve('group');
    if(table==='comments')return source==='viewer'?resolve('event'):op==='insert'?(tables.inserted??result(payload)):resolve('existing');
    if(table==='notifications')return tables.notification??result(payload);
    return result(null);
   },then:(next:any)=>Promise.resolve(table==='categories'?resolve('categories'):result(null)).then(next)};
  return q;
 }
 mock.viewerFrom.mockImplementation(t=>from('viewer',t));mock.serviceFrom.mockImplementation(t=>from('service',t));
 mock.createClient.mockResolvedValue({from:mock.viewerFrom,auth:{getUser:mock.getUser}});
 mock.service.mockImplementation(()=>({from:mock.serviceFrom,auth:{admin:{listUsers:async()=>{mock.admin('list');return {data:{users:[{id:bot.id,email:'engelsizai@engelsizforum.internal'}]}}},updateUserById:async()=>{mock.admin('reset');return {}},createUser:async()=>{mock.admin('create');return {data:{user:{id:bot.id}}}}}}}));
});
afterEach(()=>vi.unstubAllEnvs());
async function denied(patch:Record<string,unknown>={}){
 const response=await POST(req(patch));expect(response.status).not.toBe(200);expect(mock.generate).not.toHaveBeenCalled();expect(mock.insert).not.toHaveBeenCalled();expect(mock.admin).not.toHaveBeenCalled();
}
describe('AI mention authorization and privacy',()=>{
 test('disabled/default never call provider or bot provisioning',async()=>{
  vi.stubEnv('ENGELSIZ_AI_MENTION_ENABLED','');await denied();
 });
 test('private ancestry denies before model/service bot activity',async()=>{
  tables.categories.data[0].is_private=true;await denied();
 });
 test('locked topic denies bot service reply',async()=>{
  tables.topic.data.is_locked=true;await denied();
 });
 test('persisted event wrong actor or no consent denies',async()=>{
  tables.event.data.author_id=uuid(99);await denied({consent:false});
 });
 test('valid reply excludes third-party topic body and does not provision or reset accounts',async()=>{
  const response=await POST(req());expect(response.status).toBe(200);expect(mock.generate).toHaveBeenCalledOnce();
  expect(JSON.stringify(mock.generate.mock.calls)).not.toMatch(/THIRD_PARTY_TITLE|THIRD_PARTY_PRIVATE_TO_PROVIDER/);
  expect(mock.admin).not.toHaveBeenCalled();
 });

 test.each(['preview','missing-key','missing-bot','missing-service'])('unconfigured %s blocks before all viewer/provider/service access',async(kind)=>{
  if(kind==='preview')vi.stubEnv('VERCEL_ENV','preview');
  if(kind==='missing-key')vi.stubEnv('GEMINI_API_KEY','');
  if(kind==='missing-bot')vi.stubEnv('ENGELSIZ_AI_BOT_PROFILE_ID','');
  if(kind==='missing-service')vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','');
  await denied();expect(mock.createClient).not.toHaveBeenCalled();expect(mock.service).not.toHaveBeenCalled();
 });
 test.each(['no-consent','wrong-actor','missing-event','invalid-id','inactive','bot-actor','unknown-account'])('invalid %s request/actor denied before service/model',async(kind)=>{
  const patch:Record<string,unknown>={};
  if(kind==='no-consent')patch.consent=false;
  if(kind==='wrong-actor')patch.expectedUserId=uuid(99);
  if(kind==='missing-event')patch.eventId=undefined;
  if(kind==='invalid-id')patch.topicId='invalid';
  if(kind==='inactive')tables.actor.data.account_status='suspended';
  if(kind==='bot-actor')tables.actor.data.is_bot=true;
  if(kind==='unknown-account')tables.actor.data.account_status=undefined;
  await denied(patch);expect(mock.service).not.toHaveBeenCalled();
 });
 test.each(['private-group','missing-group','unknown-group','wrong-topic','wrong-author','wrong-event','private-event','quoted-tag-only','missing-tag','only-tag','audio','overlimit'])('invalid %s topic/event never calls service/model',async(kind)=>{
  if(kind==='private-group'){tables.topic.data.community_id=uuid(21);tables.group=result({id:uuid(21),is_private:true});}
  if(kind==='missing-group')tables.topic.data.community_id=uuid(21);
  if(kind==='unknown-group')tables.topic.data.community_id=undefined;
  if(kind==='wrong-topic')tables.topic.data.id=uuid(21);
  if(kind==='wrong-author')tables.event.data.author_id=uuid(21);
  if(kind==='wrong-event')tables.event.data.id=uuid(21);
  if(kind==='private-event')tables.event.data.visibility='private';
  if(kind==='quoted-tag-only')tables.event.data.content='[QUOTE="other"]@EngelsizAI hidden question[/QUOTE] hello';
  if(kind==='missing-tag')tables.event.data.content='not a mention';
  if(kind==='only-tag')tables.event.data.content='@EngelsizAI';
  if(kind==='audio')tables.event.data.content='@EngelsizAI hello [AUDIO]data:audio/wav;base64,FAKE[/AUDIO]';
  if(kind==='overlimit')tables.event.data.content='@EngelsizAI '+ 'x'.repeat(2001);
  await denied();expect(mock.service).not.toHaveBeenCalled();
 });
 test.each(['not-bot','staff-bot','wrong-bot-id','inactive-bot','unknown-bot'])('unverified %s config never calls model or mutates account',async(kind)=>{
  if(kind==='not-bot')tables.bot.data.is_bot=false;
  if(kind==='staff-bot')tables.bot.data.role='moderator';
  if(kind==='wrong-bot-id')tables.bot.data.id=uuid(21);
  if(kind==='inactive-bot')tables.bot.data.account_status='suspended';
  if(kind==='unknown-bot')tables.bot.data.is_bot=undefined;
  await denied();
 });
 test('exact author consent and committed own text only; quotes/arbitrary prompt/title not sent, canonical reply/notification',async()=>{
  tables.event.data.content='[QUOTE="Other"]THIRD_PARTY_QUOTE[/QUOTE] @EngelsizAI own question';
  const response=await POST(req({userPrompt:'CLIENT_INJECTED',topicTitle:'CLIENT_TITLE'}));
  expect(response.status).toBe(200);
  expect(mock.generate).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({contents:[{role:'user',parts:[{text:'@EngelsizAI own question'}]}]}));
  expect(JSON.stringify(mock.generate.mock.calls)).not.toMatch(/THIRD_PARTY|CLIENT_INJECTED|CLIENT_TITLE/);
  const body=await response.json();expect(body).toMatchObject({success:true,created:true,comment:{topic_id:topic.id,author_id:bot.id,parent_comment_id:event.id,content:'Synthetic answer',author:{id:bot.id,username:bot.username,role:'user'}}});
  const insert=mock.insert.mock.calls.find(c=>c[1]==='comments')?.[2];
  expect(insert).toMatchObject({id:body.comment.id,visibility:'public',parent_comment_id:event.id,content:'Synthetic answer'});
  expect(mock.insert.mock.calls.find(c=>c[1]==='notifications')?.[2]).toMatchObject({user_id:topic.author_id,sender_id:bot.id,type:'comment',content:'EngelsizAI konunuza bir yanıt ekledi.'});
  expect(mock.select.mock.calls.every(([,table,fields])=>table!=='comments'||!fields.includes('*'))).toBe(true);
  expect(mock.admin).not.toHaveBeenCalled();
 });
 test('exact already-persisted bot reply is recovered without provider or duplicate writes',async()=>{
  const {v5}=await import('uuid');
  const id=v5(JSON.stringify(['engelsizforum-ai-mention',event.id]),v5.URL);
  tables.existing=result({id,topic_id:topic.id,author_id:bot.id,parent_comment_id:event.id,content:'Earlier verified reply',visibility:'public',is_solution:false,created_at:'2027-01-01T00:00:00Z'});
  const response=await POST(req());expect(response.status).toBe(200);expect(await response.json()).toMatchObject({success:true,created:false,comment:{id,content:'Earlier verified reply'}});
  expect(mock.generate).not.toHaveBeenCalled();expect(mock.insert).not.toHaveBeenCalled();
 });
 test('model failure/empty output yields unavailable without fake reply or notification',async()=>{
  mock.generate.mockResolvedValueOnce({text:'  '});
  const response=await POST(req());expect(response.status).toBe(503);expect(mock.insert).not.toHaveBeenCalled();
  mock.generate.mockRejectedValueOnce(Error('synthetic secret provider error'));
  const next=await POST(req());expect(next.status).toBe(503);expect(JSON.stringify(await next.json())).not.toContain('secret');
  expect(mock.insert).not.toHaveBeenCalled();
 });
 test('private/locked scope changes before provider prevent external call and bot mutation',async()=>{
  final.topic=result({...topic,is_locked:true});
  await denied();
 });
 test('changed resource after external author-consented call prevents persisted service reply',async()=>{
  mock.generate.mockImplementationOnce(async()=>{final.topic=result({...topic,is_locked:true});return {text:'Synthetic answer'};});
  const response=await POST(req());expect(response.status).toBe(404);expect(mock.generate).toHaveBeenCalledTimes(1);expect(mock.insert).not.toHaveBeenCalled();
 });
 test('ambiguous failed insert cannot claim fabricated comment or count/notification',async()=>{
  tables.inserted=result(null);
  const response=await POST(req());expect(response.status).toBe(503);
  expect(mock.insert.mock.calls.filter(c=>c[1]==='comments')).toHaveLength(1);
  expect(mock.update).not.toHaveBeenCalled();expect(mock.insert.mock.calls.some(c=>c[1]==='notifications')).toBe(false);
 });
 test('recipient opt-out suppresses bot notification but keeps verified persisted reply',async()=>{
  tables.recipient=result({id:topic.author_id,notification_prefs:{types:{comment:false}}});
  const response=await POST(req());expect(response.status).toBe(200);
  expect(mock.insert.mock.calls.some(c=>c[1]==='notifications')).toBe(false);
 });
 test('rate refusal occurs before service bot/model access',async()=>{
  mock.rate.mockReturnValueOnce({allowed:false,retryAfterSeconds:30});
  const response=await POST(req());expect(response.status).toBe(429);expect(response.headers.get('retry-after')).toBe('30');
  expect(mock.service).not.toHaveBeenCalled();expect(mock.generate).not.toHaveBeenCalled();expect(mock.insert).not.toHaveBeenCalled();
 });

 test('actual existing per-user rate limiter permits three authorized requests then refuses fourth',async()=>{
  const rate=await vi.importActual<typeof import('@/lib/rate-limit')>('@/lib/rate-limit');
  mock.rate.mockImplementation(rate.checkLimits);
  for(let i=0;i<3;i++){
   const response=await POST(req());expect(response.status).toBe(200);
  }
  const deniedResponse=await POST(req());expect(deniedResponse.status).toBe(429);
  expect(mock.generate).toHaveBeenCalledTimes(3);
 });
 test('actor change after provider prevents service persistence without assuming old session',async()=>{
  mock.generate.mockImplementationOnce(async()=>{mock.getUser.mockResolvedValue({data:{user:{id:uuid(99)}},error:null});return {text:'Synthetic answer'};});
  const response=await POST(req());expect(response.status).toBe(404);expect(mock.insert).not.toHaveBeenCalled();
 });
 test('profile/topic scope changes after persisted reply do not expose bot props or optional side effects',async()=>{
  mock.insert.mockImplementation((source,table)=>{if(source==='service'&&table==='comments')final.topic=result({...topic,is_locked:true});});
  const response=await POST(req());expect(response.status).toBe(404);
  expect(mock.insert.mock.calls.filter(c=>c[1]==='comments')).toHaveLength(1);
  expect(mock.update).not.toHaveBeenCalled();expect(mock.insert.mock.calls.some(c=>c[1]==='notifications')).toBe(false);
 });
 test('ambiguous insert can recover exact prior committed reply without duplicate side effects',async()=>{
  const {v5}=await import('uuid');
  const id=v5(JSON.stringify(['engelsizforum-ai-mention',event.id]),v5.URL);
  tables.inserted={data:null,error:{message:'synthetic timeout'}};
  final.existing=result({id,topic_id:topic.id,author_id:bot.id,parent_comment_id:event.id,content:'Synthetic answer',visibility:'public',is_solution:false,created_at:'2027-01-01T00:00:00Z'});
  const response=await POST(req());expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({success:true,created:false,comment:{id}});
  expect(mock.update).not.toHaveBeenCalled();expect(mock.insert.mock.calls.some(c=>c[1]==='notifications')).toBe(false);
 });
 test('preview/default config is not activated by legacy arbitrary prompt or topic title',async()=>{
  vi.stubEnv('VERCEL_ENV','preview');await denied({userPrompt:'CLIENT_PROMPT',topicTitle:'CLIENT_TITLE'});
 });
});
