import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const actor='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',topic='00000000-0000-4000-8000-000000000003',category='00000000-0000-4000-8000-000000000004',parent='00000000-0000-4000-8000-000000000005';
const f=vi.hoisted(()=>({user:null as string|null,authError:false,profile:null as Record<string,unknown>|null,topic:null as Record<string,unknown>|null,categories:[] as Record<string,unknown>[],community:null as Record<string,unknown>|null,parent:null as Record<string,unknown>|null,mutations:[] as {table:string;patch:Record<string,unknown>}[],insertError:false,wrongResult:false,errorTable:''}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{throw Error('Unexpected privileged read')}}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:async()=>({data:{user:f.user?{id:f.user}:null},error:f.authError?{message:'Synthetic auth failure'}:null})},from:(table:string)=>{
 let fields='',op='read',patch:Record<string,unknown>={};
 const exec=()=>{
  const ok=(data:unknown)=>({data,error:null});
  if(table===f.errorTable)return {data:null,error:{code:'XX000'}};
  if(op==='insert'){f.mutations.push({table,patch});if(f.insertError&&table==='comments')return {data:null,error:{code:'42501',message:'Synthetic access denial'}};return ok(f.wrongResult?null:{...patch,visibility:null,author:{id:actor,username:'Synthetic author'}});}
  if(table==='profiles')return ok(f.profile);
  if(table==='topics')return ok(f.topic);
  if(table==='categories')return ok(f.categories);
  if(table==='communities')return ok(f.community);
  if(table==='comments')return ok(f.parent);
  throw Error('Unexpected synthetic table '+table);
 };
 const q:any={select:(v:string)=>{fields=v;return q;},eq:()=>q,insert:(v:Record<string,unknown>)=>{op='insert';patch=v;return q;},maybeSingle:async()=>exec(),then:(ok:any,bad:any)=>Promise.resolve().then(exec).then(ok,bad)};return q;
}})}));
const {createCommentAction}=await import('@/app/actions');
const reply=createCommentAction as unknown as (input:Record<string,unknown>)=>Promise<{success:boolean;comment?:unknown}>;
const request=()=>({topicId:topic,content:'Synthetic public reply',expectedUserId:actor});
describe('forum reply expected account and verified resource',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.user=actor;f.authError=false;f.profile={id:actor,role:'user',account_status:'active'};f.topic={id:topic,category_id:category,community_id:null,is_locked:false};f.categories=[{id:category,parent_id:null,is_private:false}];f.community=null;f.parent={id:parent,topic_id:topic,visibility:'public'};f.mutations=[];f.insertError=false;f.wrongResult=false;f.errorTable='';});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale account before commenting',async()=>{expect((await reply({...request(),expectedUserId:other})).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects current locked topic for ordinary member',async()=>{f.topic!.is_locked=true;expect((await reply(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects private category even if RLS returned topic',async()=>{f.categories[0].is_private=true;expect((await reply(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('does not bypass canonical comment insert denial through legacy posts',async()=>{f.insertError=true;expect((await reply(request())).success).toBe(false);expect(f.mutations.map(m=>m.table)).toEqual(['comments']);});
 it('does not claim successful reply on zero returned row',async()=>{f.wrongResult=true;expect((await reply(request())).success).toBe(false);});
 it('writes one verified canonical public reply for active member using normalized text',async()=>{const result=await reply({...request(),content:'  Synthetic reply  '});expect(result.success).toBe(true);expect(result.comment).toMatchObject({topic_id:topic,author_id:actor,content:'Synthetic reply',is_solution:false,parent_comment_id:null});expect(f.mutations).toEqual([{table:'comments',patch:expect.objectContaining({topic_id:topic,author_id:actor,content:'Synthetic reply',is_solution:false,parent_comment_id:null})}]);});
 it('allows the existing active staff locked-topic exception but not suspended staff',async()=>{f.topic!.is_locked=true;f.profile!.role='moderator';expect((await reply(request())).success).toBe(true);f.profile!.account_status='suspended';expect((await reply(request())).success).toBe(false);expect(f.mutations).toHaveLength(1);});
 it('rejects unknown current lock state and missing account state',async()=>{f.topic!.is_locked=undefined;expect((await reply(request())).success).toBe(false);f.topic!.is_locked=false;delete f.profile!.account_status;expect((await reply(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects mismatched parent reply and private parent before mutation',async()=>{f.parent!.topic_id=other;expect((await reply({...request(),parentCommentId:parent})).success).toBe(false);f.parent!.topic_id=topic;f.parent!.visibility='private';expect((await reply({...request(),parentCommentId:parent})).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('permits verified same-topic public parent and explicit legacy NULL ancestry',async()=>{f.categories[0].is_private=null;f.profile!.account_status=null;f.parent!.visibility=null;expect((await reply({...request(),parentCommentId:parent})).success).toBe(true);expect(f.mutations[0].patch.parent_comment_id).toBe(parent);});
 it('rejects missing/private ancestry and private community',async()=>{f.categories[0].parent_id=other;expect((await reply(request())).success).toBe(false);f.categories.push({id:other,parent_id:null,is_private:true});expect((await reply(request())).success).toBe(false);f.categories[1].is_private=false;f.topic!.community_id=other;f.community={id:other,is_private:true};expect((await reply(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('permits visible public community resource',async()=>{f.topic!.community_id=other;f.community={id:other,is_private:false};expect((await reply(request())).success).toBe(true);});
 it.each(['profiles','topics','categories','comments'])('fails closed for %s read or write error',async(table)=>{f.errorTable=table;expect((await reply({...request(),parentCommentId:parent})).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects guests, malformed input, recorded audio and read-only preview',async()=>{f.user=null;expect((await reply(request())).success).toBe(false);f.user=actor;expect((await reply({...request(),content:' '})).success).toBe(false);expect((await reply({...request(),topicId:'invalid'})).success).toBe(false);expect((await reply({...request(),content:'[AUDIO]data:audio/webm;base64,test[/AUDIO]'})).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await reply(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
});
