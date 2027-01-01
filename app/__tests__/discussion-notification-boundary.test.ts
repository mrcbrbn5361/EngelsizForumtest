import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const actor='00000000-0000-4000-8000-000000000001',recipient='00000000-0000-4000-8000-000000000002',topicId='00000000-0000-4000-8000-000000000003',eventId='00000000-0000-4000-8000-000000000004',categoryId='00000000-0000-4000-8000-000000000005';
const f=vi.hoisted(()=>({user:null as string|null,service:0,topic:null as Record<string,unknown>|null,event:null as Record<string,unknown>|null,profile:null as Record<string,unknown>|null,categories:[] as Record<string,unknown>[],group:null as Record<string,unknown>|null,pref:null as Record<string,unknown>|null,notifications:[] as Record<string,unknown>[],errorTable:'',authError:false,dbReads:[] as string[]}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
function client(privileged:boolean){
 return {auth:{getUser:async()=>({data:{user:f.user?{id:f.user}:null},error:f.authError?{message:'Synthetic auth failure'}:null})},from:(table:string)=>{
 let fields='',op='read',filters:Record<string,unknown>={},patch:Record<string,unknown>={};
 const execute=()=>{
  const ok=(data:unknown)=>({data,error:null});
  f.dbReads.push((privileged?'service:':'viewer:')+table);
  if(f.errorTable===table)return {data:null,error:{code:'XX000'}};
  if(table==='profiles')return ok(fields.includes('notification_prefs')?f.pref:f.profile);
  if(table==='topics')return ok(f.topic);
  if(table==='categories')return ok(f.categories);
  if(table==='communities')return ok(f.group);
  if(table==='reactions'||table==='comments')return ok(f.event);
  if(table==='notifications'&&op==='insert'){
   if(f.notifications.some(n=>n.id===patch.id))return {data:null,error:{code:'23505'}};
   f.notifications.push(patch);return ok(null);
  }
  throw Error('Unexpected synthetic table: '+table);
 };
 const q:any={select:(value:string)=>{fields=value;return q;},eq:(key:string,value:unknown)=>{filters[key]=value;return q;},insert:(value:Record<string,unknown>)=>{op='insert';patch=value;return q;},maybeSingle:async()=>execute(),then:(ok:any,bad:any)=>Promise.resolve().then(execute).then(ok,bad)};
 return q;
 }};
}
vi.mock('@supabase/ssr',()=>({createServerClient:()=>client(false)}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{f.service++;return client(true)}}));
const {createNotificationAction}=await import('@/app/actions');
const notify=createNotificationAction as unknown as (input:Record<string,unknown>)=>Promise<{success:boolean;skipped?:boolean}>;
const payload=(type='like')=>({type,topicId,eventId,expectedUserId:actor});
describe('discussion notification must match a real actor-owned visible event',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.user=actor;f.service=0;f.topic={id:topicId,title:'Synthetic topic',author_id:recipient,category_id:categoryId,community_id:null,is_locked:false};f.event={id:eventId,topic_id:topicId,user_id:actor,reaction_type:'like'};f.profile={id:actor,username:'Synthetic actor',account_status:'active',role:'user'};f.categories=[{id:categoryId,parent_id:null,is_private:false}];f.group=null;f.pref={id:recipient,notification_prefs:null};f.notifications=[];f.errorTable='';f.authError=false;f.dbReads=[];});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects a fabricated event before service access',async()=>{f.event=null;expect((await notify(payload())).success).toBe(false);expect(f.service).toBe(0);expect(f.notifications).toHaveLength(0);});
 it('rejects event belonging to another actor',async()=>{f.event!.user_id=recipient;expect((await notify(payload())).success).toBe(false);expect(f.service).toBe(0);});
 it('rejects private category even if underlying RLS returns the topic',async()=>{f.categories[0].is_private=true;expect((await notify(payload())).success).toBe(false);expect(f.service).toBe(0);});
 it('rejects stale UI identity',async()=>{expect((await notify({...payload(),expectedUserId:recipient})).success).toBe(false);expect(f.service).toBe(0);});
 it('does not insert a second notification for an identical persisted event',async()=>{expect((await notify(payload())).success).toBe(true);expect((await notify(payload())).success).toBe(true);expect(f.notifications).toHaveLength(1);});
 it('supports a verified own public comment and correct recipient/link',async()=>{f.event={id:eventId,topic_id:topicId,author_id:actor,visibility:'public'};expect(await notify(payload('comment'))).toMatchObject({success:true});expect(f.notifications[0]).toMatchObject({user_id:recipient,sender_id:actor,type:'comment',data:{link:'/discussions/'+topicId}});expect(f.dbReads.filter(r=>r.startsWith('service:'))).toEqual(['service:profiles','service:notifications']);});
 it.each(['topics','categories','profiles','reactions'])('rejects verified actor/resource lookup error in %s before service access',async(table)=>{f.errorTable=table;expect((await notify(payload())).success).toBe(false);expect(f.service).toBe(0);});
 it('rejects a wrong resource relation and non-like reaction',async()=>{f.event!.topic_id=recipient;expect((await notify(payload())).success).toBe(false);f.event!.topic_id=topicId;f.event!.reaction_type='dislike';expect((await notify(payload())).success).toBe(false);expect(f.service).toBe(0);});
 it('rejects missing/private parent or private community',async()=>{f.categories[0].parent_id=recipient;expect((await notify(payload())).success).toBe(false);f.categories.push({id:recipient,parent_id:null,is_private:true});expect((await notify(payload())).success).toBe(false);f.categories[1].is_private=false;f.topic!.community_id=recipient;f.group={id:recipient,is_private:true};expect((await notify(payload())).success).toBe(false);expect(f.service).toBe(0);});
 it('preserves legacy public NULL category and public community',async()=>{f.categories[0].is_private=null;f.topic!.community_id=recipient;f.group={id:recipient,is_private:false};expect((await notify(payload())).success).toBe(true);expect(f.notifications).toHaveLength(1);});
 it('rejects suspended account and auth errors even when event exists',async()=>{f.profile!.account_status='suspended';expect((await notify(payload())).success).toBe(false);f.profile!.account_status='active';f.authError=true;expect((await notify(payload())).success).toBe(false);expect(f.service).toBe(0);});
 it('rejects unverified comment visibility or wrong author',async()=>{f.event={id:eventId,topic_id:topicId,author_id:actor,visibility:'private'};expect((await notify(payload('comment'))).success).toBe(false);f.event.visibility='public';f.event.author_id=recipient;expect((await notify(payload('comment'))).success).toBe(false);expect(f.service).toBe(0);});
 it('keeps existing locked-topic active staff exception but not ordinary reply notification',async()=>{f.topic!.is_locked=true;f.event={id:eventId,topic_id:topicId,author_id:actor,visibility:null};expect((await notify(payload('comment'))).success).toBe(false);f.profile!.role='moderator';expect((await notify(payload('comment'))).success).toBe(true);expect(f.notifications).toHaveLength(1);f.topic!.is_locked=undefined;expect((await notify(payload('comment'))).success).toBe(false);});
 it('skips own-topic notification without creating service client',async()=>{f.topic!.author_id=actor;expect(await notify(payload())).toMatchObject({success:true,skipped:true});expect(f.service).toBe(0);});
 it('does not notify if recipient opted out or preference is unverified',async()=>{f.pref={id:recipient,notification_prefs:{types:{like:false}}};expect(await notify(payload())).toMatchObject({success:true,skipped:true});f.pref=null;expect(await notify(payload())).toMatchObject({success:true,skipped:true});expect(f.notifications).toHaveLength(0);});
 it('uses distinct deterministic keys across different events',async()=>{expect((await notify(payload())).success).toBe(true);const otherEvent=categoryId;f.event!.id=otherEvent;expect((await notify({...payload(),eventId:otherEvent})).success).toBe(true);expect(f.notifications).toHaveLength(2);expect(f.notifications[0].id).not.toBe(f.notifications[1].id);});
 it('rejects old/malformed payload and preview before queries',async()=>{expect((await notify({type:'like',topicId})).success).toBe(false);expect((await notify({...payload(),eventId:'invalid'})).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await notify(payload())).success).toBe(false);expect(f.dbReads).toHaveLength(0);});
});
