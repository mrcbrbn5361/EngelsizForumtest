import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const admin=id(1),member=id(2),badge=id(3),other=id(4);
type Row=Record<string,unknown>;
const f=vi.hoisted(()=>({staff:null as {id:string;role:string}|null,service:0,member:null as Row|null,badge:null as Row|null,relation:null as Row|null,receiptOverride:undefined as Row|null|undefined,finalOverride:undefined as Row|null|undefined,ignoreMutation:false,errorAt:'',attempts:0,changedRows:0,finalReads:0,projections:[] as string[]}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:async()=>f.staff}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:()=>{f.service++;return{from:(table:string)=>{
 let op='read',fields='',patch:Row={},filters:Row={};
 const execute=()=>{
  if(table==='profiles')return {data:f.member,error:null};
  if(table==='badges')return {data:f.badge,error:null};
  if(table!=='user_badges')throw Error('unexpected table');
  if(op==='read'){f.finalReads++;return {data:f.finalOverride===undefined?f.relation:f.finalOverride,error:f.errorAt==='final'?{code:'XX000'}:null};}
  f.attempts++;
  if(f.errorAt==='mutation')return {data:null,error:{code:'XX000'}};
  let receipt:Row|null=null;
  if(!f.ignoreMutation&&op==='upsert'&&!f.relation){f.relation={...patch};receipt=f.relation;f.changedRows++;}
  if(!f.ignoreMutation&&op==='delete'&&f.relation&&f.relation.user_id===filters.user_id&&f.relation.badge_id===filters.badge_id){receipt={...f.relation};f.relation=null;f.changedRows++;}
  return {data:fields?f.receiptOverride===undefined?receipt:f.receiptOverride:null,error:null};
 };
 const q:any={select:(columns:string)=>{fields=columns;f.projections.push(table+':'+columns);return q},eq:(key:string,value:unknown)=>{filters[key]=value;return q},upsert:(value:Row)=>{op='upsert';patch=value;return q},delete:()=>{op='delete';return q},maybeSingle:async()=>execute(),then:(resolve:any,reject:any)=>Promise.resolve().then(execute).then(resolve,reject)};
 return q;
}}}}));
const {setBadgeAwardAction}=await import('@/app/admin/actions');
const perform=setBadgeAwardAction;
describe('manual badge award and revocation exact mutation receipt',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-only');f.staff={id:admin,role:'admin'};f.service=0;f.member={id:member};f.badge={id:badge};f.relation=null;f.receiptOverride=undefined;f.finalOverride=undefined;f.ignoreMutation=false;f.errorAt='';f.attempts=0;f.changedRows=0;f.finalReads=0;f.projections=[];});
 afterEach(()=>vi.unstubAllEnvs());
 it('duplicate already-awarded relation is verified no-change, not an award success',async()=>{
  f.relation={user_id:member,badge_id:badge};
  expect({result:await perform(member,badge,true,admin),changed:f.changedRows,reads:f.finalReads}).toEqual({result:{ok:true,changed:false},changed:0,reads:1});
 });
 it('already-absent revocation is verified no-change, not a removed badge',async()=>{
  expect({result:await perform(member,badge,false,admin),changed:f.changedRows,reads:f.finalReads}).toEqual({result:{ok:true,changed:false},changed:0,reads:1});
 });
 it('requires exact inserted and deleted relationship receipts and preserves final verification',async()=>{
  expect(await perform(member,badge,true,admin)).toEqual({ok:true,changed:true});
  expect(await perform(member,badge,false,admin)).toEqual({ok:true,changed:true});
  expect(f.changedRows).toBe(2);expect(f.finalReads).toBe(2);
  expect(f.projections.filter(s=>s==='user_badges:user_id,badge_id')).toHaveLength(4);
 });
 it.each([{user_id:other,badge_id:badge},{user_id:member,badge_id:other},{}])('rejects mismatched insert receipt: %j',async row=>{
  f.receiptOverride=row;expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'UPDATE_FAILED'});expect(f.changedRows).toBe(1);
 });
 it('rejects mismatched deletion receipt even when relationship is absent after request',async()=>{
  f.relation={user_id:member,badge_id:badge};f.receiptOverride={user_id:other,badge_id:badge};
  expect(await perform(member,badge,false,admin)).toEqual({ok:false,error:'UPDATE_FAILED'});
 });
 it('zero affected rows without desired final state is not an update or no-change success',async()=>{
  f.ignoreMutation=true;expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});
  f.relation={user_id:member,badge_id:badge};expect(await perform(member,badge,false,admin)).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});
  expect(f.changedRows).toBe(0);
 });
 it('actual receipt followed by reversed final state or wrong final identity is unverified',async()=>{
  f.finalOverride=null;expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});
  f.relation=null;f.finalOverride={user_id:other,badge_id:badge};expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'UPDATE_FAILED'});
 });
 it('does not claim no-change if final verification itself fails',async()=>{
  f.relation={user_id:member,badge_id:badge};f.errorAt='final';expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'UPDATE_FAILED'});expect(f.changedRows).toBe(0);
 });
 it('mutation errors remain unverified and do not claim success',async()=>{
  f.errorAt='mutation';expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'UPDATE_FAILED'});expect(f.changedRows).toBe(0);expect(f.finalReads).toBe(0);
 });
 it.each(['member','badge'] as const)('preserves referenced identity guard before mutation: %s',async key=>{
  f[key]={id:other};expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'NOT_FOUND'});expect(f.attempts).toBe(0);
  f[key]=null;expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'NOT_FOUND'});expect(f.attempts).toBe(0);
 });
 it('retains stale actor, moderator, anonymous and Preview restrictions before service access',async()=>{
  expect(await perform(member,badge,true,other)).toEqual({ok:false,error:'FORBIDDEN'});
  f.staff!.role='moderator';expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'FORBIDDEN'});
  f.staff=null;expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'FORBIDDEN'});
  f.staff={id:admin,role:'admin'};vi.stubEnv('VERCEL_ENV','preview');expect(await perform(member,badge,true,admin)).toEqual({ok:false,error:'PREVIEW_READ_ONLY'});
  expect(f.service).toBe(0);
 });
});
