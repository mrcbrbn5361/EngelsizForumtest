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
const msg={id:'synthetic-message',conversation_id:conv,sender_id:alice,content:'🎤 Sesli Mesaj',created_at:'2027-01-01T00:00:00Z'};

function query(result:unknown){
  const q:any={then:(resolve:(x:unknown)=>unknown)=>Promise.resolve(result).then(resolve)};
  for(const method of ['select','eq','in','order','insert','update','delete'])q[method]=vi.fn().mockReturnValue(q);
  q.maybeSingle=vi.fn().mockResolvedValue(result);
  return q;
}
function history(user:string, stored:unknown, sender=alice){
  mocked.getUser.mockResolvedValue({data:{user:{id:user}},error:null});
  mocked.from.mockImplementation((table:string)=>{
    if(table==='conversation_members')return query({data:user===outsider?null:{conversation_id:conv},error:null});
    if(table==='messages')return query({data:[msg],error:null});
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
describe('actual voice upload transition',()=>{
  const input={expectedUserId:alice,conversationId:conv,audioBase64:'YWJj',mimeType:'audio/webm',duration:3,messageId:'synthetic-id'};
  beforeEach(()=>{
    mocked.from.mockImplementation((table:string)=>{
      if(table==='conversation_members')return query({data:{conversation_id:conv},error:null});
      if(table==='messages'||table==='conversations')return query({data:null,error:null});
      if(table==='voice_messages')return query({data:{id:input.messageId},error:null});
      throw Error('Unexpected table');
    });
    mocked.upload.mockResolvedValue({error:null});
  });
  test.each([true,null,undefined])('public or absent private bucket blocks upload: %s',async(publicFlag)=>{
    mocked.getBucket.mockResolvedValue({data:publicFlag===null?null:{public:publicFlag},error:null});
    expect(await sendVoiceMessageAction(input)).toEqual({success:false,error:'Voice storage requires a private bucket.'});
    expect(mocked.upload).not.toHaveBeenCalled();
    expect(mocked.sign).not.toHaveBeenCalled();
  });
  test('private bucket upload creates only server-named object without overwrite and signs',async()=>{
    mocked.getBucket.mockResolvedValue({data:{public:false},error:null});
    const res=await sendVoiceMessageAction(input);
    expect(res.success).toBe(true);
    const [path,buffer,options]=mocked.upload.mock.calls[0];
    expect(voiceObjectPath(path,conv,origin)).toBe(path);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(options).toEqual({contentType:'audio/webm',upsert:false});
    expect(mocked.sign).toHaveBeenCalledExactlyOnceWith(path,600);
    expect(res.message?.audio_url).toBe(signedUrl(path));
    expect(mocked.remove).not.toHaveBeenCalled();
  });
  test('caller cannot provide a legacy path in text action',async()=>{
    expect((await sendMessageAction({...input,content:'synthetic',audioUrl:publicUrl})).success).toBe(false);
    expect(mocked.service).not.toHaveBeenCalled();
  });
});
