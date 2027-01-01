import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {createSyntheticDirectDb,SYN_ACTOR,SYN_TARGET,SYN_OTHER,SYN_EXISTING,SYN_MISSING} from '@/scripts/fixtures/direct-chat-db';
const f=vi.hoisted(()=>({db:null as any,state:null as any}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:async()=>({data:{user:f.state.actor?{id:f.state.actor}:null},error:null})}})}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>f.db}));
const {createOrGetConversationAction}=await import('@/app/actions');
const fixture=createSyntheticDirectDb();
const action=(target=SYN_TARGET,actor=SYN_ACTOR)=>createOrGetConversationAction(target,actor);
describe('direct chat exact target, pair and persisted receipts',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');fixture.reset();f.db=fixture.db;f.state=fixture.state;});
 afterEach(()=>vi.unstubAllEnvs());
 it.each(['wrong-target','target-error','unknown-status','inactive'] as const)('rejects target %s without writes or substituted identity',async mode=>{
  fixture.reset(mode);const result=await action();expect(result.success).toBe(false);expect(result).not.toHaveProperty('otherUser');expect(f.state.writes).toHaveLength(0);
 });
 it('never falls back a missing UUID to a same-looking username',async()=>{
  fixture.reset('uuid-fallback');const result=await action(SYN_MISSING);
  expect(result.success).toBe(false);expect(f.state.writes).toHaveLength(0);expect(f.state.queries.filter((q:any)=>q.table==='profiles')).toHaveLength(1);
 });
 it.each(['own-error','incomplete-own','wrong-own','wrong-common','missing-conversation','wrong-pair','pair-error','partial-pair'] as const)('does not reuse or create when existing membership is unverified: %s',async mode=>{
  fixture.reset(mode);const result=await action();expect(result.success).toBe(false);expect(result).not.toHaveProperty('conversationId');expect(f.state.writes).toHaveLength(0);
 });
 it('reuses an exact direct pair with no mutation',async()=>{
  fixture.reset('existing');expect(await action()).toMatchObject({success:true,conversationId:SYN_EXISTING,otherUser:{id:SYN_TARGET},isNew:false});
  expect(f.state.writes).toHaveLength(0);expect(f.state.queries.some((q:any)=>q.table==='conversations')).toBe(true);
 });
 it('does not repurpose an existing group as a direct chat',async()=>{
  fixture.reset('group');const result=await action();expect(result).toMatchObject({success:true,otherUser:{id:SYN_TARGET},isNew:true});expect(result.conversationId).not.toBe(SYN_EXISTING);
  expect(f.state.members.filter((r:any)=>r.conversation_id===result.conversationId).map((r:any)=>r.user_id).sort()).toEqual([SYN_ACTOR,SYN_TARGET].sort());
 });
 it.each(['zero-conversation','wrong-conversation-receipt','zero-members','wrong-member-receipt','member-insert-error','final-pair-missing'] as const)('never claims an unverified new conversation or blindly deletes: %s',async mode=>{
  fixture.reset(mode);const result=await action();expect(result.success).toBe(false);expect(result).not.toHaveProperty('conversationId');expect(f.state.writes.some((r:any)=>r.op==='delete')).toBe(false);
  if(mode==='zero-conversation'||mode==='wrong-conversation-receipt')expect(f.state.writes).toHaveLength(1);
 });
 it.each(['id','username','legacy-null'] as const)('creates and verifies exact new pair for supported %s and reuses it',async mode=>{
  fixture.reset(mode==='legacy-null'?'legacy-null':'normal');const target=mode==='username'?'synthetic_target':SYN_TARGET;
  const result=await action(target);expect(result).toMatchObject({success:true,otherUser:{id:SYN_TARGET},isNew:true});
  expect(f.state.writes.map((r:any)=>[r.table,r.rows.length])).toEqual([['conversations',1],['conversation_members',2]]);
  expect(f.state.members.filter((r:any)=>r.conversation_id===result.conversationId).map((r:any)=>r.user_id).sort()).toEqual([SYN_ACTOR,SYN_TARGET].sort());
  expect(await action(target)).toMatchObject({success:true,conversationId:result.conversationId,isNew:false});expect(f.state.writes).toHaveLength(2);
 });
 it('rejects stale actor, missing auth, self, malformed UUID-shaped input and Preview',async()=>{
  expect(await action(SYN_TARGET,SYN_OTHER)).toEqual({success:false,error:'SESSION_CHANGED'});expect(f.state.writes).toHaveLength(0);
  f.state.actor=null;expect((await action()).success).toBe(false);f.state.actor=SYN_ACTOR;
  expect((await action(SYN_ACTOR)).success).toBe(false);expect((await action('zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz')).success).toBe(false);
  vi.stubEnv('VERCEL_ENV','preview');expect((await action()).success).toBe(false);expect(f.state.writes).toHaveLength(0);
 });
});
