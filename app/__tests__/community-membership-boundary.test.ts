import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const actor='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',community='00000000-0000-4000-8000-000000000003',membership='00000000-0000-4000-8000-000000000004';
const f=vi.hoisted(()=>({user:null as string|null,profile:null as Record<string,unknown>|null,group:null as Record<string,unknown>|null,rows:[] as Record<string,unknown>[],mutations:[] as {op:string;filters:Record<string,unknown>;patch:Record<string,unknown>}[],serviceReads:[] as string[],errorTable:'',unchanged:false,wrongRow:false}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
function client(service:boolean){return {auth:{getUser:async()=>({data:{user:f.user?{id:f.user}:null},error:null})},from:(table:string)=>{
 let op='read',filters:Record<string,unknown>={},patch:Record<string,unknown>={};
 const exec=()=>{
  const ok=(data:unknown)=>({data,error:null});
  if(op==='read'){
   if(service)f.serviceReads.push(table);
   if(f.errorTable===table)return {data:null,error:{code:'XX000'}};
   if(table==='profiles')return ok(f.profile);
   if(table==='communities')return ok(f.group);
   if(table==='community_members')return ok(f.wrongRow?{id:membership,community_id:community,user_id:other}:f.rows.find(row=>Object.entries(filters).every(([k,v])=>row[k]===v))||null);
  }
  if(table!=='community_members')throw Error('Unexpected synthetic mutation');
  f.mutations.push({op,filters,patch});
  if(!f.unchanged){
   if(op==='upsert'&&!f.rows.some(row=>row.community_id===patch.community_id&&row.user_id===patch.user_id))f.rows.push({id:membership,...patch});
   if(op==='delete')f.rows=f.rows.filter(row=>!Object.entries(filters).every(([k,v])=>row[k]===v));
  }
  return ok(null);
 };
 const q:any={select:()=>q,eq:(k:string,v:unknown)=>{filters[k]=v;return q;},or:()=>q,upsert:(v:Record<string,unknown>)=>{op='upsert';patch=v;return q;},delete:()=>{op='delete';return q;},maybeSingle:async()=>exec(),then:(ok:any,bad:any)=>Promise.resolve().then(exec).then(ok,bad)};return q;
 }};}
vi.mock('@/lib/supabase/server',()=>({createClient:async()=>client(false)}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:client(true)}));
const {changeCommunityMembershipAction}=await import('@/app/communities/actions');
const {readCommunityMembership}=await import('@/lib/community-membership');
const change=changeCommunityMembershipAction as unknown as (id:string,join:boolean,expected:string)=>Promise<{success:boolean;joined?:boolean;changed?:boolean;error?:string}>;
describe('community membership binds actor, resource and persisted state',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.user=actor;f.profile={id:actor,account_status:'active'};f.group={id:community,slug:'synthetic-community',creator_id:other,is_private:false};f.rows=[];f.mutations=[];f.serviceReads=[];f.errorTable='';f.unchanged=false;f.wrongRow=false;});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale account before privileged membership access',async()=>{expect((await change(community,true,other)).success).toBe(false);expect(f.serviceReads).toHaveLength(0);expect(f.mutations).toHaveLength(0);});
 it('rejects private or mismatching community despite returned row',async()=>{f.group!.is_private=true;expect((await change(community,true,actor)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects mismatched existing membership owner before mutation',async()=>{f.wrongRow=true;expect((await change(community,false,actor)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('does not claim join success if write silently leaves no relation',async()=>{f.unchanged=true;expect((await change(community,true,actor)).success).toBe(false);});
 it('does not claim leave success if relation persists',async()=>{f.rows=[{id:membership,community_id:community,user_id:actor,role:'member'}];f.unchanged=true;expect((await change(community,false,actor)).success).toBe(false);});
 it('joins exact account and community with original member role, verifies state',async()=>{expect(await change(community,true,actor)).toEqual({success:true,joined:true,changed:true});expect(f.rows).toEqual([{id:membership,community_id:community,user_id:actor,role:'member'}]);expect(f.mutations[0].patch).toEqual({community_id:community,user_id:actor,role:'member'});});
 it('idempotent existing invite/member or admin role does not mutate or downgrade',async()=>{f.rows=[{id:membership,community_id:community,user_id:actor,role:'admin'}];expect(await change(community,true,actor)).toEqual({success:true,joined:true,changed:false});expect(f.rows[0].role).toBe('admin');expect(f.mutations).toHaveLength(0);});
 it('leave deletes exact observed membership only and preserves another account',async()=>{f.rows=[{id:membership,community_id:community,user_id:actor,role:'member'},{id:other,community_id:community,user_id:other,role:'member'}];expect(await change(community,false,actor)).toEqual({success:true,joined:false,changed:true});expect(f.mutations[0].filters).toEqual({id:membership,community_id:community,user_id:actor});expect(f.rows).toHaveLength(1);expect(await change(community,false,actor)).toEqual({success:true,joined:false,changed:false});expect(f.mutations).toHaveLength(1);});
 it('preserves creator cannot leave rule',async()=>{f.group!.creator_id=actor;expect((await change(community,false,actor)).error).toBe('The group creator cannot leave without transferring ownership.');expect(f.mutations).toHaveLength(0);});
 it('accepts explicitly legacy NULL creator/private/account state',async()=>{f.group!.creator_id=null;f.group!.is_private=null;f.profile!.account_status=null;expect((await change(community,true,actor)).success).toBe(true);});
 it('rejects unknown privacy, creator identity or wrong group identity',async()=>{delete f.group!.is_private;expect((await change(community,true,actor)).success).toBe(false);f.group!.is_private=false;delete f.group!.creator_id;expect((await change(community,true,actor)).success).toBe(false);f.group!.creator_id=other;f.group!.id=other;expect((await change(community,true,actor)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects account inactive or mismatched returned profile',async()=>{f.profile!.account_status='suspended';expect((await change(community,true,actor)).success).toBe(false);f.profile!.account_status='active';f.profile!.id=other;expect((await change(community,true,actor)).success).toBe(false);expect(f.serviceReads).toHaveLength(0);});
 it.each(['profiles','communities','community_members'])('fails closed on %s lookup error',async(table)=>{f.errorTable=table;expect((await change(community,true,actor)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects invalid state, old missing expected actor, guest and Preview mutations',async()=>{expect((await change(community,undefined as any,actor)).success).toBe(false);expect((await change(community,true,undefined as any)).success).toBe(false);f.user=null;expect((await change(community,true,actor)).success).toBe(false);f.user=actor;vi.stubEnv('VERCEL_ENV','preview');expect((await change(community,true,actor)).success).toBe(false);expect(f.serviceReads).toHaveLength(0);expect(f.mutations).toHaveLength(0);});
 it('shared detail reader distinguishes verified absent, exact present, mismatch and error',async()=>{const db=client(true) as any;expect(await readCommunityMembership(db,community,actor)).toEqual({known:true,row:null});f.rows=[{id:membership,community_id:community,user_id:actor}];expect(await readCommunityMembership(db,community,actor)).toEqual({known:true,row:{id:membership}});f.wrongRow=true;expect(await readCommunityMembership(db,community,actor)).toEqual({known:false});f.wrongRow=false;f.errorTable='community_members';expect(await readCommunityMembership(db,community,actor)).toEqual({known:false});});
});
