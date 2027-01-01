import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import {ownedAvatarObjectPath} from '@/lib/avatar';

const mock=vi.hoisted(()=>({create:vi.fn(),getUser:vi.fn(),from:vi.fn(),update:vi.fn(),select:vi.fn(),eq:vi.fn(),is:vi.fn(),storageFrom:vi.fn(),exists:vi.fn(),remove:vi.fn(),list:vi.fn(),revalidate:vi.fn()}));
vi.mock('@supabase/ssr',()=>({createServerClient:mock.create}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:mock.revalidate}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{throw Error('Forbidden service-role access')}}));
import {updateAvatarAction} from '@/app/actions';

const owner='00000000-0000-4000-8000-000000000001';
const other='00000000-0000-4000-8000-000000000002';
const project='https://synthetic.invalid';
const oldPath=owner+'/avatar-1700000000000.webp',newPath=owner+'/avatar-1700000000001.webp';
const url=(path:string)=>project+'/storage/v1/object/public/avatars/'+path;
const oldUrl=url(oldPath),newUrl=url(newPath);
const row=(avatar_url:string|null,id=owner)=>({data:{id,avatar_url},error:null});
const auth=(id:string|null=owner)=>({data:{user:id?{id}:null},error:null});
let current:any,saved:any,latest:any;
let readCount:number;

beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL',project);
 current=row(oldUrl);saved=row(newUrl);latest=row(newUrl);readCount=0;
 mock.getUser.mockResolvedValue(auth());
 mock.exists.mockResolvedValue({data:true,error:null});
 mock.remove.mockResolvedValue({data:[{name:oldPath}],error:null});
 mock.list.mockImplementation(()=>{throw Error('Folder listing forbidden')});
 mock.storageFrom.mockReturnValue({exists:mock.exists,remove:mock.remove,list:mock.list});
 mock.create.mockReturnValue({auth:{getUser:mock.getUser},from:mock.from,storage:{from:mock.storageFrom}});
 mock.from.mockImplementation((table:string)=>{
  if(table!=='profiles')throw Error('Unexpected data table');
  let writing=false;
  const q:any={
   select(fields:string){mock.select(fields);return q},
   eq(key:string,value:unknown){mock.eq(key,value);return q},
   is(key:string,value:unknown){mock.is(key,value);return q},
   update(payload:unknown){writing=true;mock.update(payload);return q},
   maybeSingle:async()=>writing?saved:readCount++===0?current:latest,
  };
  return q;
 });
});
afterEach(()=>{expect(mock.list).not.toHaveBeenCalled();vi.unstubAllEnvs()});
const change=()=>updateAvatarAction(newUrl,owner,oldUrl);

describe('exact owned avatar paths',()=>{
 test('accepts only canonical own project object path',()=>{
  expect(ownedAvatarObjectPath(oldUrl,project,owner)).toBe(oldPath);
  for(const malformed of [
   oldUrl.replace(owner,other),oldUrl.replace('synthetic.invalid','other.invalid'),oldUrl.replace('synthetic.invalid','synthetic.invalid.evil.invalid'),
   oldUrl.replace('https:','http:'),oldUrl+'?token=foo',oldUrl+'#x',
   url(owner+'/../'+oldPath),url(owner+'/%2e%2e/'+oldPath),url(owner+'/nested/avatar-1.webp'),
   url(owner+'/avatar-1.svg'),url(owner+'/unrelated.png'),null,undefined,
  ])expect(ownedAvatarObjectPath(malformed,project,owner)).toBeNull();
  expect(ownedAvatarObjectPath(oldUrl,'',owner)).toBeNull();
 });
});

describe('actual avatar update and cleanup action',()=>{
 test('valid replacement checks exact uploaded path, persists CAS row, rechecks and deletes previous object only',async()=>{
  expect(await change()).toEqual({success:true,cleanup:'removed'});
  expect(mock.exists).toHaveBeenCalledExactlyOnceWith(newPath);
  expect(mock.update).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({avatar_url:newUrl}));
  expect(mock.eq).toHaveBeenCalledWith('avatar_url',oldUrl);
  expect(mock.select.mock.calls).toEqual([['id,avatar_url'],['id,avatar_url'],['id,avatar_url']]);
  expect(mock.remove).toHaveBeenCalledExactlyOnceWith([oldPath]);
  expect(mock.getUser).toHaveBeenCalledTimes(2);
  expect(mock.revalidate).toHaveBeenCalledWith('/profile/'+owner);
 });
 test('explicit owner removal clears profile then deletes only its referenced old picture',async()=>{
  saved=row(null);latest=row(null);
  expect(await updateAvatarAction(null,owner,oldUrl)).toEqual({success:true,cleanup:'removed'});
  expect(mock.exists).not.toHaveBeenCalled();expect(mock.remove).toHaveBeenCalledExactlyOnceWith([oldPath]);
 });
 test('first avatar uses exact NULL compare-and-set and needs no cleanup',async()=>{
  current=row(null);
  expect(await updateAvatarAction(newUrl,owner,null)).toEqual({success:true,cleanup:'not_needed'});
  expect(mock.is).toHaveBeenCalledExactlyOnceWith('avatar_url',null);expect(mock.remove).not.toHaveBeenCalled();
 });
 test('legacy empty avatar displayed as none stays compatible with exact stored CAS value',async()=>{
  current=row('');
  expect(await updateAvatarAction(newUrl,owner,null)).toEqual({success:true,cleanup:'not_needed'});
  expect(mock.eq).toHaveBeenCalledWith('avatar_url','');expect(mock.remove).not.toHaveBeenCalled();
 });
 test('unchanged verified avatar is safe no-op, not a cleanup trigger',async()=>{
  expect(await updateAvatarAction(oldUrl,owner,oldUrl)).toEqual({success:true,cleanup:'not_needed'});
  expect(mock.update).not.toHaveBeenCalled();expect(mock.storageFrom).not.toHaveBeenCalled();
 });
 test('stale UI account cannot clear the active cookie account',async()=>{
  mock.getUser.mockResolvedValue(auth(other));
  expect(await updateAvatarAction(null,owner,oldUrl)).toEqual({success:false,error:'SESSION_CHANGED'});
  expect(mock.from).not.toHaveBeenCalled();expect(mock.storageFrom).not.toHaveBeenCalled();
 });
 test('anonymous and legacy missing session binding deny before row/storage access',async()=>{
  mock.getUser.mockResolvedValue(auth(null));
  expect((await change()).success).toBe(false);
  mock.getUser.mockResolvedValue(auth());
  expect(await updateAvatarAction(newUrl,undefined as unknown as string,oldUrl)).toEqual({success:false,error:'SESSION_CHANGED'});
  expect(mock.from).not.toHaveBeenCalled();expect(mock.storageFrom).not.toHaveBeenCalled();
 });
 test('stale previous avatar prevents replacing a newer concurrently saved picture',async()=>{
  current=row(newUrl);
  expect(await change()).toEqual({success:false,error:'AVATAR_CHANGED'});
  expect(mock.update).not.toHaveBeenCalled();expect(mock.storageFrom).not.toHaveBeenCalled();
 });
 test.each([null,{id:other,avatar_url:oldUrl},{id:owner,avatar_url:undefined}])('unverified initial row denies change and cleanup %#',async(data)=>{
  current={data,error:null};expect((await change()).success).toBe(false);expect(mock.update).not.toHaveBeenCalled();expect(mock.storageFrom).not.toHaveBeenCalled();
 });
 test.each([url(other+'/avatar-1.webp'),url(owner+'/../avatar-1.webp'),'https://foreign.invalid/photo.webp',''])('invalid replacement path never reads storage or writes profile',async(avatar)=>{
  expect((await updateAvatarAction(avatar,owner,oldUrl)).success).toBe(false);
  expect(mock.from).not.toHaveBeenCalled();expect(mock.storageFrom).not.toHaveBeenCalled();
 });
 test.each([{data:false,error:null},{data:true,error:{message:'fixture access failure'}}])('new object existence must be confirmed before write',async(exists)=>{
  mock.exists.mockResolvedValue(exists);expect(await change()).toEqual({success:false,error:'AVATAR_OBJECT_UNVERIFIED'});
  expect(mock.update).not.toHaveBeenCalled();expect(mock.remove).not.toHaveBeenCalled();
 });
 test.each([{data:null,error:null},row(newUrl,other),row(oldUrl),{data:{id:owner,avatar_url:newUrl},error:{message:'fixture write failure'}}])('zero-row, wrong row/value or error never triggers irreversible cleanup',async(writeResult)=>{
  saved=writeResult;expect(await change()).toEqual({success:false,error:'AVATAR_UNVERIFIED'});
  expect(mock.remove).not.toHaveBeenCalled();expect(mock.revalidate).not.toHaveBeenCalled();
 });
 test('cookie identity change after persisted update skips cleanup',async()=>{
  mock.getUser.mockResolvedValueOnce(auth(owner)).mockResolvedValueOnce(auth(other));
  expect(await change()).toEqual({success:true,cleanup:'retained'});
  expect(mock.remove).not.toHaveBeenCalled();expect(readCount).toBe(1);
 });
 test.each([row(oldUrl),row(newUrl,other),{data:null,error:null},{data:{id:owner,avatar_url:newUrl},error:{message:'fixture'}}])('concurrent change or unverifiable final profile retains old object',async(value)=>{
  latest=value;expect(await change()).toEqual({success:true,cleanup:'retained'});
  expect(mock.remove).not.toHaveBeenCalled();
 });
 test.each(['https://external.invalid/photo.webp',url(other+'/avatar-1.webp'),url(owner+'/nested/avatar-1.webp')])('previous external or noncanonical object remains untouched',async(previous)=>{
  current=row(previous);
  expect(await updateAvatarAction(newUrl,owner,previous)).toEqual({success:true,cleanup:'not_needed'});expect(mock.remove).not.toHaveBeenCalled();
 });
 test.each([{data:[],error:null},{data:[{name:'unrelated'}],error:null},{data:null,error:{message:'fixture remove error'}}])('cleanup response unavailable is not falsely claimed as removed',async(cleanup)=>{
  mock.remove.mockResolvedValue(cleanup);expect(await change()).toEqual({success:true,cleanup:'retained'});expect(mock.remove).toHaveBeenCalledExactlyOnceWith([oldPath]);
 });
 test('preview rejects before auth, metadata, or mutations',async()=>{
  vi.stubEnv('VERCEL_ENV','preview');expect(await change()).toEqual({success:false,error:'PREVIEW_READ_ONLY'});expect(mock.create).not.toHaveBeenCalled();expect(mock.storageFrom).not.toHaveBeenCalled();
 });
});
