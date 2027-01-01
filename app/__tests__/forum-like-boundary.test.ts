import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const actor='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',topic='00000000-0000-4000-8000-000000000003',category='00000000-0000-4000-8000-000000000004',reaction='00000000-0000-4000-8000-000000000005';
const f=vi.hoisted(()=>({user:null as string|null,profile:null as Record<string,unknown>|null,topic:null as Record<string,unknown>|null,categories:[] as Record<string,unknown>[],community:null as Record<string,unknown>|null,rows:[] as Record<string,unknown>[],mutations:[] as {op:string;filters:Record<string,unknown>;patch:Record<string,unknown>}[],errorTable:'',ignoreMutation:false,wrongRow:false,duplicateOnInsert:false}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{throw Error('Unexpected privileged reaction access')}}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:async()=>({data:{user:f.user?{id:f.user}:null},error:null})},from:(table:string)=>{
 let op='read',filters:Record<string,unknown>={},patch:Record<string,unknown>={};
 const exec=()=>{
  const ok=(data:unknown)=>({data,error:null});
  if(op==='read'){
   if(f.errorTable===table)return {data:null,error:{code:'XX000'}};
   if(table==='profiles')return ok(f.profile);
   if(table==='topics')return ok(f.topic);
   if(table==='categories')return ok(f.categories);
   if(table==='communities')return ok(f.community);
   if(table==='reactions')return ok(f.wrongRow?{id:reaction,user_id:other,topic_id:topic,reaction_type:'like'}:f.rows.find(row=>Object.entries(filters).every(([k,v])=>row[k]===v))||null);
  }
  if(table!=='reactions')throw Error('Unexpected mutation '+table);
  f.mutations.push({op,filters,patch});
  if(f.ignoreMutation)return ok(null);
  if(op==='insert'){if(f.duplicateOnInsert){f.rows.push({...patch,id:reaction});return {data:null,error:{code:'23505'}};}f.rows.push(patch);return ok(patch);}
  const removed=f.rows.find(row=>Object.entries(filters).every(([k,v])=>row[k]===v));
  f.rows=f.rows.filter(row=>row!==removed);return ok(removed||null);
 };
 const q:any={select:()=>q,eq:(k:string,v:unknown)=>{filters[k]=v;return q;},insert:(v:Record<string,unknown>)=>{op='insert';patch=v;return q;},delete:()=>{op='delete';return q;},maybeSingle:async()=>exec(),then:(ok:any,bad:any)=>Promise.resolve().then(exec).then(ok,bad)};return q;
}})}));
const actions=await import('@/app/actions');
const like=actions.toggleReactionAction as unknown as (id:string,expected:string,desired:boolean)=>Promise<{success:boolean;reacted?:boolean;changed?:boolean;eventId?:string}>;
describe('forum topic like expected actor and explicit state boundary',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.user=actor;f.profile={id:actor,account_status:'active'};f.topic={id:topic,category_id:category,community_id:null};f.categories=[{id:category,parent_id:null,is_private:false}];f.community=null;f.rows=[];f.mutations=[];f.errorTable='';f.ignoreMutation=false;f.wrongRow=false;f.duplicateOnInsert=false;});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale actor before writing reaction',async()=>{expect((await like(topic,other,true)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('does not invert explicit repeated like request',async()=>{f.rows=[{id:reaction,user_id:actor,topic_id:topic,reaction_type:'like'}];expect(await like(topic,actor,true)).toMatchObject({success:true,reacted:true});expect(f.mutations).toHaveLength(0);});
 it('fails closed on unknown reaction read error',async()=>{f.errorTable='reactions';expect((await like(topic,actor,true)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects a mismatched existing reaction owner',async()=>{f.wrongRow=true;expect((await like(topic,actor,false)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('does not claim like success if insertion silently does nothing',async()=>{f.ignoreMutation=true;expect((await like(topic,actor,true)).success).toBe(false);});
 it('reads verified exact like state and excludes different reaction type',async()=>{f.rows=[{id:reaction,user_id:actor,topic_id:topic,reaction_type:'other'}];expect(await actions.getTopicReactionStateAction(topic,actor)).toEqual({success:true,reacted:false});f.rows[0].reaction_type='like';expect(await actions.getTopicReactionStateAction(topic,actor)).toEqual({success:true,reacted:true});expect(f.mutations).toHaveLength(0);});
 it('writes canonical reaction_type like and returns event only for new verified row',async()=>{const result=await like(topic,actor,true);expect(result).toMatchObject({success:true,reacted:true,changed:true,eventId:expect.any(String)});expect(f.rows[0]).toEqual({id:result.eventId,topic_id:topic,user_id:actor,reaction_type:'like'});expect(await like(topic,actor,true)).toEqual({success:true,reacted:true,changed:false,eventId:null});expect(f.mutations).toHaveLength(1);});
 it('deletes only exact owned like, and verifies absence',async()=>{f.rows=[{id:reaction,user_id:actor,topic_id:topic,reaction_type:'like'},{id:category,user_id:actor,topic_id:topic,reaction_type:'other'},{id:other,user_id:other,topic_id:topic,reaction_type:'like'}];expect(await like(topic,actor,false)).toEqual({success:true,reacted:false,changed:true,eventId:null});expect(f.mutations[0].filters).toEqual({id:reaction,user_id:actor,topic_id:topic,reaction_type:'like'});expect(f.rows).toHaveLength(2);expect(await like(topic,actor,false)).toMatchObject({success:true,changed:false});});
 it('does not acknowledge unlike if row remains',async()=>{f.rows=[{id:reaction,user_id:actor,topic_id:topic,reaction_type:'like'}];f.ignoreMutation=true;expect((await like(topic,actor,false)).success).toBe(false);});
 it('does not count or notify a concurrent duplicate insert',async()=>{f.duplicateOnInsert=true;expect(await like(topic,actor,true)).toEqual({success:true,reacted:true,changed:false,eventId:null});expect(f.rows).toHaveLength(1);});
 it('rejects current private or missing ancestry and private community',async()=>{f.categories[0].parent_id=other;expect((await like(topic,actor,true)).success).toBe(false);f.categories.push({id:other,parent_id:null,is_private:true});expect((await like(topic,actor,true)).success).toBe(false);f.categories[1].is_private=false;f.topic!.community_id=other;f.community={id:other,is_private:true};expect((await like(topic,actor,true)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('permits existing explicit legacy NULL account/privacy and public community',async()=>{f.profile!.account_status=null;f.categories[0].is_private=null;f.topic!.community_id=other;f.community={id:other,is_private:false};expect((await like(topic,actor,true)).success).toBe(true);});
 it('rejects inactive or mismatched account and invalid state',async()=>{f.profile!.account_status='suspended';expect((await like(topic,actor,true)).success).toBe(false);f.profile!.account_status='active';f.profile!.id=other;expect((await like(topic,actor,true)).success).toBe(false);expect((await like(topic,actor,undefined as any)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it.each(['profiles','topics','categories','reactions'])('fails closed on %s lookup error',async(table)=>{f.errorTable=table;expect((await like(topic,actor,true)).success).toBe(false);expect((await actions.getTopicReactionStateAction(topic,actor)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('preserves verified preview reads but no writes; anonymous or stale read fails',async()=>{vi.stubEnv('VERCEL_ENV','preview');expect((await actions.getTopicReactionStateAction(topic,actor)).success).toBe(true);expect((await like(topic,actor,true)).success).toBe(false);expect((await actions.getTopicReactionStateAction(topic,other)).success).toBe(false);f.user=null;expect((await actions.getTopicReactionStateAction(topic,actor)).success).toBe(false);expect(f.mutations).toHaveLength(0);});
});
