import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const staff='00000000-0000-4000-8000-000000000001',topic='00000000-0000-4000-8000-000000000003';
const f=vi.hoisted(()=>({actor:null as {id:string;role:string}|null,service:0,row:null as Record<string,unknown>|null,writeCount:0,filters:[] as unknown[][],returnedOverride:null as Record<string,unknown>|null}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:async()=>f.actor}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:()=>{f.service++;return{from:(table:string)=>{
 if(table!=='topics')throw Error('unexpected synthetic table');
 let patch:Record<string,unknown>={},filters:Array<[string,string,unknown]>=[];
 const q:any={update:(v:Record<string,unknown>)=>{patch=v;return q},
  eq:(key:string,value:unknown)=>{filters.push(['eq',key,value]);return q},
  is:(key:string,value:unknown)=>{filters.push(['is',key,value]);return q},
  select:()=>q,maybeSingle:async()=>{
   f.filters.push(...filters);if(!f.row||!filters.every(([op,key,value])=>op==='is'?f.row?.[key]===null:f.row?.[key]===value))return {data:null,error:null};
   f.writeCount++;f.row={...f.row,...patch};return {data:f.returnedOverride??{...f.row},error:null};
  }};
 return q;
}}}}));
const {updateTopicModerationAction}=await import('@/app/admin/actions');
const change=updateTopicModerationAction as unknown as (id:string,patch:unknown,actor:string,observed?:unknown)=>Promise<any>;
describe('topic moderation compare-and-set and canonical flags',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-only');f.actor={id:staff,role:'moderator'};f.service=0;f.row={id:topic,is_pinned:false,is_locked:false};f.writeCount=0;f.filters=[];f.returnedOverride=null;});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale duplicate flag action without updating an already-changed row',async()=>{
  f.row!.is_locked=true;
  const result=await change(topic,{is_locked:true},staff,{is_locked:false});
  expect({result,writes:f.writeCount,row:f.row}).toEqual({result:{ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'},writes:0,row:{id:topic,is_pinned:false,is_locked:true}});
 });
 it('prevents a second same-review request and permits a deliberate fresh reversal',async()=>{
  expect((await change(topic,{is_locked:true},staff,{is_locked:false})).ok).toBe(true);
  expect(await change(topic,{is_locked:true},staff,{is_locked:false})).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});
  expect(f.writeCount).toBe(1);
  expect(await change(topic,{is_locked:false},staff,{is_locked:true})).toEqual({ok:true,topic:{id:topic,is_locked:false,is_pinned:false}});
  expect(f.writeCount).toBe(2);
 });
 it('requires all observed fields in a supported multi-field action to match atomically',async()=>{
  f.row!.is_pinned=true;
  const result=await change(topic,{is_locked:true,is_pinned:true},staff,{is_locked:false,is_pinned:false});
  expect(result).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});expect(f.writeCount).toBe(0);expect(f.row!.is_locked).toBe(false);
 });
 it('uses exact legacy NULL predicate and returns both persisted flags',async()=>{
  f.row!.is_locked=null;
  expect(await change(topic,{is_locked:true},staff,{is_locked:null})).toEqual({ok:true,topic:{id:topic,is_locked:true,is_pinned:false}});
  expect(f.filters).toEqual([['eq','id',topic],['is','is_locked',null]]);expect(f.writeCount).toBe(1);
 });
 it('preserves a legacy NULL sibling without falsely replacing it with false',async()=>{
  f.row!.is_pinned=null;
  expect(await change(topic,{is_locked:true},staff,{is_locked:false})).toEqual({ok:true,topic:{id:topic,is_locked:true,is_pinned:null}});
 });
 it('returns sibling value changed by another moderator, without overwriting it',async()=>{
  f.row!.is_pinned=true;
  expect(await change(topic,{is_locked:true},staff,{is_locked:false})).toEqual({ok:true,topic:{id:topic,is_locked:true,is_pinned:true}});
  expect(f.filters).toEqual([['eq','id',topic],['eq','is_locked',false]]);expect(f.writeCount).toBe(1);
 });
 it.each([undefined,null,{},[],{is_locked:'false'},{is_locked:undefined},{is_locked:false,is_pinned:false},{is_pinned:false}])('rejects malformed or missing observed flags before service creation: %j',async observed=>{
  expect(await change(topic,{is_locked:true},staff,observed)).toEqual({ok:false,error:'INVALID_REQUEST'});expect(f.service).toBe(0);
 });
 it('rejects missing or malformed returned sibling state despite matching requested field',async()=>{
  f.returnedOverride={id:topic,is_locked:true};expect(await change(topic,{is_locked:true},staff,{is_locked:false})).toEqual({ok:false,error:'UPDATE_FAILED'});
  f.row!.is_locked=false;f.returnedOverride={id:topic,is_locked:true,is_pinned:'unknown'};expect(await change(topic,{is_locked:true},staff,{is_locked:false})).toEqual({ok:false,error:'UPDATE_FAILED'});
 });
 it('permits existing active admin multi-field change with verified prior state and canonical values',async()=>{
  f.actor!.role='admin';f.row!.is_pinned=true;
  expect(await change(topic,{is_locked:true,is_pinned:false},staff,{is_locked:false,is_pinned:true})).toEqual({ok:true,topic:{id:topic,is_locked:true,is_pinned:false}});
  expect(f.filters).toEqual([['eq','id',topic],['eq','is_locked',false],['eq','is_pinned',true]]);
 });
});
