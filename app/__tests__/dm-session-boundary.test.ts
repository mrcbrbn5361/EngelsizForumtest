import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocked = vi.hoisted(() => ({
  getUser: vi.fn(),
  service: vi.fn(),
  from: vi.fn(),
}));

vi.mock('@supabase/ssr', () => ({createServerClient:()=>({auth:{getUser:mocked.getUser}})}));
vi.mock('next/headers', () => ({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>undefined})}));
vi.mock('next/cache', () => ({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server', () => ({supabaseServer:{},getSupabaseServer:mocked.service}));

import { createOrGetConversationAction, getConversationMessagesAction, getUserConversationsAction, sendMessageAction, sendVoiceMessageAction } from '@/app/actions';

const active='00000000-0000-4000-8000-000000000001';
const old='00000000-0000-4000-8000-000000000002';
const conv='00000000-0000-4000-8000-000000000003';
const other='00000000-0000-4000-8000-000000000004';
const calls=[
  ['conversation list',(expected:string)=>getUserConversationsAction(expected)],
  ['message history',(expected:string)=>getConversationMessagesAction(conv, expected)],
  ['new conversation',(expected:string)=>createOrGetConversationAction(other, expected)],
  ['text message',(expected:string)=>sendMessageAction({conversationId:conv,content:'Synthetic text',expectedUserId:expected})],
] as const;

beforeEach(()=>{
  vi.resetAllMocks();
  vi.stubEnv('VERCEL_ENV','production');
  mocked.getUser.mockResolvedValue({data:{user:{id:active}},error:null});
  mocked.service.mockReturnValue({from:mocked.from});
});
afterEach(()=>vi.unstubAllEnvs());

describe.each(calls)('%s actual server action',(_,call)=>{
  test('rejects stale UI account and legacy missing binding before privileged read/write',async()=>{
    expect(await call(old)).toEqual({success:false,error:'SESSION_CHANGED'});
    expect(await call(undefined as unknown as string)).toEqual({success:false,error:'SESSION_CHANGED'});
    expect(mocked.service).not.toHaveBeenCalled();
    expect(mocked.from).not.toHaveBeenCalled();
  });
  test('claimed identity does not bypass missing validated auth',async()=>{
    mocked.getUser.mockResolvedValue({data:{user:null},error:null});
    expect((await call(active)).success).toBe(false);
    expect(mocked.service).not.toHaveBeenCalled();
  });
});

test('matched identity permits the existing empty-conversation list operation',async()=>{
  const eq=vi.fn().mockResolvedValue({data:[],error:null,count:0});
  mocked.from.mockReturnValue({select:()=>({eq})});
  expect(await getUserConversationsAction(active)).toEqual({success:true,conversations:[]});
  expect(eq).toHaveBeenCalledExactlyOnceWith('user_id',active);
});
test('matched identity does not bypass conversation membership for message history',async()=>{
  const maybeSingle=vi.fn().mockResolvedValue({data:null,error:null});
  const chain={eq:vi.fn().mockReturnThis(),select:vi.fn().mockReturnThis(),maybeSingle};
  mocked.from.mockReturnValue(chain);
  expect((await getConversationMessagesAction(conv,active)).success).toBe(false);
  expect(mocked.from.mock.calls).toEqual([['conversation_members']]);
  expect(chain.eq.mock.calls).toEqual([['conversation_id',conv],['user_id',active]]);
});
test('matched identity does not bypass conversation membership for sending text',async()=>{
  const chain={eq:vi.fn().mockReturnThis(),select:vi.fn().mockReturnThis(),maybeSingle:vi.fn().mockResolvedValue({data:null,error:null})};
  mocked.from.mockImplementation(table=>table==='conversations'?{...chain,maybeSingle:async()=>({data:{id:conv},error:null})}:chain);
  expect((await sendMessageAction({conversationId:conv,content:'Synthetic text',expectedUserId:active})).success).toBe(false);
  expect(mocked.from.mock.calls).toEqual([['conversations'],['conversation_members']]);
});

test('direct recorded voice calls are disabled even for a matched account and stale clients',async()=>{
  for(const expectedUserId of [active,old,undefined]){
    expect(await sendVoiceMessageAction({conversationId:conv,audioBase64:'YWJj',expectedUserId:expectedUserId as string})).toEqual({success:false,error:'VOICE_MESSAGES_DISABLED'});
  }
  expect(mocked.getUser).not.toHaveBeenCalled();
  expect(mocked.service).not.toHaveBeenCalled();
});
