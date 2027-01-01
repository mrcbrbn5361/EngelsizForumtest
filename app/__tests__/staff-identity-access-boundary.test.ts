import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const actor='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',reportId='00000000-0000-4000-8000-000000000003';
const f=vi.hoisted(()=>({
 user:null as {id:string}|null,authError:false,row:null as Record<string,unknown>|null,profileError:false,
 selected:[] as string[],filters:[] as unknown[][],profileReads:0,service:0,privilegedReads:0,privilegedWrites:0,
}));
vi.mock('server-only',()=>({}));
vi.mock('@/lib/supabase/server',()=>({createClient:async()=>({
 auth:{getUser:async()=>({data:{user:f.user},error:f.authError?{message:'synthetic error'}:null})},
 from:(table:string)=>{if(table!=='profiles')throw Error('unexpected synthetic table');f.profileReads++;
  const q={select:(fields:string)=>{f.selected.push(fields);return q},eq:(...args:unknown[])=>{f.filters.push(args);return q},maybeSingle:async()=>({data:f.row,error:f.profileError?{message:'synthetic error'}:null})};return q;
 },
})}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:()=>{f.service++;return {from:(table:string)=>{
 let patch:Record<string,unknown>|null=null;
 const q:any={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,update:(p:Record<string,unknown>)=>{patch=p;return q},
 maybeSingle:async()=>{f.privilegedWrites++;return {data:{id:reportId,status:patch?.status},error:null}},
 then:(resolve:any,reject:any)=>{f.privilegedReads++;return Promise.resolve({data:table==='reports'?[{id:reportId,status:'pending'}]:[],error:null}).then(resolve,reject)}};
 return q;
}}}}));
import {getStaffAccess} from '@/lib/admin-access';
import {listReportsAction,updateReportAction,listCategoriesAdminAction} from '@/app/admin/actions';

describe('authoritative staff actor identity and state gate',()=>{
 beforeEach(()=>{vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-only');vi.stubEnv('VERCEL_ENV','test');
  f.user={id:actor};f.authError=false;f.row={id:actor,role:'admin',account_status:'active'};f.profileError=false;
  f.selected=[];f.filters=[];f.profileReads=0;f.service=0;f.privilegedReads=0;f.privilegedWrites=0;
 });
 afterEach(()=>vi.unstubAllEnvs());
 it.each([
  ['wrong identity',{id:other,role:'admin',account_status:'active'}],
  ['missing identity',{role:'admin',account_status:'active'}],
  ['suspended',{id:actor,role:'admin',account_status:'suspended'}],
  ['unknown state',{id:actor,role:'moderator',account_status:'unexpected'}],
  ['empty state',{id:actor,role:'admin',account_status:''}],
  ['missing state',{id:actor,role:'admin'}],
  ['false state',{id:actor,role:'admin',account_status:false}],
  ['ordinary member',{id:actor,role:'user',account_status:'active'}],
  ['unknown role',{id:actor,role:'owner',account_status:'active'}],
  ['no profile',null],
 ])('denies %s before privileged report or category access',async(_label,row)=>{
  f.row=row as Record<string,unknown>|null;
  const access=await getStaffAccess(),list=await listReportsAction(actor),update=await updateReportAction(reportId,'resolved',actor),categories=await listCategoriesAdminAction(actor);
  expect({access,list,update,categories,service:f.service,privilegedReads:f.privilegedReads,privilegedWrites:f.privilegedWrites}).toEqual({
   access:null,list:{ok:false,reports:[]},update:{ok:false,error:'FORBIDDEN'},categories:{ok:false,categories:[]},service:0,privilegedReads:0,privilegedWrites:0,
  });
 });
 it.each(['admin','moderator'] as const)('preserves exact active %s report read and update',async role=>{
  f.row={id:actor,role,account_status:'active'};
  expect(await getStaffAccess()).toEqual({id:actor,role});
  expect(await listReportsAction(actor)).toEqual({ok:true,reports:[{id:reportId,status:'pending'}]});
  expect(await updateReportAction(reportId,'resolved',actor)).toEqual({ok:true});
  expect(f.selected.every(s=>s==='id,role,account_status')).toBe(true);
  expect(f.filters.every(args=>args[0]==='id'&&args[1]===actor)).toBe(true);
  expect(f.privilegedReads).toBe(1);expect(f.privilegedWrites).toBe(1);
  const before=f.service;
  const categories=await listCategoriesAdminAction(actor);
  expect(categories.ok).toBe(role==='admin');expect(f.service-before).toBe(role==='admin'?1:0);
 });
 it('preserves explicitly null legacy account status for both staff roles, not arbitrary missing values',async()=>{
  for(const role of ['admin','moderator']){f.row={id:actor,role,account_status:null};expect(await getStaffAccess()).toEqual({id:actor,role});}
 });
 it.each(['no user','auth error','profile error'])('fails closed on %s',async kind=>{
  if(kind==='no user')f.user=null;
  if(kind==='auth error')f.authError=true;
  if(kind==='profile error')f.profileError=true;
  expect(await listReportsAction(actor)).toEqual({ok:false,reports:[]});expect(f.service).toBe(0);
  if(kind!=='profile error')expect(f.profileReads).toBe(0);
 });
 it('retains preview read-only and expected UI actor binding',async()=>{
  vi.stubEnv('VERCEL_ENV','preview');
  expect(await updateReportAction(reportId,'resolved',actor)).toEqual({ok:false,error:'PREVIEW_READ_ONLY'});
  expect(await listReportsAction(other)).toEqual({ok:false,reports:[]});expect(f.service).toBe(0);
 });
});
