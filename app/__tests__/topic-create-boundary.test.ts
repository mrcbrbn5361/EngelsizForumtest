import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const actor='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',category='00000000-0000-4000-8000-000000000003',parent='00000000-0000-4000-8000-000000000004',community='00000000-0000-4000-8000-000000000005';
const f=vi.hoisted(()=>({user:null as string|null,profile:null as Record<string,unknown>|null,categories:[] as Record<string,unknown>[],group:null as Record<string,unknown>|null,member:null as Record<string,unknown>|null,mutations:[] as {table:string;patch:Record<string,unknown>}[],insertErrors:[] as {code:string;message:string;details?:string}[],emptyResult:false,wrongResult:false,errorTable:'',serviceReads:[] as string[],serviceMutations:0,overrideResult:null as Record<string,unknown>|null}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
function client(service=false){return {auth:{getUser:async()=>({data:{user:f.user?{id:f.user}:null},error:null})},from:(table:string)=>{
 let op='read',fields='',filters:Record<string,unknown>={},patch:Record<string,unknown>={};
 const exec=()=>{
  const ok=(data:unknown)=>({data,error:null});
  if(op==='read'){
   if(service)f.serviceReads.push(table);
   if(f.errorTable===table)return {data:null,error:{code:'XX000'}};
   if(table==='profiles')return ok(f.profile);
   if(table==='categories')return ok(fields==='id'?f.categories[0]||null:f.categories);
   if(table==='communities')return ok(f.group);
   if(table==='community_members')return ok(f.member);
  }
  if(op==='insert'){
   if(service)f.serviceMutations++;
   f.mutations.push({table,patch:{...patch}});
   if(table==='topics'&&f.insertErrors.length)return {data:null,error:f.insertErrors.shift()};
   if(f.emptyResult)return ok(null);
   return ok(f.wrongResult?{...patch,author_id:other}:{...patch,...f.overrideResult});
  }
  throw Error('Unexpected synthetic query '+table);
 };
 const q:any={select:(v:string)=>{fields=v;return q;},eq:(k:string,v:unknown)=>{filters[k]=v;return q;},or:()=>q,insert:(v:Record<string,unknown>)=>{op='insert';patch=v;return q;},single:async()=>exec(),maybeSingle:async()=>exec(),then:(ok:any,bad:any)=>Promise.resolve().then(exec).then(ok,bad)};return q;
 }};}
vi.mock('@/lib/supabase-server',()=>({supabaseServer:client(true),getSupabaseServer:()=>client(true)}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>client(false)}));
const {createTopicAction}=await import('@/app/actions');
const publish=createTopicAction as unknown as (input:Record<string,unknown>)=>Promise<{success:boolean;topicId?:string;slug?:string}>;
const request=()=>({title:'Synthetic topic',content:'Synthetic discussion content',categoryId:category,expectedUserId:actor});
describe('topic publication verified account, category, community and result',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.user=actor;f.profile={id:actor,role:'user',account_status:'active'};f.categories=[{id:category,parent_id:null,is_private:false}];f.group={id:community,category_id:category,is_private:false};f.member={id:parent,community_id:community,user_id:actor};f.mutations=[];f.insertErrors=[];f.emptyResult=false;f.wrongResult=false;f.errorTable='';f.serviceReads=[];f.serviceMutations=0;f.overrideResult=null;});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale actor before writing topic',async()=>{expect((await publish({...request(),expectedUserId:other})).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects inactive ordinary account before writing',async()=>{f.profile!.account_status='suspended';expect((await publish(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects public child under private ancestor',async()=>{f.categories[0].parent_id=parent;f.categories.push({id:parent,parent_id:null,is_private:true});expect((await publish(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('does not fall back to threads on canonical authorization denial',async()=>{f.insertErrors=[{code:'42501',message:'Synthetic access denial'}];expect((await publish(request())).success).toBe(false);expect(f.mutations.map(m=>m.table)).toEqual(['topics']);});
 it('rejects empty result without error',async()=>{f.emptyResult=true;expect((await publish(request())).success).toBe(false);});
 it('rejects returned mismatched author',async()=>{f.wrongResult=true;expect((await publish(request())).success).toBe(false);});
 it('publishes exact normalized canonical topic and returns persisted id/slug',async()=>{const result=await publish({...request(),title:' Synthetic topic ',content:' Synthetic discussion content '});expect(result.success).toBe(true);expect(f.mutations).toEqual([{table:'topics',patch:expect.objectContaining({id:result.topicId,slug:result.slug,title:'Synthetic topic',content:'Synthetic discussion content',category_id:category,community_id:null,author_id:actor,is_pinned:false,is_locked:false,is_solved:false})}]);expect(f.serviceReads).toEqual([]);expect(f.serviceMutations).toBe(0);});
 it('preserves ordinary and active moderator intent without allowing ordinary pin/lock',async()=>{expect((await publish({...request(),isPinned:true})).success).toBe(false);f.profile!.role='moderator';expect((await publish({...request(),isPinned:true,isLocked:true})).success).toBe(true);expect(f.mutations[0].patch).toMatchObject({is_pinned:true,is_locked:true});});
 it('preserves verified public community/category/member binding without privileged writes',async()=>{expect((await publish({...request(),communityId:community})).success).toBe(true);expect(f.mutations[0].patch.community_id).toBe(community);expect(f.serviceReads).toEqual(['communities','community_members']);expect(f.serviceMutations).toBe(0);});
 it('rejects private, mismatched or missing community before writing',async()=>{f.group!.is_private=true;expect((await publish({...request(),communityId:community})).success).toBe(false);f.group!.is_private=false;f.group!.category_id=other;expect((await publish({...request(),communityId:community})).success).toBe(false);f.group!.category_id=category;f.group!.id=other;expect((await publish({...request(),communityId:community})).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects wrong member identity or group, and membership lookup failure',async()=>{f.member!.user_id=other;expect((await publish({...request(),communityId:community})).success).toBe(false);f.member!.user_id=actor;f.member!.community_id=parent;expect((await publish({...request(),communityId:community})).success).toBe(false);f.member!.community_id=community;f.errorTable='community_members';expect((await publish({...request(),communityId:community})).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('permits existing explicit legacy NULL profile/category/community privacy',async()=>{f.profile!.account_status=null;f.categories[0].is_private=null;f.group!.is_private=null;expect((await publish({...request(),communityId:community})).success).toBe(true);});
 it('retries only a confirmed slug collision, with same id and new slug',async()=>{f.insertErrors=[{code:'23505',message:'duplicate key violates unique constraint "topics_slug_key"'}];expect((await publish(request())).success).toBe(true);expect(f.mutations).toHaveLength(2);expect(f.mutations[0].patch.id).toBe(f.mutations[1].patch.id);expect(f.mutations[0].patch.slug).not.toBe(f.mutations[1].patch.slug);});
 it('does not retry unknown duplicate constraint or ambiguous canonical result',async()=>{f.insertErrors=[{code:'23505',message:'duplicate key violates unique constraint "topics_pkey"'}];expect((await publish(request())).success).toBe(false);expect(f.mutations).toHaveLength(1);f.overrideResult={slug:'wrong'};expect((await publish(request())).success).toBe(false);expect(f.mutations).toHaveLength(2);});
 it('rejects malformed state, absent parent and invalid privacy without writing',async()=>{expect((await publish({...request(),isLocked:'true'})).success).toBe(false);expect((await publish({...request(),communityId:'invalid'})).success).toBe(false);f.categories[0].parent_id=parent;expect((await publish(request())).success).toBe(false);f.categories.push({id:parent,parent_id:null});expect((await publish(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it.each(['profiles','categories','communities','community_members'])('fails closed on %s lookup error',async(table)=>{f.errorTable=table;expect((await publish({...request(),communityId:community})).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('blocks guest, audio, invalid payload and Preview before topic mutation',async()=>{f.user=null;expect((await publish(request())).success).toBe(false);f.user=actor;expect((await publish({...request(),title:'x'})).success).toBe(false);expect((await publish({...request(),content:'[AUDIO]data:audio/webm;base64,test[/AUDIO]'})).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await publish(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
});
