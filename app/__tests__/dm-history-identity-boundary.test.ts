import {beforeEach,afterEach,describe,expect,test,vi} from 'vitest';
import {createSyntheticDirectDb,SYN_ACTOR,SYN_TARGET,SYN_OTHER,SYN_EXISTING,SYN_MISSING} from '@/scripts/fixtures/direct-chat-db';
const mock=vi.hoisted(()=>({auth:vi.fn(),service:vi.fn()}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:mock.auth}})}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:mock.service}));
import {getConversationMessagesAction} from '@/app/actions';
let fx:ReturnType<typeof createSyntheticDirectDb>;
beforeEach(()=>{vi.resetAllMocks();fx=createSyntheticDirectDb();mock.auth.mockImplementation(async()=>({data:{user:fx.state.actor?{id:fx.state.actor}:null},error:null}));mock.service.mockReturnValue(fx.db);vi.stubEnv('VERCEL_ENV','production');});
afterEach(()=>vi.unstubAllEnvs());
describe('actual conversation history reads',()=>{
 test.each(['history-valid','history-group','history-empty'])('exact member reads %s',async mode=>{
  fx.reset(mode);const result=await getConversationMessagesAction(SYN_EXISTING,SYN_ACTOR);
  expect(result.success).toBe(true);expect(result.messages).toHaveLength(mode==='history-empty'?0:1);
  if(mode!=='history-empty')expect(result.messages?.[0]).toMatchObject({conversation_id:SYN_EXISTING,sender_id:mode==='history-group'?SYN_OTHER:SYN_TARGET,content:'Synthetic history message'});
  expect(fx.state.writes).toEqual([]);
 });
 test.each(['history-owner-error','history-wrong-owner','history-wrong-owner-conv','history-missing-conversation','history-wrong-conversation','history-missing-member','history-member-capped','history-duplicate-member','history-wrong-member-conv','history-message-null','history-message-capped','history-message-wrong-conv','history-message-wrong-sender','history-message-duplicate','history-message-invalid-id','history-message-invalid-content','history-revoked'])('unverified %s fails without returning any history',async mode=>{
  fx.reset(mode);const result=await getConversationMessagesAction(SYN_EXISTING,SYN_ACTOR);
  expect(result.success).toBe(false);expect(result).not.toHaveProperty('messages');expect(JSON.stringify(result)).not.toContain('Synthetic history message');
  expect(fx.state.writes).toEqual([]);
  expect(fx.state.queries.some(q=>q.table==='voice_messages')).toBe(false);
 });
 test('non UUID request rejected before service',async()=>{expect((await getConversationMessagesAction('not-a-uuid',SYN_ACTOR)).success).toBe(false);expect(mock.service).not.toHaveBeenCalled();});
 test('outsider and stale account cannot read',async()=>{
  fx.reset('history-valid');fx.state.actor=SYN_OTHER;
  expect(await getConversationMessagesAction(SYN_EXISTING,SYN_ACTOR)).toEqual({success:false,error:'SESSION_CHANGED'});
  expect(mock.service).not.toHaveBeenCalled();
  expect((await getConversationMessagesAction(SYN_EXISTING,SYN_OTHER)).success).toBe(false);
  expect(fx.state.queries.every(q=>q.table==='conversation_members')).toBe(true);
 });
 test('unverified other conversation cannot read',async()=>{fx.reset('history-valid');expect((await getConversationMessagesAction(SYN_MISSING,SYN_ACTOR)).success).toBe(false);expect(fx.state.queries.every(q=>q.table==='conversation_members')).toBe(true);});
});
