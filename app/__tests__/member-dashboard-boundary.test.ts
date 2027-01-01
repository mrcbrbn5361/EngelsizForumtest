import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const admin='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',member='00000000-0000-4000-8000-000000000003',badge='00000000-0000-4000-8000-000000000004';
const reviewed={username:'synthetic_member',role:'user',account_status:'active',is_verified:false};
const badgeInput={name:'Synthetic badge',slug:'synthetic-badge',description:'Fixture',icon:'award'};
const f=vi.hoisted(()=>({staff:null as {id:string;role:string}|null,service:0,memberResult:null as Record<string,unknown>|null,badgeResult:null as Record<string,unknown>|null,memberLookup:null as Record<string,unknown>|null,badgeLookup:null as Record<string,unknown>|null,awardRows:[] as Record<string,unknown>[],unchanged:false,mutations:[] as {table:string;op:string;patch:Record<string,unknown>;filters:Record<string,unknown>}[],errorTable:''}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:async()=>f.staff}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:()=>{f.service++;return {from:(table:string)=>{
 let op='read',fields='',filters:Record<string,unknown>={},patch:Record<string,unknown>={};
 const execute=()=>{
  if(table===f.errorTable)return {data:null,error:{code:'XX000'}};
  const ok=(data:unknown)=>({data,error:null,count:1});
  if(op!=='read'){f.mutations.push({table,op,patch,filters});}
  if(table==='profiles')return ok(op==='update'?f.memberResult:fields==='id'?f.memberLookup:[{id:member}]);
  if(table==='badges'){if(op==='insert')return ok(f.badgeResult);return ok('slug' in filters?null:fields==='id'?f.badgeLookup:[]);}
  if(table==='user_badges'){
   if(op==='upsert'){
    if(f.unchanged||f.awardRows.some(r=>r.user_id===patch.user_id&&r.badge_id===patch.badge_id))return ok(null);
    f.awardRows.push(patch);return ok(fields?patch:null);
   }
   if(op==='delete'){
    const receipt=f.awardRows.find(r=>r.user_id===filters.user_id&&r.badge_id===filters.badge_id)||null;
    if(f.unchanged||!receipt)return ok(null);
    f.awardRows=f.awardRows.filter(r=>r.user_id!==filters.user_id||r.badge_id!==filters.badge_id);
    return ok(fields?receipt:null);
   }
   return ok(fields==='user_id,badge_id'?f.awardRows.find(r=>r.user_id===filters.user_id&&r.badge_id===filters.badge_id)||null:f.awardRows);
  }
  throw Error('Unexpected synthetic table '+table);
 };
 const q:any={select:(value:string)=>{fields=value;return q;},order:()=>q,limit:()=>q,update:(value:Record<string,unknown>)=>{op='update';patch=value;return q;},insert:(value:Record<string,unknown>)=>{op='insert';patch=value;return q;},upsert:(value:Record<string,unknown>)=>{op='upsert';patch=value;return q;},delete:()=>{op='delete';return q;},eq:(key:string,value:unknown)=>{filters[key]=value;return q;},is:(key:string,value:unknown)=>{filters[key]=value;return q;},maybeSingle:async()=>execute(),then:(ok:any,bad:any)=>Promise.resolve().then(execute).then(ok,bad)};
 return q;
}}}}));
const actions=await import('@/app/admin/actions');
const list=actions.listMemberDashboardAction as unknown as (expected:string)=>Promise<{ok:boolean;members:unknown[]}>;
const verify=(id:string,patch:any,expected:string)=>actions.updateMemberAction(id,patch,expected,{...reviewed,is_verified:!patch?.is_verified});
const define=actions.createBadgeAction as unknown as (patch:unknown,expected:string)=>Promise<{ok:boolean;error?:string}>;
const award=actions.setBadgeAwardAction as unknown as (id:string,badge:string,wanted:boolean,expected:string)=>Promise<{ok:boolean;error?:string}>;
describe('member dashboard expected actor and verified outcomes',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-only');f.staff={id:admin,role:'admin'};f.service=0;f.memberResult={id:member,...reviewed,is_verified:true};f.badgeResult={id:badge,...badgeInput};f.memberLookup={id:member};f.badgeLookup={id:badge};f.awardRows=[];f.unchanged=false;f.mutations=[];f.errorTable='';});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale admin account before dashboard list',async()=>{expect((await list(other)).ok).toBe(false);expect(f.service).toBe(0);});
 it('rejects stale admin account before verification mutation',async()=>{expect((await verify(member,{is_verified:true},other)).ok).toBe(false);expect(f.service).toBe(0);});
 it('rejects stale admin account before badge creation',async()=>{expect((await define(badgeInput,other)).ok).toBe(false);expect(f.service).toBe(0);});
 it('rejects stale admin account before award mutation',async()=>{expect((await award(member,badge,true,other)).ok).toBe(false);expect(f.service).toBe(0);});
 it('rejects mismatched member persisted state',async()=>{f.memberResult={id:member,...reviewed,is_verified:false};expect((await verify(member,{is_verified:true},admin)).ok).toBe(false);});
 it('rejects silently unchanged award relationship',async()=>{f.unchanged=true;expect((await award(member,badge,true,admin)).ok).toBe(false);});
 it('preserves authorized admin dashboard and preview reads',async()=>{expect((await list(admin)).ok).toBe(true);vi.stubEnv('VERCEL_ENV','preview');expect((await list(admin)).ok).toBe(true);expect(f.service).toBe(2);});
 it('allows exact verification values in both directions, but not role changes',async()=>{expect(await verify(member,{is_verified:true},admin)).toEqual({ok:true,changed:true,member:{id:member,...reviewed,is_verified:true}});f.memberResult!.is_verified=false;expect(await verify(member,{is_verified:false},admin)).toEqual({ok:true,changed:true,member:{id:member,...reviewed,is_verified:false}});expect(await verify(member,{role:'admin'},admin)).toEqual({ok:false,error:'ROLE_ASSIGNMENT_RESTRICTED'});expect(f.mutations).toHaveLength(2);});
 it('rejects returned wrong member identity or zero row',async()=>{f.memberResult={id:other,is_verified:true};expect((await verify(member,{is_verified:true},admin)).ok).toBe(false);f.memberResult=null;expect((await verify(member,{is_verified:true},admin)).ok).toBe(false);});
 it('creates only normalized declared badge values and verifies outcome',async()=>{expect(await define({...badgeInput,name:' Synthetic badge ',slug:' SYNTHETIC-BADGE '},admin)).toEqual({ok:true});expect(f.mutations[0].patch).toMatchObject({...badgeInput,criteria:{type:'manual'}});f.badgeResult!.name='Mismatched';expect((await define(badgeInput,admin)).ok).toBe(false);});
 it('rejects malformed badge definition before service access',async()=>{expect((await define(null,admin)).ok).toBe(false);expect(f.service).toBe(0);});
 it('preserves verified award and revocation with correct exact relationship',async()=>{expect(await award(member,badge,true,admin)).toEqual({ok:true,changed:true});expect(f.awardRows).toEqual([{user_id:member,badge_id:badge}]);expect(await award(member,badge,false,admin)).toEqual({ok:true,changed:true});expect(f.awardRows).toEqual([]);expect(f.mutations[1].filters).toEqual({user_id:member,badge_id:badge});});
 it('rejects mismatched referenced member or badge before mutation',async()=>{f.memberLookup={id:other};expect((await award(member,badge,true,admin)).ok).toBe(false);f.memberLookup={id:member};f.badgeLookup={id:other};expect((await award(member,badge,true,admin)).ok).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('does not acknowledge revocation if relationship persists',async()=>{f.awardRows=[{user_id:member,badge_id:badge}];f.unchanged=true;expect((await award(member,badge,false,admin)).ok).toBe(false);});
 it('denies moderator, anonymous and preview mutations before privileged access',async()=>{f.staff=null;expect((await list(admin)).ok).toBe(false);f.staff={id:admin,role:'moderator'};expect((await list(admin)).ok).toBe(false);expect((await verify(member,{is_verified:true},admin)).ok).toBe(false);expect((await define(badgeInput,admin)).ok).toBe(false);expect((await award(member,badge,true,admin)).ok).toBe(false);f.staff.role='admin';vi.stubEnv('VERCEL_ENV','preview');expect(await verify(member,{is_verified:true},admin)).toEqual({ok:false,error:'PREVIEW_READ_ONLY'});expect((await define(badgeInput,admin)).error).toBe('PREVIEW_READ_ONLY');expect((await award(member,badge,true,admin)).error).toBe('PREVIEW_READ_ONLY');expect(f.service).toBe(0);});
});
