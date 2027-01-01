import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { voiceObjectPath, isSignedVoiceUrl, VOICE_SIGNED_TTL_SECONDS } from '@/lib/dm-voice-url';

const mocked = vi.hoisted(()=>({getUser:vi.fn(), service:vi.fn(), from:vi.fn(), getBucket:vi.fn(), bucketFrom:vi.fn(), sign:vi.fn(), upload:vi.fn(), remove:vi.fn()}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:mocked.getUser}})}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>undefined})}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:mocked.service}));
import { getConversationMessagesAction, sendVoiceMessageAction, sendMessageAction } from '@/app/actions';

const alice='00000000-0000-4000-8000-000000000011';
const bob='00000000-0000-4000-8000-000000000022';
const outsider='00000000-0000-4000-8000-000000000033';
const conv='00000000-0000-4000-8000-000000000044';
const foreign='00000000-0000-4000-8000-000000000055';
const origin='https://synthetic.invalid';
const file='voice_'+conv+'_1700000000000.webm';
const publicUrl=origin+'/storage/v1/object/public/voice-messages/'+file;
const signedUrl=(path:string)=>origin+'/storage/v1/object/sign/voice-messages/'+path+'?token=synthetic.signed';
const msg={id:'00000000-0000-4000-8000-000000000066',conversation_id:conv,sender_id:alice,content:'🎤 Sesli Mesaj',created_at:'2027-01-01T00:00:00Z'};

function query(result:unknown){
  const q:any={then:(resolve:(x:unknown)=>unknown)=>Promise.resolve(result).then(resolve)};
  for(const method of ['select','eq','in','order','insert','update','delete'])q[method]=vi.fn().mockReturnValue(q);
  q.maybeSingle=vi.fn().mockResolvedValue(result);
  return q;
}
function history(user:string, stored:unknown, sender=alice){
  mocked.getUser.mockResolvedValue({data:{user:{id:user}},error:null});
  mocked.from.mockImplementation((table:string)=>{
    if(table==='conversation_members'){
      const q=query({data:[{conversation_id:conv,user_id:alice},{conversation_id:conv,user_id:bob}],error:null,count:2});
      q.maybeSingle=vi.fn().mockResolvedValue({data:user===outsider?null:{conversation_id:conv,user_id:user},error:null});return q;
    }
    if(table==='conversations')return query({data:{id:conv},error:null});
    if(table==='messages')return query({data:[msg],error:null,count:1});
    if(table==='voice_messages')return query({data:[{id:msg.id,conversation_id:conv,user_id:sender,audio_url:stored,duration:3}],error:null});
    throw Error('Unexpected table');
  });
}
beforeEach(()=>{
  vi.resetAllMocks();
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL',origin);
  vi.stubEnv('VERCEL_ENV','production');
  mocked.getUser.mockResolvedValue({data:{user:{id:alice}},error:null});
  mocked.bucketFrom.mockReturnValue({createSignedUrl:mocked.sign,upload:mocked.upload,remove:mocked.remove});
  mocked.sign.mockImplementation(async(path:string)=>({data:{signedUrl:signedUrl(path)},error:null}));
  mocked.service.mockReturnValue({from:mocked.from,storage:{from:mocked.bucketFrom,getBucket:mocked.getBucket}});
});
afterEach(()=>vi.unstubAllEnvs());

describe('strict legacy voice path and signed URL compatibility',()=>{
  test.each([file,'/'+file,publicUrl])('known legacy form resolves only to the same conversation object',stored=>{
    expect(voiceObjectPath(stored,conv,origin)).toBe(file);
  });
  test.each([
    'https://evil.invalid/storage/v1/object/public/voice-messages/'+file,
    'https://synthetic.invalid.evil.invalid/storage/v1/object/public/voice-messages/'+file,
    'https://synthetic.invalid@evil.invalid/storage/v1/object/public/voice-messages/'+file,
    'https://user@synthetic.invalid/storage/v1/object/public/voice-messages/'+file,
    'http://synthetic.invalid/storage/v1/object/public/voice-messages/'+file,
    publicUrl+'?token=anything', publicUrl+'#fragment',
    origin+'/storage/v1/object/public/other/'+file,
    origin+'/storage/v1/object/public/voice-messages/../'+file,
    origin+'/storage/v1/object/public/voice-messages/%2e%2e/'+file,
    origin+'/storage/v1/object/public/voice-messages/%76'+file.slice(1),
    '//'+file, 'folder/'+file, file.replace(conv,foreign), 'data:audio/webm;base64,YQ==', signedUrl(file)
  ])('rejects spoofed, traversal, foreign or unrecognized path', stored=>{
    expect(voiceObjectPath(stored,conv,origin)).toBeNull();
  });
  test('only exact fresh signed path and token on configured project is accepted',()=>{
    expect(isSignedVoiceUrl(signedUrl(file),origin,file)).toBe(true);
    for(const bad of [publicUrl,signedUrl(file).replace('synthetic.invalid','evil.invalid'),signedUrl(file.replace(conv,foreign)),signedUrl(file)+'#x',signedUrl(file)+'&url=foo',origin+'/storage/v1/object/sign/voice-messages/../'+file+'?token=x']){
      expect(isSignedVoiceUrl(bad,origin,file)).toBe(false);
    }
    expect(isSignedVoiceUrl(signedUrl(file),undefined,file)).toBe(false);
  });
});
describe('actual authorized history action',()=>{
  test.each([alice,bob])('authorizes either member for canonical historical public URL, returns signed link only',async(user)=>{
    history(user,publicUrl);
    const res=await getConversationMessagesAction(conv,user);
    expect(res.success).toBe(true);
    expect(res.messages?.[0]).toMatchObject({audio_url:signedUrl(file),media_url:signedUrl(file),voice:{audio_url:signedUrl(file)}});
    expect(JSON.stringify(res)).not.toContain('/object/public/');
    expect(mocked.bucketFrom).toHaveBeenCalledExactlyOnceWith('voice-messages');
    expect(mocked.sign).toHaveBeenCalledExactlyOnceWith(file,VOICE_SIGNED_TTL_SECONDS);
    expect(VOICE_SIGNED_TTL_SECONDS).toBe(600);
  });
  test('outsider and stale UI identity cannot read or sign',async()=>{
    history(outsider,publicUrl);
    expect((await getConversationMessagesAction(conv,outsider)).success).toBe(false);
    expect(mocked.from.mock.calls).toEqual([['conversation_members']]);
    expect(mocked.sign).not.toHaveBeenCalled();
    mocked.service.mockClear();mocked.from.mockClear();
    expect(await getConversationMessagesAction(conv,alice)).toEqual({success:false,error:'SESSION_CHANGED'});
    expect(mocked.service).not.toHaveBeenCalled();
  });
  test('mismatched sender or foreign object never signs',async()=>{
    history(alice,publicUrl,bob);
    const mismatched=await getConversationMessagesAction(conv,alice);
    expect(mismatched.messages?.[0]).not.toHaveProperty('audio_url');
    expect(mocked.sign).not.toHaveBeenCalled();
    history(alice,publicUrl.replace(conv,foreign));
    const wrong=await getConversationMessagesAction(conv,alice);
    expect(wrong.messages?.[0]).toMatchObject({audio_url:null,media_url:null,voice:{audio_url:null}});
    expect(mocked.sign).not.toHaveBeenCalled();
  });
  test.each(['failed','duplicate'])('ambiguous legacy metadata %s never signs while verified text remains',async(mode)=>{
    history(alice,publicUrl);
    const fallback=mocked.from.getMockImplementation()!;
    const voiceRow={id:msg.id,conversation_id:conv,user_id:alice,audio_url:publicUrl,duration:3};
    mocked.from.mockImplementation((table:string)=>table==='voice_messages'
      ?query({data:mode==='duplicate'?[voiceRow,voiceRow]:[voiceRow],error:mode==='failed'?{message:'Synthetic read error'}:null})
      :fallback(table));
    const result=await getConversationMessagesAction(conv,alice);
    expect(result.success).toBe(true);expect(result.messages?.[0]).not.toHaveProperty('audio_url');
    expect(mocked.sign).not.toHaveBeenCalled();
  });
  test('sign failure or unexpectedly public signing response yields explicit unavailable audio',async()=>{
    history(alice,publicUrl);
    mocked.sign.mockResolvedValueOnce({data:null,error:{message:'synthetic'}}).mockResolvedValueOnce({data:{signedUrl:publicUrl},error:null});
    for(let i=0;i<2;i++){
      const res=await getConversationMessagesAction(conv,alice);
      expect(res.success).toBe(true);expect(res.messages?.[0]).toMatchObject({audio_url:null,media_url:null,voice:{audio_url:null}});
      expect(JSON.stringify(res)).not.toContain('/object/public/');
    }
  });
});
describe('recorded voice publishing permanently disabled',()=>{
  const input={expectedUserId:alice,conversationId:conv,audioBase64:'YWJj',mimeType:'audio/webm',duration:3,messageId:'synthetic-id'};
  test.each([true,false,null,undefined])('voice disabled before even checking bucket metadata, regardless of state %s',async(publicFlag)=>{
    mocked.getBucket.mockResolvedValue({data:publicFlag===null?null:{public:publicFlag},error:null});
    expect(await sendVoiceMessageAction(input)).toEqual({success:false,error:'VOICE_MESSAGES_DISABLED'});
    expect(mocked.service).not.toHaveBeenCalled();
    expect(mocked.getBucket).not.toHaveBeenCalled();
    expect(mocked.upload).not.toHaveBeenCalled();
    expect(mocked.remove).not.toHaveBeenCalled();
    expect(mocked.sign).not.toHaveBeenCalled();
  });
  test('caller cannot provide a legacy path or audio type in text action',async()=>{
    for (const patch of [{audioUrl:publicUrl},{messageType:'audio' as const}]) {
      expect(await sendMessageAction({...input,content:'synthetic',...patch})).toEqual({success:false,error:'VOICE_MESSAGES_DISABLED'});
    }
    expect(mocked.service).not.toHaveBeenCalled();
  });
});
