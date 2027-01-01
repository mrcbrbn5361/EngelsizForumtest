import { afterEach,beforeEach,describe,expect,test,vi } from 'vitest';
import {NextRequest} from 'next/server';
const mock=vi.hoisted(()=>({verify:vi.fn(),from:vi.fn(),rpc:vi.fn(),insert:vi.fn()}));
vi.mock('@/lib/mastodon-auth',()=>({verifyMastodonRequest:mock.verify}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:mock.from,rpc:mock.rpc}}));
import {POST} from '../api/v1/statuses/route';

const actor='00000000-0000-4000-8000-000000000001';
const owner='00000000-0000-4000-8000-000000000002';
const topicId='00000000-0000-4000-8000-000000000003';
const parentId='00000000-0000-4000-8000-000000000004';
const root='00000000-0000-4000-8000-000000000005';
const child='00000000-0000-4000-8000-000000000006';
const secret='00000000-0000-4000-8000-000000000007';
const unsafeChild='00000000-0000-4000-8000-000000000008';
const orphan='00000000-0000-4000-8000-000000000009';
const legacy='00000000-0000-4000-8000-000000000010';
const cycle='00000000-0000-4000-8000-000000000011';
const generated='00000000-0000-4000-8000-000000000012';
const group='00000000-0000-4000-8000-000000000013';
const categories=[
 {id:secret,parent_id:null,is_private:true,sort_order:0},
 {id:unsafeChild,parent_id:secret,is_private:false,sort_order:1},
 {id:orphan,parent_id:'missing',is_private:false,sort_order:2},
 {id:legacy,parent_id:null,is_private:null,sort_order:3},
 {id:cycle,parent_id:cycle,is_private:false,sort_order:4},
 {id:root,parent_id:null,is_private:false,sort_order:5},
 {id:child,parent_id:root,is_private:false,sort_order:6},
];
const baseTopic={id:topicId,author_id:owner,category_id:child,community_id:null,is_locked:false};
const baseParent={id:parentId,topic_id:topicId,visibility:'public'};
type Result={data:any,error:any};
let topic:Result,parent:Result,categoryResult:Result;
const result=(data:unknown):Result=>({data,error:null}),failure=():Result=>({data:null,error:{message:'synthetic service error'}});
const post=(body:object={status:'Synthetic text'})=>POST(new NextRequest('https://example.invalid/api/v1/statuses',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));
const profile=(role='user',account_status:string|null='active')=>({id:actor,username:'synthetic',role,account_status});
const assertNoMutation=()=>{expect(mock.insert).not.toHaveBeenCalled();expect(mock.rpc).not.toHaveBeenCalled();};

beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('VERCEL_ENV','production');
 mock.verify.mockResolvedValue(profile());
 topic=result(baseTopic);parent=result(baseParent);categoryResult=result(categories);
 mock.rpc.mockResolvedValue({data:null,error:null});
 mock.from.mockImplementation((table:string)=>{
  const q:any={select:vi.fn().mockReturnThis(),order:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis()};
  let id:unknown=null;
  q.eq.mockImplementation((key:string,value:unknown)=>{if(key==='id')id=value;return q;});
  q.maybeSingle=async()=>{
    if(table==='topics')return id===topicId?topic:result(null);
    if(table==='comments')return id===parentId?parent:result(null);
    throw Error('Unexpected query');
  };
  q.then=(resolve:(x:Result)=>unknown)=>{if(table!=='categories')throw Error('Unexpected result');return Promise.resolve(categoryResult).then(resolve);};
  q.insert=(payload:Record<string,unknown>)=>{
    if(!['topics','comments'].includes(table))throw Error('Forbidden fixture mutation table');
    mock.insert(table,payload);
    return {select:()=>({single:async()=>result({id:generated,created_at:'2027-01-01T00:00:00Z',...payload})})};
  };
  return q;
 });
});
afterEach(()=>vi.unstubAllEnvs());

describe('actual public status resource authorization',()=>{
 test('preview rejects a legacy write before auth or database',async()=>{
  vi.stubEnv('VERCEL_ENV','preview');expect((await post()).status).toBe(403);
  expect(mock.verify).not.toHaveBeenCalled();expect(mock.from).not.toHaveBeenCalled();assertNoMutation();
 });
 test.each([['anonymous',null],['suspended',profile('moderator','suspended')],['empty status',profile('admin','')]])('denies %s actor before resource lookup',async(_,who)=>{
  mock.verify.mockResolvedValue(who);expect((await post()).status).toBe(401);expect(mock.from).not.toHaveBeenCalled();assertNoMutation();
 });
 test('ordinary member creates a topic only in an existing eligible public category',async()=>{
  const response=await post();expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({id:generated,visibility:'public',account:{id:actor}});
  expect(mock.verify).toHaveBeenCalledWith(expect.anything(),'write');
  expect(mock.insert).toHaveBeenCalledExactlyOnceWith('topics',expect.objectContaining({author_id:actor,category_id:root,community_id:null,content:'Synthetic text'}));
 });
 test('no eligible public category refuses ordinary writer instead of creating category',async()=>{
  categoryResult=result(categories.filter(c=>c.id!==root&&c.id!==child));
  expect((await post()).status).toBe(409);assertNoMutation();
 });
 test('category lookup error fails closed, no default category creation',async()=>{
  categoryResult=failure();expect((await post()).status).toBe(503);assertNoMutation();
 });
 test('ordinary member posts to verified open public topic',async()=>{
  const response=await post({status:'Synthetic reply',in_reply_to_id:topicId});expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({id:generated,in_reply_to_id:topicId,visibility:'public',account:{id:actor}});
  expect(mock.insert).toHaveBeenCalledExactlyOnceWith('comments',{topic_id:topicId,author_id:actor,content:'Synthetic reply'});
  expect(mock.rpc).toHaveBeenCalledExactlyOnceWith('increment_comments_count',{topic_id:topicId});
 });
 test.each([secret,unsafeChild,orphan,legacy,cycle])('hidden, missing, null or cyclic category is not a reply target',async(category_id)=>{
  topic=result({...baseTopic,category_id});
  expect((await post({status:'Synthetic reply',in_reply_to_id:topicId})).status).toBe(404);assertNoMutation();
 });
 test('community topic never receives public integration reply',async()=>{
  topic=result({...baseTopic,community_id:group});
  expect((await post({status:'Synthetic reply',in_reply_to_id:topicId})).status).toBe(404);assertNoMutation();
 });
 test('ordinary member cannot reply to locked topic even if they authored it',async()=>{
  topic=result({...baseTopic,author_id:actor,is_locked:true});
  expect((await post({status:'Synthetic reply',in_reply_to_id:topicId})).status).toBe(403);assertNoMutation();
 });
 test.each(['admin','moderator'])('active %s retains lock override for public topics only',async(role)=>{
  mock.verify.mockResolvedValue(profile(role));topic=result({...baseTopic,is_locked:true});
  expect((await post({status:'Synthetic staff reply',in_reply_to_id:topicId})).status).toBe(200);
  expect(mock.insert).toHaveBeenCalledExactlyOnceWith('comments',expect.objectContaining({topic_id:topicId,author_id:actor}));
  mock.insert.mockClear();mock.rpc.mockClear();topic=result({...baseTopic,is_locked:true,category_id:secret});
  expect((await post({status:'No hidden reply',in_reply_to_id:topicId})).status).toBe(404);assertNoMutation();
 });
 test('ordinary reply accepts nullable legacy unlocked state',async()=>{
  topic=result({...baseTopic,is_locked:null});expect((await post({status:'Synthetic reply',in_reply_to_id:topicId})).status).toBe(200);
 });
 test.each([null,'public'])('subcomment resolves and verifies parent topic, legacy visibility %s',async(visibility)=>{
  parent=result({...baseParent,visibility});
  expect((await post({status:'Synthetic nested reply',in_reply_to_id:parentId})).status).toBe(200);
  expect(mock.insert).toHaveBeenCalledExactlyOnceWith('comments',{topic_id:topicId,author_id:actor,content:'Synthetic nested reply',parent_id:parentId});
 });
 test.each(['private','direct','unlisted','unknown'])('parent visibility %s not public',async(visibility)=>{
  parent=result({...baseParent,visibility});
  expect((await post({status:'Synthetic nested reply',in_reply_to_id:parentId})).status).toBe(404);assertNoMutation();
 });
 test('subcomment does not bypass locked topic',async()=>{
  topic=result({...baseTopic,is_locked:true});
  expect((await post({status:'Synthetic nested reply',in_reply_to_id:parentId})).status).toBe(403);assertNoMutation();
 });
 test('subcomment does not bypass hidden ancestry',async()=>{
  topic=result({...baseTopic,category_id:unsafeChild});
  expect((await post({status:'Synthetic nested reply',in_reply_to_id:parentId})).status).toBe(404);assertNoMutation();
 });
 test('topic, parent and category read errors fail closed before mutations',async()=>{
  topic=failure();expect((await post({status:'Synthetic reply',in_reply_to_id:topicId})).status).toBe(503);
  topic=result(baseTopic);parent=failure();expect((await post({status:'Synthetic nested reply',in_reply_to_id:parentId})).status).toBe(503);
  parent=result(baseParent);categoryResult=failure();expect((await post({status:'Synthetic reply',in_reply_to_id:topicId})).status).toBe(503);
  assertNoMutation();
 });
 test('missing parent/topic and mismatched returned identity do not create comments',async()=>{
  parent=result(null);expect((await post({status:'Synthetic nested reply',in_reply_to_id:parentId})).status).toBe(404);
  topic=result({...baseTopic,id:parentId});expect((await post({status:'Synthetic reply',in_reply_to_id:topicId})).status).toBe(404);
  assertNoMutation();
 });
 test.each(['private','direct','unlisted','unknown'])('explicit non-public publication intent %s is rejected instead of made public',async(visibility)=>{
  for(const body of [{status:'Synthetic text',visibility},{status:'Synthetic reply',visibility,in_reply_to_id:topicId}]){
    expect((await post(body)).status).toBe(422);
  }
  expect(mock.from).not.toHaveBeenCalled();assertNoMutation();
 });
 test('explicit public visibility preserves ordinary public status creation',async()=>{
  expect((await post({status:'Synthetic text',visibility:'public'})).status).toBe(200);
  expect(mock.insert).toHaveBeenCalledExactlyOnceWith('topics',expect.objectContaining({category_id:root,community_id:null}));
 });
 test('invalid reply id, non-text status or recorded attachment cannot trigger mutation',async()=>{
  expect((await post({status:'Synthetic reply',in_reply_to_id:'not-a-uuid'})).status).toBe(422);
  expect((await post({status:{not:'text'}})).status).toBe(422);
  expect((await post({status:'[AUDIO]data:audio/webm;base64,YQ==[/AUDIO]'})).status).toBe(422);
  expect(mock.from).not.toHaveBeenCalled();assertNoMutation();
 });
});
