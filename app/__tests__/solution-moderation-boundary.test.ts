import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
const mock=vi.hoisted(()=>({create:vi.fn(),getUser:vi.fn(),from:vi.fn(),rpc:vi.fn(),revalidate:vi.fn(),directMutation:vi.fn()}));
vi.mock('@/lib/supabase/server',()=>({createClient:mock.create}));
vi.mock('next/cache',()=>({revalidatePath:mock.revalidate}));
import {toggleTopicSolutionAction} from '@/app/discussions/solution-actions';
const owner='00000000-0000-4000-8000-000000000001';
const staff='00000000-0000-4000-8000-000000000002';
const commentAuthor='00000000-0000-4000-8000-000000000003';
const topicId='00000000-0000-4000-8000-000000000004';
const otherTopic='00000000-0000-4000-8000-000000000005';
const first='00000000-0000-4000-8000-000000000006';
const second='00000000-0000-4000-8000-000000000007';
const root='00000000-0000-4000-8000-000000000008';
const child='00000000-0000-4000-8000-000000000009';
const group='00000000-0000-4000-8000-000000000010';
const unknown='00000000-0000-4000-8000-000000000011';
let actor:string|null;
let profile:{role:string;account_status:string|null}|null;
let topic:any,comments:any[],categories:any[],community:any;
let errorTable:string|null;
let postReadError:boolean;
let rpcFailed:boolean;
let inconsistentAfter:boolean;
const request=(expectedUserId=owner,commentId=first,expectedSolutionId:string|null=null)=>({topicId,commentId,expectedUserId,expectedSolutionId});

beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('VERCEL_ENV','production');
 actor=owner;profile={role:'user',account_status:'active'};
 topic={id:topicId,author_id:owner,category_id:child,community_id:null,is_solved:false,solution_comment_id:null};
 comments=[{id:first,topic_id:topicId,author_id:commentAuthor,visibility:'public',is_solution:false},{id:second,topic_id:topicId,author_id:commentAuthor,visibility:null,is_solution:false}];
 categories=[{id:root,parent_id:null,is_private:false},{id:child,parent_id:root,is_private:false}];
 community={id:group,is_private:false};errorTable=null;postReadError=false;rpcFailed=false;inconsistentAfter=false;
 mock.getUser.mockImplementation(async()=>({data:{user:actor?{id:actor}:null},error:null}));
 mock.create.mockResolvedValue({auth:{getUser:mock.getUser},from:mock.from,rpc:mock.rpc});
 mock.from.mockImplementation((table:string)=>{
  const filters:Record<string,unknown>={};let fields='';
  const read=(single:boolean)=>{
   if(errorTable===table||(postReadError&&table==='topics'&&fields==='id,is_solved,solution_comment_id'))return {data:null,error:{message:'synthetic read failure'}};
   let rows:any[]=[];
   if(table==='profiles')rows=profile?[{id:actor,...profile}]:[];
   if(table==='topics')rows=topic?[topic]:[];
   if(table==='comments')rows=comments;
   if(table==='categories')rows=categories;
   if(table==='communities')rows=community?[community]:[];
   const matched=rows.filter(r=>Object.entries(filters).every(([k,v])=>r[k]===v));
   return {data:single?matched[0]?{...matched[0]}:null:matched.map(r=>({...r})),error:null};
  };
  const q:any={select(v:string){fields=v;return q},eq(k:string,v:unknown){filters[k]=v;return q},maybeSingle:async()=>read(true),then:(resolve:any)=>Promise.resolve(read(false)).then(resolve),update:mock.directMutation,delete:mock.directMutation,insert:mock.directMutation};
  return q;
 });
 mock.rpc.mockImplementation(async(name:string,input:any)=>{
  if(rpcFailed)return {error:{message:'synthetic RPC failure'}};
  if(name!=='toggle_topic_solution'||input.p_topic_id!==topicId)throw Error('Unexpected RPC');
  // Verified live metadata contract: selected comment toggles, replacement clears the other comments atomically.
  const old=topic.is_solved===true?topic.solution_comment_id:null;
  const selected=old===input.p_comment_id?null:input.p_comment_id;
  topic={...topic,is_solved:selected!==null,solution_comment_id:selected};
  comments=comments.map(c=>({...c,is_solution:inconsistentAfter?true:c.id===selected}));
  return {data:null,error:null};
 });
});
afterEach(()=>{expect(mock.directMutation).not.toHaveBeenCalled();vi.unstubAllEnvs()});

describe('app solution authorization, actual server action with synthetic caller/RPC',()=>{
 test('topic author can select another author’s comment, replace it, and unmark it using existing single-solution RPC',async()=>{
  expect(await toggleTopicSolutionAction(request())).toEqual({success:true,isSolved:true,solutionCommentId:first});
  expect(mock.rpc).toHaveBeenCalledExactlyOnceWith('toggle_topic_solution',{p_topic_id:topicId,p_comment_id:first});
  expect(await toggleTopicSolutionAction(request(owner,second,first))).toEqual({success:true,isSolved:true,solutionCommentId:second});
  expect(comments.map(c=>c.is_solution)).toEqual([false,true]);
  expect(await toggleTopicSolutionAction(request(owner,second,second))).toEqual({success:true,isSolved:false,solutionCommentId:null});
  expect(comments.map(c=>c.is_solution)).toEqual([false,false]);
 });
 test.each(['admin','moderator'])('active %s can select solution on another author’s public topic',async(role)=>{
  actor=staff;profile={role,account_status:'active'};
  expect(await toggleTopicSolutionAction(request(staff))).toMatchObject({success:true,solutionCommentId:first});
 });
 test('legacy null active status and web-public null category/community flags remain compatible',async()=>{
  actor=staff;profile={role:'moderator',account_status:null};
  categories[0].is_private=null;topic.community_id=group;community.is_private=null;
  expect(await toggleTopicSolutionAction(request(staff))).toMatchObject({success:true,solutionCommentId:first});
 });
 test.each(['suspended','banned','disabled','unknown',''])('explicit nonactive staff %s cannot invoke RPC',async(status)=>{
  actor=staff;profile={role:'admin',account_status:status};
  expect(await toggleTopicSolutionAction(request(staff))).toEqual({success:false,error:'FORBIDDEN'});expect(mock.rpc).not.toHaveBeenCalled();
 });
 test('ordinary comment author is not topic owner or staff',async()=>{
  actor=commentAuthor;expect(await toggleTopicSolutionAction(request(commentAuthor))).toEqual({success:false,error:'FORBIDDEN'});expect(mock.rpc).not.toHaveBeenCalled();
 });
 test('suspended topic owner may not change moderation state',async()=>{
  profile={role:'user',account_status:'suspended'};expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'FORBIDDEN'});expect(mock.rpc).not.toHaveBeenCalled();
 });
 test('anonymous, stale session and malformed actor/IDs do not invoke RPC',async()=>{
  actor=null;expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'FORBIDDEN'});
  actor=staff;expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'SESSION_CHANGED'});
  expect(await toggleTopicSolutionAction({...request(),topicId:[topicId] as unknown as string})).toEqual({success:false,error:'INVALID_REQUEST'});
  expect(mock.rpc).not.toHaveBeenCalled();
 });
 test('preview denies before even constructing user client',async()=>{
  vi.stubEnv('VERCEL_ENV','preview');expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'PREVIEW_READ_ONLY'});expect(mock.create).not.toHaveBeenCalled();
 });
 test.each(['private ancestor','missing ancestor','cycle'])('hidden category case %s denied',async(kind)=>{
  if(kind==='private ancestor')categories[0].is_private=true;
  if(kind==='missing ancestor')categories[1].parent_id=unknown;
  if(kind==='cycle')categories[0].parent_id=child;
  expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'NOT_FOUND'});expect(mock.rpc).not.toHaveBeenCalled();
 });
 test('private or absent community denied even for authorized actor',async()=>{
  topic.community_id=group;community.is_private=true;
  expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'NOT_FOUND'});
  community=null;expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'NOT_FOUND'});expect(mock.rpc).not.toHaveBeenCalled();
 });
 test('exact comment/topic relation and explicit public visibility required',async()=>{
  comments[0].topic_id=otherTopic;expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'NOT_FOUND'});
  comments[0].topic_id=topicId;comments[0].visibility='private';expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'NOT_FOUND'});expect(mock.rpc).not.toHaveBeenCalled();
 });
 test.each(['profiles','topics','categories','comments'])('metadata lookup failure %s denies before RPC',async(table)=>{
  errorTable=table;expect((await toggleTopicSolutionAction(request())).success).toBe(false);expect(mock.rpc).not.toHaveBeenCalled();
 });
 test('stale selection cannot accidentally toggle current canonical solution',async()=>{
  topic.is_solved=true;topic.solution_comment_id=second;
  expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'SOLUTION_CHANGED'});expect(mock.rpc).not.toHaveBeenCalled();
 });
 test('legacy solved flag without linked comment can be repaired via explicit selection',async()=>{
  topic.is_solved=true;comments[1].is_solution=true;
  expect(await toggleTopicSolutionAction(request())).toEqual({success:true,isSolved:true,solutionCommentId:first});
  expect(comments.map(c=>c.is_solution)).toEqual([true,false]);
 });
 test('RPC error fails without reporting success',async()=>{
  rpcFailed=true;expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'UPDATE_FAILED'});expect(mock.revalidate).not.toHaveBeenCalled();
 });
 test('unverified post-RPC lookup or inconsistent marked rows fails without claiming success',async()=>{
  postReadError=true;expect(await toggleTopicSolutionAction(request())).toEqual({success:false,error:'SOLUTION_UNVERIFIED'});
  postReadError=false;inconsistentAfter=true;
  expect(await toggleTopicSolutionAction(request(owner,second,first))).toEqual({success:false,error:'SOLUTION_UNVERIFIED'});
  expect(mock.revalidate).not.toHaveBeenCalled();
 });
});
