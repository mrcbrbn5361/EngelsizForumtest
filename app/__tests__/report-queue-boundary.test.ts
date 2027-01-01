import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const actor='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',reportId='00000000-0000-4000-8000-000000000003';
const f=vi.hoisted(()=>({staff:null as {id:string;role:string}|null,service:0,list:[] as Record<string,unknown>[],result:null as Record<string,unknown>|null,error:null as {code:string}|null,mutations:[] as {patch:Record<string,unknown>;filters:Record<string,unknown>}[],projections:[] as string[]}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:async()=>f.staff}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:()=>{f.service++;return {from:()=>{
 let patch:Record<string,unknown>|null=null,filters:Record<string,unknown>={};
 const execute=()=>{if(patch){f.mutations.push({patch,filters});return {data:f.result,error:f.error};}return {data:f.list,error:f.error};};
 const q:any={select:(columns:string)=>{f.projections.push(columns);return q},order:()=>q,limit:()=>q,update:(value:Record<string,unknown>)=>{patch=value;return q;},eq:(key:string,value:unknown)=>{filters[key]=value;return q;},maybeSingle:async()=>execute(),then:(ok:any,bad:any)=>Promise.resolve().then(execute).then(ok,bad)};
 return q;
}}}}));
const {listReportsAction,updateReportAction}=await import('@/app/admin/actions');
const list=listReportsAction as unknown as (expected:string)=>Promise<{ok:boolean;reports:unknown[]}>;
const update=updateReportAction as unknown as (id:string,status:string,expected:string)=>Promise<{ok:boolean;error?:string}>;
describe('report queue account and outcome boundary',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-only');f.staff={id:actor,role:'moderator'};f.service=0;f.list=[{id:reportId,status:'pending',reason:'Synthetic report'}];f.result={id:reportId,status:'resolved'};f.error=null;f.mutations=[];f.projections=[];});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale report list actor before privileged reads',async()=>{expect(await list(other)).toMatchObject({ok:false,reports:[]});expect(f.service).toBe(0);});
 it('rejects stale report mutation actor before privileged writes',async()=>{expect((await update(reportId,'resolved',other)).ok).toBe(false);expect(f.service).toBe(0);});
 it('does not report success for a mismatched persisted report id or state',async()=>{f.result={id:other,status:'resolved'};expect((await update(reportId,'resolved',actor)).ok).toBe(false);f.result={id:reportId,status:'dismissed'};expect((await update(reportId,'resolved',actor)).ok).toBe(false);});
 it('permits existing active moderator and admin report reads with exact account binding',async()=>{expect(await list(actor)).toEqual({ok:true,reports:f.list});f.staff!.role='admin';expect(await list(actor)).toEqual({ok:true,reports:f.list});expect(f.service).toBe(2);});
 it('permits authorized pending-to-resolved update only when exact outcome persisted',async()=>{expect(await update(reportId,'resolved',actor)).toEqual({ok:true});expect(f.mutations).toEqual([{patch:{status:'resolved'},filters:{id:reportId,status:'pending'}}]);expect(f.projections).toEqual(['id,status']);});
 it('preserves authorized dismiss outcome',async()=>{f.result={id:reportId,status:'dismissed'};expect(await update(reportId,'dismissed',actor)).toEqual({ok:true});});
 it('rejects zero returned rows, returned database error, and invalid request',async()=>{f.result=null;expect((await update(reportId,'resolved',actor)).ok).toBe(false);f.result={id:reportId,status:'resolved'};f.error={code:'XX000'};expect((await update(reportId,'resolved',actor)).ok).toBe(false);expect((await update(reportId,'pending',actor)).ok).toBe(false);expect(f.mutations).toHaveLength(2);});
 it('preserves preview read-only and anonymous denial before service access',async()=>{vi.stubEnv('VERCEL_ENV','preview');expect((await update(reportId,'resolved',actor)).error).toBe('PREVIEW_READ_ONLY');expect(f.service).toBe(0);expect((await list(actor)).ok).toBe(true);f.staff=null;expect((await list(actor)).ok).toBe(false);expect((await update(reportId,'resolved',actor)).ok).toBe(false);expect(f.service).toBe(1);});
 it('rejects old missing-binding calls before service creation',async()=>{expect((await list(undefined as any)).ok).toBe(false);expect((await update(reportId,'resolved',undefined as any)).ok).toBe(false);expect(f.service).toBe(0);});
});
