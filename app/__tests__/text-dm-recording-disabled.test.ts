import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { containsRecordedAudioAttachment } from '@/lib/recorded-audio-disabled';
const mocked=vi.hoisted(()=>({getUser:vi.fn(),service:vi.fn(),from:vi.fn(),insert:vi.fn()}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:mocked.getUser}})}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>undefined})}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:mocked.service}));
import {createTopicAction,createCommentAction,sendMessageAction} from '@/app/actions';
const actor='00000000-0000-4000-8000-000000000001',conv='00000000-0000-4000-8000-000000000002';
const messageId='00000000-0000-4000-8000-000000000003';
const attachment='[AUDIO]data:audio/webm;base64,YWJj[/AUDIO]';
function query(result:unknown){
  const q:any={then:(resolve:(x:unknown)=>unknown)=>Promise.resolve(result).then(resolve)};
  for(const method of ['select','eq','neq','update'])q[method]=vi.fn().mockReturnValue(q);
  q.maybeSingle=vi.fn().mockResolvedValue(result);
  return q;
}
beforeEach(()=>{
  vi.resetAllMocks();vi.stubEnv('VERCEL_ENV','production');
  mocked.getUser.mockResolvedValue({data:{user:{id:actor}},error:null});
  mocked.service.mockReturnValue({from:mocked.from});
});
afterEach(()=>vi.unstubAllEnvs());
describe('recorded audio disabled, ordinary text retained',()=>{
  test.each([attachment,'[AUDIO]blob:synthetic[/AUDIO]','[audio]https://example.invalid/recording.webm[/audio]','<audio src="data:audio/webm;base64,YQ=="></audio>'])('blocks known recording markup',content=>expect(containsRecordedAudioAttachment(content)).toBe(true));
  test.each(['I use speech-to-text and a screen reader.','[AUDIO] as a textual marker','![Photo](https://example.invalid/image.png)','https://example.invalid/recording.webm'])('preserves ordinary text and hyperlinks',content=>expect(containsRecordedAudioAttachment(content)).toBe(false));
  test('known attachment blocked in forum and DM actions before auth/data',async()=>{
    expect(await createCommentAction({topicId:conv,content:attachment,expectedUserId:actor})).toEqual({success:false,error:'RECORDED_AUDIO_DISABLED'});
    expect(await createTopicAction({title:'Synthetic title',categoryId:conv,content:attachment,expectedUserId:actor})).toEqual({success:false,error:'RECORDED_AUDIO_DISABLED'});
    expect(await sendMessageAction({expectedUserId:actor,conversationId:conv,content:attachment})).toEqual({success:false,error:'VOICE_MESSAGES_DISABLED'});
    expect(mocked.getUser).not.toHaveBeenCalled();expect(mocked.service).not.toHaveBeenCalled();
  });
  test('actual text action keeps successful authenticated member sending and canonical text payload',async()=>{
    mocked.from.mockImplementation((table:string)=>{
      if(table==='conversations')return query({data:{id:conv},error:null});
      if(table==='conversation_members')return query({data:{conversation_id:conv,user_id:actor},error:null});
      if(table==='messages')return {...query({data:null,error:null}),insert:mocked.insert};
      throw Error('Unexpected synthetic table');
    });
    mocked.insert.mockReturnValue(query({data:{id:messageId,conversation_id:conv,sender_id:actor,content:'Synthetic text',created_at:'2027-01-01T00:00:00Z',read_at:null},error:null}));
    const out=await sendMessageAction({expectedUserId:actor,conversationId:conv,content:'Synthetic text',messageId});
    expect(out.success).toBe(true);
    expect(mocked.insert).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({id:messageId,conversation_id:conv,sender_id:actor,content:'Synthetic text'}));
    expect(out.message).toMatchObject({id:messageId,content:'Synthetic text',message_type:'text',is_voice_message:false});
  });
});
