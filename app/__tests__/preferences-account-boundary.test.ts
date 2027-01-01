import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import {parsePreferencesWrite,preferencesWriteVerified} from '@/lib/preferences-write-boundary';
const mock=vi.hoisted(()=>({create:vi.fn(),getUser:vi.fn(),from:vi.fn(),update:vi.fn(),revalidate:vi.fn(),select:vi.fn(),eq:vi.fn()}));
vi.mock('@supabase/ssr',()=>({createServerClient:mock.create}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:mock.revalidate}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{throw Error('Unexpected service-role use')}}));
import {getPreferencesAction,updatePreferencesAction} from '@/app/actions';

const a='00000000-0000-4000-8000-000000000001';
const b='00000000-0000-4000-8000-000000000002';
const notifications={types:{comment:true,like:false,follow:true,message:false}};
const privacy={profileVisibility:'members' as const};
let userId:string|null,authError:any,readResult:any,writeResult:any;
let writeCalls:Record<string,unknown>[];

beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('VERCEL_ENV','production');
 userId=a;authError=null;readResult={data:{id:a,notification_prefs:notifications,privacy_prefs:privacy},error:null};
 writeResult={data:{id:a,notification_prefs:notifications,privacy_prefs:privacy},error:null};writeCalls=[];
 mock.getUser.mockImplementation(async()=>({data:{user:userId?{id:userId}:null},error:authError}));
 mock.create.mockReturnValue({auth:{getUser:mock.getUser},from:mock.from});
 mock.from.mockImplementation((table:string)=>{
  if(table!=='profiles')throw Error('Unexpected table');
  let writing=false;
  const q:any={
   select(fields:string){mock.select(fields);return q},
   eq(k:string,v:string){mock.eq(k,v);return q},
   update(payload:Record<string,unknown>){writing=true;mock.update(payload);writeCalls.push(payload);return q},
   maybeSingle:async()=>writing?writeResult:readResult
  };
  return q;
 });
});
afterEach(()=>vi.unstubAllEnvs());

describe('verified account privacy/notification preferences',()=>{
 test('own authenticated read selects only expected fields and returns current choice',async()=>{
  expect(await getPreferencesAction(a)).toEqual({success:true,notifications,privacy});
  expect(mock.select).toHaveBeenCalledExactlyOnceWith('id,notification_prefs,privacy_prefs');
  expect(mock.eq).toHaveBeenCalledExactlyOnceWith('id',a);
 });
 test('legacy null own-row preferences retain the existing product defaults',async()=>{
  readResult={data:{id:a,notification_prefs:null,privacy_prefs:null},error:null};
  expect(await getPreferencesAction(a)).toEqual({success:true,notifications:{types:{comment:true,like:true,follow:true,message:true}},privacy:{profileVisibility:'everyone'}});
 });
 test('stale UI account cannot read or write using switched cookie',async()=>{
  userId=b;
  expect(await getPreferencesAction(a)).toEqual({success:false,error:'SESSION_CHANGED'});
  expect(await updatePreferencesAction({privacy},a)).toEqual({success:false,error:'SESSION_CHANGED'});
  expect(mock.from).not.toHaveBeenCalled();
 });
 test('missing expected identity fails closed rather than allowing legacy unbound caller',async()=>{
  expect(await getPreferencesAction(undefined as unknown as string)).toEqual({success:false,error:'SESSION_CHANGED'});
  expect(await updatePreferencesAction({privacy},undefined as unknown as string)).toEqual({success:false,error:'SESSION_CHANGED'});
  expect(mock.from).not.toHaveBeenCalled();
 });
 test('anonymous and auth-error-with-user both denied before query',async()=>{
  userId=null;
  expect(await getPreferencesAction(a)).toEqual({success:false,error:'FORBIDDEN'});
  expect(await updatePreferencesAction({privacy},a)).toEqual({success:false,error:'FORBIDDEN'});
  userId=a;authError={message:'synthetic'};
  expect(await getPreferencesAction(a)).toEqual({success:false,error:'FORBIDDEN'});
  expect(await updatePreferencesAction({privacy},a)).toEqual({success:false,error:'FORBIDDEN'});
  expect(mock.from).not.toHaveBeenCalled();
 });
 test.each([{data:null,error:null},{data:{id:b},error:null},{data:{id:a},error:{message:'synthetic failure'}}])('missing, different, or errored read row never returns fabricated defaults',async(result)=>{
  readResult=result;expect(await getPreferencesAction(a)).toEqual({success:false,error:'PREFERENCES_UNVERIFIED'});
 });
 test('successful privacy-only save verifies returned matching value, no notification changes',async()=>{
  writeResult={data:{id:a,privacy_prefs:privacy},error:null};
  expect(await updatePreferencesAction({privacy},a)).toEqual({success:true});
  expect(writeCalls).toEqual([{privacy_prefs:privacy}]);expect(mock.select).toHaveBeenCalledExactlyOnceWith('id,privacy_prefs');
  expect(mock.eq).toHaveBeenCalledExactlyOnceWith('id',a);expect(mock.revalidate).toHaveBeenCalledExactlyOnceWith('/profile/'+a);
 });
 test('notification-only save preserves privacy; combined updates remain supported',async()=>{
  expect(await updatePreferencesAction({notifications},a)).toEqual({success:true});
  expect(writeCalls).toEqual([{notification_prefs:notifications}]);
  expect(await updatePreferencesAction({notifications,privacy},a)).toEqual({success:true});
  expect(writeCalls[1]).toEqual({notification_prefs:notifications,privacy_prefs:privacy});
 });
 test.each([
  {data:null,error:null},
  {data:{id:b,privacy_prefs:privacy},error:null},
  {data:{id:a,privacy_prefs:{profileVisibility:'everyone'}},error:null},
  {data:{id:a,privacy_prefs:{}},error:null},
  {data:{id:a,privacy_prefs:privacy},error:{message:'synthetic failure'}},
 ])('zero-row/mismatched persisted privacy result cannot claim success',async(result)=>{
  writeResult=result;
  expect(await updatePreferencesAction({privacy},a)).toEqual({success:false,error:'PREFERENCES_UNVERIFIED'});
  expect(mock.revalidate).not.toHaveBeenCalled();
 });
 test('notification result missing or differing is unverified, not permission defaults',async()=>{
  writeResult={data:{id:a,notification_prefs:{types:{comment:true,like:false,follow:true}}},error:null};
  expect(await updatePreferencesAction({notifications},a)).toEqual({success:false,error:'PREFERENCES_UNVERIFIED'});
  writeResult={data:{id:a,notification_prefs:{types:{...notifications.types,like:true}}},error:null};
  expect(await updatePreferencesAction({notifications},a)).toEqual({success:false,error:'PREFERENCES_UNVERIFIED'});
 });
 test.each([
   null,[],{}, {privacy:null},{privacy:{}},{privacy:{profileVisibility:'private'}},{privacy:{profileVisibility:'members',role:'admin'}},
   {notifications:{}},{notifications:{types:{comment:false}}},{notifications:{types:{...notifications.types,like:'false'}}},
   {notifications:{types:{...notifications.types,unknown:true}}},{privacy,role:'admin'},
 ])('invalid/malformed input rejects before auth, no privacy fallback to everyone',async(input)=>{
  expect(parsePreferencesWrite(input)).toBeNull();
  expect(await updatePreferencesAction(input as any,a)).toEqual({success:false,error:'INVALID_REQUEST'});
  expect(mock.create).not.toHaveBeenCalled();expect(mock.update).not.toHaveBeenCalled();
 });
 test('preview writes denied before auth, own read remains supported',async()=>{
  vi.stubEnv('VERCEL_ENV','preview');
  expect(await updatePreferencesAction({privacy},a)).toEqual({success:false,error:'PREVIEW_READ_ONLY'});
  expect(mock.create).not.toHaveBeenCalled();
  expect(await getPreferencesAction(a)).toEqual({success:true,notifications,privacy});
 });
 test('explicit everyone is still a valid user choice, never fabricated from an invalid payload',async()=>{
  const publicChoice={profileVisibility:'everyone' as const};
  const parsed=parsePreferencesWrite({privacy:publicChoice})!;
  expect(preferencesWriteVerified({id:a,privacy_prefs:null},a,parsed)).toBe(false);
  writeResult={data:{id:a,privacy_prefs:publicChoice},error:null};
  expect(await updatePreferencesAction({privacy:publicChoice},a)).toEqual({success:true});
 });
});
