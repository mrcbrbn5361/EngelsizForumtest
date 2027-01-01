import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const f=vi.hoisted(()=>({user:'actor',service:0,rows:[] as Record<string,unknown>[],mutations:[] as {op:string;filters:Record<string,unknown>}[],lookupError:null as {code:string}|null,notifications:0,legacy:false,ignoreMutation:false,mutationError:null as {code:string}|null,wrongRow:false}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:async()=>({data:{user:{id:f.user}},error:null})}})}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{f.service++;return {from:(table:string)=>{
 let filters:Record<string,unknown>={},op='read',patch:Record<string,unknown>={};
 let q:any;
 const execute=()=>{
  if(table==='profiles') return {data:{id:filters.id,username:'Synthetic',notification_prefs:null},error:null};
  if(table==='notifications'){f.notifications++;return {data:null,error:null};}
  if(op==='read')return {data:f.wrongRow?{id:'wrong',follower_id:'other',following_id:'target'}:f.rows.find(row=>Object.entries(filters).every(([k,v])=>row[k]===v))||null,error:f.legacy&&('follower_id' in filters)?{code:'42703'}:f.lookupError};
  f.mutations.push({op,filters:{...filters}});
  if(f.mutationError)return {data:null,error:f.mutationError};
  if(f.ignoreMutation)return {data:null,error:null};
  if(op==='insert'){f.rows.push(patch);return {data:patch,error:null};}
  const removed=f.rows.filter(row=>Object.entries(filters).every(([k,v])=>row[k]===v));
  f.rows=f.rows.filter(row=>!removed.includes(row));
  return {data:removed[0]||null,error:null};
 };
 q={select:()=>q,eq:(key:string,value:unknown)=>{filters[key]=value;return q;},insert:(value:Record<string,unknown>)=>{op='insert';patch=value;return q;},delete:()=>{op='delete';return q;},maybeSingle:async()=>execute(),then:(ok:any,bad:any)=>Promise.resolve(execute()).then(ok,bad)};
 return q;
}};}}));
const {toggleFollowAction}=await import('@/app/actions');
const follow=toggleFollowAction as unknown as (target:string,expected:string,desired:boolean)=>Promise<{success:boolean;following?:boolean}>;
describe('follow state boundary',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.user='actor';f.service=0;f.rows=[];f.mutations=[];f.lookupError=null;f.notifications=0;f.legacy=false;f.ignoreMutation=false;f.mutationError=null;f.wrongRow=false;});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale UI account before creating privileged client',async()=>{expect((await follow('target','previous',true)).success).toBe(false);expect(f.service).toBe(0);});
 it('cannot turn an explicit repeat follow into an unfollow',async()=>{f.rows=[{id:'row',follower_id:'actor',following_id:'target'}];expect(await follow('target','actor',true)).toEqual({success:true,following:true});expect(f.mutations).toEqual([]);});
 it('fails closed when the relationship lookup errors',async()=>{f.lookupError={code:'XX000'};expect((await follow('target','actor',true)).success).toBe(false);expect(f.mutations).toEqual([]);});
 it('sets follow state and sends only one notification on verified insertion',async()=>{expect(await follow('target','actor',true)).toEqual({success:true,following:true});expect(f.rows[0]).toMatchObject({follower_id:'actor',following_id:'target'});expect(f.notifications).toBe(1);await follow('target','actor',true);expect(f.notifications).toBe(1);expect(f.mutations).toHaveLength(1);});
 it('unfollows only the exact relationship pair, retaining other rows and repeated intent',async()=>{f.rows=[{id:'row',follower_id:'actor',following_id:'target'},{id:'other',follower_id:'other',following_id:'target'}];expect(await follow('target','actor',false)).toEqual({success:true,following:false});expect(f.mutations).toEqual([{op:'delete',filters:{id:'row',follower_id:'actor',following_id:'target'}}]);expect(f.rows).toEqual([{id:'other',follower_id:'other',following_id:'target'}]);expect(await follow('target','actor',false)).toEqual({success:true,following:false});expect(f.mutations).toHaveLength(1);});
 it('preserves known legacy relationship column fallback',async()=>{f.legacy=true;expect(await follow('target','actor',true)).toEqual({success:true,following:true});expect(f.rows[0]).toMatchObject({user_id:'actor',target_id:'target'});expect(await follow('target','actor',false)).toEqual({success:true,following:false});expect(f.mutations[1].filters).toMatchObject({user_id:'actor',target_id:'target'});});
 it('rejects a wrong returned relationship before service mutation',async()=>{f.wrongRow=true;expect((await follow('target','actor',false)).success).toBe(false);expect(f.mutations).toEqual([]);});
 it('does not claim follow or send notifications if the mutation silently does nothing',async()=>{f.ignoreMutation=true;expect((await follow('target','actor',true)).success).toBe(false);expect(f.notifications).toBe(0);});
 it('does not claim unfollow if row remains after delete',async()=>{f.rows=[{id:'row',follower_id:'actor',following_id:'target'}];f.ignoreMutation=true;expect((await follow('target','actor',false)).success).toBe(false);});
 it('does not treat duplicate error as success without verifying relationship',async()=>{f.mutationError={code:'23505'};expect((await follow('target','actor',true)).success).toBe(false);expect(f.notifications).toBe(0);});
 it('rejects self follow, invalid desired state and preview before any service operation',async()=>{expect((await follow('actor','actor',true)).success).toBe(false);expect((await follow('target','actor',undefined as any)).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await follow('target','actor',true)).success).toBe(false);expect(f.service).toBe(0);});
});
