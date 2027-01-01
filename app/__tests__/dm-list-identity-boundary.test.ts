import {beforeEach,afterEach,describe,expect,test,vi} from 'vitest';
import {createSyntheticDirectDb,SYN_ACTOR,SYN_TARGET,SYN_OTHER,SYN_EXISTING} from '@/scripts/fixtures/direct-chat-db';
const mock=vi.hoisted(()=>({auth:vi.fn(),service:vi.fn()}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:mock.auth}})}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:mock.service}));
import {getUserConversationsAction} from '@/app/actions';
let fx:ReturnType<typeof createSyntheticDirectDb>;
beforeEach(()=>{vi.resetAllMocks();fx=createSyntheticDirectDb();mock.auth.mockImplementation(async()=>({data:{user:fx.state.actor?{id:fx.state.actor}:null},error:null}));mock.service.mockReturnValue(fx.db);vi.stubEnv('VERCEL_ENV','production');});
afterEach(()=>vi.unstubAllEnvs());
describe('actual direct conversation list reads',()=>{
 test.each(['list-valid','list-group','list-empty-message','list-array-profile'])('verified list with %s',async mode=>{
  fx.reset(mode);const result=await getUserConversationsAction(SYN_ACTOR);
  expect(result.success).toBe(true);expect(result.conversations).toHaveLength(1);
  expect(result.conversations?.[0]).toMatchObject({id:SYN_EXISTING,other_user:{id:SYN_TARGET,username:'synthetic_target'},last_message:mode==='list-empty-message'?null:{content:'Synthetic verified message',sender_id:SYN_TARGET},unread_count:0});
  expect(fx.state.writes).toEqual([]);
 });
 test('known member with missing joined profile keeps deleted-user placeholder',async()=>{fx.reset('list-deleted-profile');const result=await getUserConversationsAction(SYN_ACTOR);expect(result.success).toBe(true);expect(result.conversations?.[0]).toMatchObject({id:SYN_EXISTING,other_user:null,last_message:{sender_id:SYN_TARGET}});});
 test('verified empty list',async()=>{expect(await getUserConversationsAction(SYN_ACTOR)).toEqual({success:true,conversations:[]});});
 test.each(['list-own-error-data','list-own-null','list-own-capped','list-wrong-owner','list-duplicate-owner','list-foreign-conversation','list-missing-conversation','list-capped-conversations','list-duplicate-conversation','list-no-actor','list-incomplete-nested','list-members-count-capped','list-duplicate-member','list-wrong-profile','list-ambiguous-profile','list-wrong-message-conv','list-wrong-message-sender','list-duplicate-message','list-null-messages'])('fails closed without returning private list content on %s',async mode=>{
  fx.reset(mode);const result=await getUserConversationsAction(SYN_ACTOR);
  expect(result.success).toBe(false);expect(result).not.toHaveProperty('conversations');
  expect(JSON.stringify(result)).not.toContain('Synthetic verified message');expect(fx.state.writes).toEqual([]);
 });
 test('stale actor rejected before service',async()=>{expect(await getUserConversationsAction(SYN_OTHER)).toEqual({success:false,error:'SESSION_CHANGED'});expect(mock.service).not.toHaveBeenCalled();});
});
