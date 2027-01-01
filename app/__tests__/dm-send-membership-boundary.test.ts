import {beforeEach,afterEach,describe,expect,test,vi} from 'vitest';
import {createSyntheticDirectDb,SYN_ACTOR,SYN_OTHER,SYN_TARGET,SYN_EXISTING,SYN_MISSING} from '@/scripts/fixtures/direct-chat-db';
const mock=vi.hoisted(()=>({auth:vi.fn(),service:vi.fn()}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:mock.auth}})}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:mock.service}));
import {sendMessageAction} from '@/app/actions';
const messageId='00000000-0000-4000-8000-000000000025';
const req=()=>({expectedUserId:SYN_ACTOR,conversationId:SYN_EXISTING,content:'Synthetic unsent text',messageId});
let fx:ReturnType<typeof createSyntheticDirectDb>;
beforeEach(()=>{vi.resetAllMocks();fx=createSyntheticDirectDb();mock.auth.mockImplementation(async()=>({data:{user:fx.state.actor?{id:fx.state.actor}:null},error:null}));mock.service.mockReturnValue(fx.db);vi.stubEnv('VERCEL_ENV','production');});
afterEach(()=>vi.unstubAllEnvs());
const sends=()=>fx.state.writes.filter(w=>w.table==='messages');
const effects=()=>fx.state.writes.filter(w=>w.table!=='messages');
const send=async(params=req())=>{fx.state.sendCalls++;return sendMessageAction(params);};
describe('actual DM send authorization recheck',()=>{
 test('ordinary send and identical retry persist one event and one notification',async()=>{fx.reset('send-valid');expect((await send()).success).toBe(true);expect((await send()).success).toBe(true);expect(sends()).toHaveLength(1);expect(fx.state.messages).toHaveLength(1);expect(fx.state.notifications).toHaveLength(1);});
 test.each(['send-revoked-before','send-member-error-before','send-wrong-member-before'])('fails before mutation if membership changes during idempotency read: %s',async mode=>{
  fx.reset(mode);const result=await send();expect(result.success).toBe(false);expect(result).not.toHaveProperty('message');expect(fx.state.writes).toEqual([]);
 });
 test.each(['send-revoked-after','send-member-error-after','send-wrong-member-after','send-lost-revoked'])('withholds receipt and side effects when scope no longer verified after insert: %s',async mode=>{
  fx.reset(mode);const result=await send();expect(result.success).toBe(false);expect(result).not.toHaveProperty('message');expect(sends()).toHaveLength(1);expect(effects()).toEqual([]);expect(fx.state.messages).toHaveLength(1);
  // No destructive compensation; after membership is verified again same ID recovers the persisted message.
  fx.state.mode='send-valid';const retry=await send();expect(retry.success).toBe(true);expect(retry.message?.id).toBe(messageId);expect(sends()).toHaveLength(1);expect(effects()).toEqual([]);
 });
 test('existing receipt not returned when actor revoked during idempotent lookup',async()=>{
  fx.reset('send-existing-revoked');fx.state.messages.push({id:messageId,conversation_id:SYN_EXISTING,sender_id:SYN_ACTOR,content:req().content,created_at:'2027-01-01T00:00:00Z',read_at:null});
  expect((await send()).success).toBe(false);expect(fx.state.writes).toEqual([]);
 });
 test('actor revoked after timestamp effect cannot trigger notification or successful receipt',async()=>{
  fx.reset('send-revoked-during-effects');const result=await send();expect(result.success).toBe(false);expect(result).not.toHaveProperty('message');
  expect(sends()).toHaveLength(1);expect(effects().map(w=>w.table)).toEqual(['conversations']);expect(fx.state.notifications).toEqual([]);
  fx.state.mode='send-valid';expect((await send()).success).toBe(true);expect(sends()).toHaveLength(1);expect(effects().map(w=>w.table)).toEqual(['conversations']);
 });
 test('ordinary lost response recovers without duplicate writes/effects',async()=>{fx.reset('send-lost');expect((await send()).success).toBe(true);expect((await send()).success).toBe(true);expect(sends()).toHaveLength(1);expect(effects()).toEqual([]);});
 test('nonmember, different conversation, stale session rejected and no write',async()=>{
  fx.reset('send-valid');fx.state.actor=SYN_OTHER;expect((await send()).success).toBe(false);expect((await send({...req(),expectedUserId:SYN_OTHER})).success).toBe(false);
  fx.state.actor=SYN_ACTOR;expect((await send({...req(),conversationId:SYN_MISSING})).success).toBe(false);expect(fx.state.writes).toEqual([]);
 });
 test('Preview and recorded voice remain blocked before service',async()=>{fx.reset('send-valid');expect((await sendMessageAction({...req(),messageType:'audio'})).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await send()).success).toBe(false);expect(mock.service).not.toHaveBeenCalled();expect(fx.state.writes).toEqual([]);});
});
