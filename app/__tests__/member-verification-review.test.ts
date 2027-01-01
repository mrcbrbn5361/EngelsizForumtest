import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const admin=id(1),member=id(2),other=id(3);
const review={username:'synthetic_member',role:'user',account_status:'active',is_verified:false};
type Row=Record<string,unknown>;
const f=vi.hoisted(()=>({staff:null as {id:string;role:string}|null,service:0,row:null as Row|null,updates:0,reads:0,filters:[] as unknown[][],projection:[] as string[],returned:undefined as Row|null|undefined,error:false}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:async()=>f.staff}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:()=>{f.service++;return {from:(table:string)=>{
 if(table!=='profiles')throw Error('unexpected synthetic table');
 let patch:Row|null=null,filters:Array<[string,string,unknown]>=[];
 const q:any={update:(value:Row)=>{patch=value;return q},select:(fields:string)=>{f.projection.push(fields);return q},
 eq:(key:string,value:unknown)=>{filters.push(['eq',key,value]);return q},is:(key:string,value:unknown)=>{filters.push(['is',key,value]);return q},
 maybeSingle:async()=>{
  f.filters.push(...filters);
  if(f.error)return {data:null,error:{code:'XX000'}};
  if(!patch)f.reads++;
  if(!f.row||!filters.every(([op,key,value])=>op==='is'?f.row?.[key]===null:f.row?.[key]===value))return {data:null,error:null};
  if(patch){f.updates++;f.row={...f.row,...patch};}
  return {data:f.returned===undefined?{...f.row}:f.returned,error:null};
 }};
 return q;
}}}}));
const {updateMemberAction}=await import('@/app/admin/actions');
const change=updateMemberAction as unknown as (id:string,patch:unknown,actor:string,reviewed?:unknown)=>Promise<any>;
describe('member verification binds the reviewed identity/status tuple',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-only');f.staff={id:admin,role:'admin'};f.service=0;f.row={id:member,...review};f.updates=0;f.reads=0;f.filters=[];f.projection=[];f.returned=undefined;f.error=false;});
 afterEach(()=>vi.unstubAllEnvs());
 it.each([{username:'renamed_synthetic'},{role:'moderator'},{account_status:'suspended'},{is_verified:true}])('rejects stale reviewed tuple with no affected row: %j',async changed=>{
  f.row={...f.row,...changed};
  const result=await change(member,{is_verified:true},admin,review);
  expect({result,updates:f.updates,row:f.row}).toEqual({result:{ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'},updates:0,row:{id:member,...review,...changed}});
 });
 it('conditionally verifies exact reviewed tuple and returns only exact persisted verification state',async()=>{
  expect(await change(member,{is_verified:true},admin,review)).toEqual({ok:true,changed:true,member:{id:member,...review,is_verified:true}});
  expect(f.updates).toBe(1);expect(f.filters).toEqual([['eq','id',member],['eq','username',review.username],['eq','role','user'],['eq','account_status','active'],['eq','is_verified',false]]);
  expect(f.projection).toEqual(['id,username,role,account_status,is_verified']);
  expect(await change(member,{is_verified:true},admin,review)).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});expect(f.updates).toBe(1);
  expect(await change(member,{is_verified:false},admin,{...review,is_verified:true})).toEqual({ok:true,changed:true,member:{id:member,...review,is_verified:false}});expect(f.updates).toBe(2);
 });
 it('preserves explicit NULL legacy fields using exact IS NULL predicates, without granting a role',async()=>{
  const legacy={username:null,role:null,account_status:null,is_verified:null};f.row={id:member,...legacy};
  expect(await change(member,{is_verified:true},admin,legacy)).toEqual({ok:true,changed:true,member:{id:member,...legacy,is_verified:true}});
  expect(f.filters).toEqual([['eq','id',member],['is','username',null],['is','role',null],['is','account_status',null],['is','is_verified',null]]);
  expect(f.row!.role).toBeNull();expect(f.row!.account_status).toBeNull();
 });
 it('keeps existing target scope for an explicitly reviewed non-active role/status without changing them',async()=>{
  const target={...review,role:'moderator',account_status:'suspended'};f.row={id:member,...target};
  expect(await change(member,{is_verified:true},admin,target)).toEqual({ok:true,changed:true,member:{id:member,...target,is_verified:true}});
  expect(f.row!.role).toBe('moderator');expect(f.row!.account_status).toBe('suspended');
 });
 it('reports explicit same-prior request as no-change only after exact current read',async()=>{
  expect(await change(member,{is_verified:false},admin,review)).toEqual({ok:true,changed:false,member:{id:member,...review}});
  expect(f.updates).toBe(0);expect(f.reads).toBe(1);
  f.row!.is_verified=true;expect(await change(member,{is_verified:false},admin,review)).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});expect(f.updates).toBe(0);
 });
 it.each([undefined,null,{},[],{...review,is_verified:'false'},{...review,role:undefined},{...review,account_status:false},{...review,username:42},{...review,extra:true}])('rejects missing or malformed reviewed tuple before service: %j',async observed=>{
  expect(await change(member,{is_verified:true},admin,observed)).toEqual({ok:false,error:'INVALID_REQUEST'});expect(f.service).toBe(0);
 });
 it.each([{id:other,...review,is_verified:true},{id:member,...review,username:'different',is_verified:true},{id:member,...review,role:'admin',is_verified:true},{id:member,...review,account_status:'disabled',is_verified:true},{id:member,is_verified:true},{id:member,...review,is_verified:false}])('rejects incomplete or contradictory returned row: %j',async row=>{
  f.returned=row;expect(await change(member,{is_verified:true},admin,review)).toEqual({ok:false,error:'UPDATE_FAILED'});
 });
 it('fails closed on missing target or database error',async()=>{
  f.row=null;expect(await change(member,{is_verified:true},admin,review)).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});
  f.row={id:member,...review};f.error=true;expect(await change(member,{is_verified:true},admin,review)).toEqual({ok:false,error:'UPDATE_FAILED'});expect(f.updates).toBe(0);
 });
 it('preserves admin-only, actor binding, Preview and role-bearing/self-role/status patch prohibitions',async()=>{
  expect(await change(admin,{role:'admin'},admin,review)).toEqual({ok:false,error:'ROLE_ASSIGNMENT_RESTRICTED'});
  expect(await change(member,{role:'user',is_verified:true},admin,review)).toEqual({ok:false,error:'ROLE_ASSIGNMENT_RESTRICTED'});
  expect(await change(member,{is_verified:true,account_status:'active'},admin,review)).toEqual({ok:false,error:'INVALID_REQUEST'});
  expect(await change(member,{is_verified:true},other,review)).toEqual({ok:false,error:'FORBIDDEN'});
  f.staff!.role='moderator';expect(await change(member,{is_verified:true},admin,review)).toEqual({ok:false,error:'FORBIDDEN'});
  f.staff=null;expect(await change(member,{is_verified:true},admin,review)).toEqual({ok:false,error:'FORBIDDEN'});
  f.staff={id:admin,role:'admin'};vi.stubEnv('VERCEL_ENV','preview');expect(await change(member,{is_verified:true},admin,review)).toEqual({ok:false,error:'PREVIEW_READ_ONLY'});
  expect(f.service).toBe(0);
 });
});
