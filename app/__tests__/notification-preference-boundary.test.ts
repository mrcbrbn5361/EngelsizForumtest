import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const f=vi.hoisted(()=>({pref:{data:{id:'recipient',notification_prefs:null} as Record<string,unknown>|null,error:null as {code:string}|null},throwPref:false,notifications:[] as Record<string,unknown>[],messages:[] as Record<string,unknown>[],follows:[] as Record<string,unknown>[],lookups:[] as Record<string,unknown>[]}));
const actor='00000000-0000-4000-8000-000000000001',recipient='00000000-0000-4000-8000-000000000002',conv='00000000-0000-4000-8000-000000000006',topic='00000000-0000-4000-8000-000000000003',event='00000000-0000-4000-8000-000000000004',category='00000000-0000-4000-8000-000000000005';
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:async()=>({data:{user:{id:actor}},error:null})},from:query})}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>({from:query})}));
function query(table:string){
 let fields='',op='read',others=false,filters:Record<string,unknown>={},patch:Record<string,unknown>={};
 const execute=()=>{
  const ok=(data:unknown)=>({data,error:null});
  if(table==='profiles'){
   if(fields.includes('notification_prefs')){f.lookups.push(filters);if(f.throwPref)throw Error('Synthetic preference read failure');return f.pref;}
   return ok({id:actor,username:'Synthetic sender',role:'user',account_status:'active'});
  }
  if(table==='topics')return ok({id:topic,title:'Synthetic topic',author_id:recipient,category_id:category,community_id:null,is_locked:false});
  if(table==='categories')return ok([{id:category,parent_id:null,is_private:false}]);
  if(table==='reactions')return ok({id:event,topic_id:topic,user_id:actor,reaction_type:'like'});
  if(table==='comments')return ok({id:event,topic_id:topic,author_id:actor,visibility:'public'});
  if(table==='conversations')return ok({id:conv});
  if(table==='conversation_members')return ok(others?[{conversation_id:conv,user_id:recipient}]:{conversation_id:conv,user_id:actor});
  if(table==='messages'){if(op==='insert'){f.messages.push(patch);return ok(patch);}return ok(f.messages.find(row=>Object.entries(filters).every(([k,v])=>row[k]===v))||null);}
  if(table==='follows'){
   if(op==='insert'){f.follows.push(patch);return ok(patch);}
   return ok(f.follows.find(row=>Object.entries(filters).every(([k,v])=>row[k]===v))||null);
  }
  if(table==='notifications'&&op==='insert'){f.notifications.push(patch);return ok(null);}
  throw Error('Unexpected synthetic query '+table);
 };
 const q:any={select:(value:string)=>{fields=value;return q;},eq:(key:string,value:unknown)=>{filters[key]=value;return q;},neq:()=>{others=true;return q;},insert:(value:Record<string,unknown>)=>{op='insert';patch=value;return q;},update:()=>q,maybeSingle:async()=>execute(),then:(ok:any,bad:any)=>Promise.resolve().then(execute).then(ok,bad)};
 return q;
}
const {createNotificationAction,sendMessageAction,toggleFollowAction}=await import('@/app/actions');
const events=[
 ['like',()=>createNotificationAction({type:'like',topicId:topic,eventId:event,expectedUserId:actor})],
 ['comment',()=>createNotificationAction({type:'comment',topicId:topic,eventId:event,expectedUserId:actor})],
 ['message',()=>sendMessageAction({conversationId:conv,expectedUserId:actor,content:'Synthetic text',messageId:'00000000-0000-4000-8000-000000000007'})],
 ['follow',()=>toggleFollowAction(recipient,actor,true)]
] as const;
describe('optional notification delivery requires a verified recipient preference read',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.pref={data:{id:recipient,notification_prefs:null},error:null};f.throwPref=false;f.notifications=[];f.messages=[];f.follows=[];f.lookups=[];});
 afterEach(()=>vi.unstubAllEnvs());
 it.each(events)('%s skips optional notification on returned preference lookup error',async(_type,perform)=>{f.pref={data:null,error:{code:'XX000'}};expect((await perform()).success).toBe(true);expect(f.notifications).toHaveLength(0);});
 it.each(events)('%s skips optional notification on thrown lookup error',async(_type,perform)=>{f.throwPref=true;expect((await perform()).success).toBe(true);expect(f.notifications).toHaveLength(0);});
 it.each(events)('%s skips optional notification for missing recipient row',async(_type,perform)=>{f.pref={data:null,error:null};expect((await perform()).success).toBe(true);expect(f.notifications).toHaveLength(0);});
 it.each(events)('%s skips optional notification for mismatched recipient row',async(_type,perform)=>{f.pref={data:{id:'wrong-recipient',notification_prefs:null},error:null};expect((await perform()).success).toBe(true);expect(f.notifications).toHaveLength(0);});
 it.each(events)('%s skips optional notification for missing preference field',async(_type,perform)=>{f.pref={data:{id:recipient},error:null};expect((await perform()).success).toBe(true);expect(f.notifications).toHaveLength(0);});
 it.each(events)('%s respects explicit opt-out',async(type,perform)=>{f.pref={data:{id:recipient,notification_prefs:{types:{[type]:false}}},error:null};expect((await perform()).success).toBe(true);expect(f.notifications).toHaveLength(0);expect(f.lookups).toEqual([{id:recipient}]);});
 it.each(events)('%s preserves verified explicit opt-in',async(type,perform)=>{f.pref={data:{id:recipient,notification_prefs:{types:{[type]:true}}},error:null};expect((await perform()).success).toBe(true);expect(f.notifications).toHaveLength(1);expect(f.notifications[0]).toMatchObject({user_id:recipient,sender_id:actor,type});});
 it.each(events)('%s preserves verified legacy null defaults',async(type,perform)=>{expect((await perform()).success).toBe(true);expect(f.notifications).toHaveLength(1);expect(f.notifications[0]).toMatchObject({user_id:recipient,sender_id:actor,type});});
 it('keeps actual text send and follow state persisted even when optional preference lookup fails',async()=>{f.pref={data:null,error:{code:'XX000'}};expect((await events[2][1]()).success).toBe(true);expect((await events[3][1]()).success).toBe(true);expect(f.messages).toHaveLength(1);expect(f.follows).toHaveLength(1);expect(f.notifications).toHaveLength(0);});
});
