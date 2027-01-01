import {v5 as uuidv5} from 'uuid';
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const actor='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',category='00000000-0000-4000-8000-000000000003',parent='00000000-0000-4000-8000-000000000004',requestId='00000000-0000-4000-8000-000000000005';
const f=vi.hoisted(()=>({user:null as string|null,profile:null as Record<string,unknown>|null,categories:[] as Record<string,unknown>[],groups:[] as Record<string,unknown>[],members:[] as Record<string,unknown>[],mutations:[] as {table:string;op:string;patch:Record<string,unknown>;filters:Record<string,unknown>}[],serviceReads:[] as string[],membershipError:false,missingMembership:false,wrongGroup:false,errorTable:'',lostGroupResponse:false,lostMembershipResponse:false}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
function client(service:boolean){return {auth:{getUser:async()=>({data:{user:f.user?{id:f.user}:null},error:null})},from:(table:string)=>{
 let op='read',fields='',filters:Record<string,unknown>={},patch:Record<string,unknown>={};
 const exec=(single=false)=>{
  const ok=(data:unknown)=>({data,error:null});
  if(op==='read'){
   if(service)f.serviceReads.push(table);
   if(f.errorTable===table)return {data:null,error:{code:'XX000'}};
   if(table==='profiles')return ok(f.profile);
   if(table==='categories')return ok(fields==='id'?f.categories[0]||null:f.categories);
   if(table==='communities')return ok(f.groups.find(row=>Object.entries(filters).every(([k,v])=>row[k]===v))||null);
   if(table==='community_members')return ok(f.members.find(row=>Object.entries(filters).every(([k,v])=>row[k]===v))||null);
  }
  f.mutations.push({table,op,patch:{...patch},filters:{...filters}});
  if(table==='communities'&&op==='insert'){
   const row={...patch,id:patch.id||'synthetic-group-'+(f.groups.length+1)};
   if(f.groups.some(g=>g.id===row.id))return {data:null,error:{code:'23505'}};
   if(f.wrongGroup)return ok({...row,id:other,creator_id:other});
   f.groups.push(row);
   if(f.lostGroupResponse)return {data:null,error:{code:'XX000'}};
   return ok(row);
  }
  if(table==='communities'&&op==='delete'){f.groups=f.groups.filter(row=>!Object.entries(filters).every(([k,v])=>row[k]===v));return ok(null);}
  if(table==='community_members'&&(op==='insert'||op==='upsert')){
   if(f.membershipError)return {data:null,error:{code:'XX000'}};
   if(!f.missingMembership&&!f.members.some(row=>row.community_id===patch.community_id&&row.user_id===patch.user_id))f.members.push({id:'synthetic-membership',...patch});
   return f.lostMembershipResponse?{data:null,error:{code:'XX000'}}:ok(null);
  }
  throw Error('Unexpected synthetic query '+table);
 };
 const q:any={select:(v:string)=>{fields=v;return q;},eq:(k:string,v:unknown)=>{filters[k]=v;return q;},or:()=>q,insert:(v:Record<string,unknown>)=>{op='insert';patch=v;return q;},upsert:(v:Record<string,unknown>)=>{op='upsert';patch=v;return q;},delete:()=>{op='delete';return q;},single:async()=>exec(true),maybeSingle:async()=>exec(true),then:(ok:any,bad:any)=>Promise.resolve().then(()=>exec()).then(ok,bad)};return q;
 }};}
vi.mock('@/lib/supabase/server',()=>({createClient:async()=>client(false)}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:client(true)}));
const {createCommunityAction}=await import('@/app/communities/actions');
const create=createCommunityAction as unknown as (input:Record<string,unknown>)=>Promise<{success:boolean;slug?:string;error?:string}>;
const derivedId=uuidv5(JSON.stringify(['engelsizforum-community-create',actor,requestId]),uuidv5.URL);
const request=()=>({name:'Synthetic group',description:'Synthetic community description',categoryId:category,expectedUserId:actor,requestId});
describe('community creation stable request, actor and exact creator membership',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.user=actor;f.profile={id:actor,account_status:'active'};f.categories=[{id:category,parent_id:null,is_private:false}];f.groups=[];f.members=[];f.mutations=[];f.serviceReads=[];f.membershipError=false;f.missingMembership=false;f.wrongGroup=false;f.errorTable='';f.lostGroupResponse=false;f.lostMembershipResponse=false;});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale actor before service reads or writes',async()=>{expect((await create({...request(),expectedUserId:other})).success).toBe(false);expect(f.serviceReads).toHaveLength(0);expect(f.mutations).toHaveLength(0);});
 it('rejects public child of private category before writing',async()=>{f.categories[0].parent_id=parent;f.categories.push({id:parent,parent_id:null,is_private:true});expect((await create(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('does not create membership for a mismatched returned group',async()=>{f.wrongGroup=true;expect((await create(request())).success).toBe(false);expect(f.mutations.filter(m=>m.table==='community_members')).toHaveLength(0);});
 it('does not destructively compensate on uncertain membership failure',async()=>{f.membershipError=true;expect((await create(request())).success).toBe(false);expect(f.mutations.some(m=>m.op==='delete')).toBe(false);});
 it('does not report success for silently absent creator membership',async()=>{f.missingMembership=true;expect((await create(request())).success).toBe(false);});
 it('retries same creation intent without duplicate group insert or membership',async()=>{expect((await create(request())).success).toBe(true);expect((await create(request())).success).toBe(true);expect(f.mutations.filter(m=>m.table==='communities'&&m.op==='insert')).toHaveLength(1);expect(f.members).toHaveLength(1);});
 it('persists exact normalized group and existing creator admin role',async()=>{const result=await create({...request(),name:' Synthetic group ',description:' Synthetic community description '});expect(result).toEqual({success:true,slug:'synthetic-group-'+derivedId.replace(/-/g,'')});expect(f.groups).toEqual([{id:derivedId,name:'Synthetic group',description:'Synthetic community description',slug:result.slug,category_id:category,creator_id:actor,is_private:false}]);expect(f.members).toEqual([{id:'synthetic-membership',community_id:derivedId,user_id:actor,role:'admin'}]);expect(derivedId).not.toBe(requestId);});
 it('recovers same partial group after creator membership failure without deletion or duplicate group',async()=>{f.membershipError=true;expect((await create(request())).success).toBe(false);expect(f.groups).toHaveLength(1);expect(f.members).toHaveLength(0);f.membershipError=false;expect((await create(request())).success).toBe(true);expect(f.groups).toHaveLength(1);expect(f.members).toHaveLength(1);expect(f.mutations.filter(m=>m.table==='communities'&&m.op==='insert')).toHaveLength(1);expect(f.mutations.some(m=>m.op==='delete')).toBe(false);});
 it('recognizes persisted group after ambiguous returned insert error only through exact readback',async()=>{f.lostGroupResponse=true;expect((await create(request())).success).toBe(true);expect((await create(request())).success).toBe(true);expect(f.groups).toHaveLength(1);expect(f.members).toHaveLength(1);});
 it('recognizes persisted membership after ambiguous response only through exact readback',async()=>{f.lostMembershipResponse=true;expect((await create(request())).success).toBe(true);expect(f.members).toHaveLength(1);});
 it('rejects same request id with changed draft or other owner without writing',async()=>{expect((await create(request())).success).toBe(true);const count=f.mutations.length;expect((await create({...request(),name:'Different draft'})).success).toBe(false);f.groups[0].creator_id=other;expect((await create(request())).success).toBe(false);expect(f.mutations).toHaveLength(count);});
 it('does not republish a private existing group or elevate an existing non-admin membership',async()=>{expect((await create(request())).success).toBe(true);const count=f.mutations.length;f.groups[0].is_private=true;expect((await create(request())).success).toBe(false);f.groups[0].is_private=false;f.members[0].role='member';expect((await create(request())).success).toBe(false);expect(f.mutations).toHaveLength(count);expect(f.members[0].role).toBe('member');f.members[0].role='admin';f.members[0].id=undefined;expect((await create(request())).success).toBe(false);expect(f.mutations).toHaveLength(count);});
 it('rejects unknown/missing ancestry and inactive profile; permits explicit legacy null',async()=>{f.categories[0].parent_id=parent;expect((await create(request())).success).toBe(false);f.categories.push({id:parent,parent_id:null});expect((await create(request())).success).toBe(false);f.categories[1].is_private=null;f.profile!.account_status='suspended';expect((await create(request())).success).toBe(false);f.profile!.account_status=null;expect((await create(request())).success).toBe(true);expect(f.mutations.filter(m=>m.table==='communities')).toHaveLength(1);});
 it.each(['profiles','categories','communities','community_members'])('fails closed on %s read error',async(table)=>{f.errorTable=table;expect((await create(request())).success).toBe(false);expect(f.mutations.some(m=>m.op==='delete')).toBe(false);if(table!=='community_members')expect(f.mutations).toHaveLength(0);else expect(f.mutations.filter(m=>m.table==='community_members')).toHaveLength(0);});
 it('rejects invalid request id, old missing actor, invalid length, guest and Preview',async()=>{expect((await create({...request(),requestId:'invalid'})).success).toBe(false);expect((await create({...request(),expectedUserId:undefined})).success).toBe(false);expect((await create({...request(),name:'x'})).success).toBe(false);f.user=null;expect((await create(request())).success).toBe(false);f.user=actor;vi.stubEnv('VERCEL_ENV','preview');expect((await create(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);expect(f.serviceReads).toHaveLength(0);});
});
