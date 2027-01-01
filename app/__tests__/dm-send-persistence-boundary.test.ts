import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const actor='00000000-0000-4000-8000-000000000001',recipient='00000000-0000-4000-8000-000000000002',conv='00000000-0000-4000-8000-000000000003',messageId='00000000-0000-4000-8000-000000000004',other='00000000-0000-4000-8000-000000000005';
const f=vi.hoisted(()=>({user:null as string|null,conv:null as Record<string,unknown>|null,member:null as Record<string,unknown>|null,memberError:false,otherMembers:[] as Record<string,unknown>[],rows:[] as Record<string,unknown>[],insertMode:'normal',mutations:[] as {table:string;op:string;patch:Record<string,unknown>}[],notificationRows:[] as Record<string,unknown>[],errorTable:''}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:async()=>({data:{user:f.user?{id:f.user}:null},error:null})}})}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>({from:(table:string)=>{
 let op='read',fields='',filters:Record<string,unknown>={},patch:Record<string,unknown>={},others=false;
 const exec=()=>{
  const ok=(data:unknown)=>({data,error:null});
  if(op==='read'){
   if(f.errorTable===table)return {data:null,error:{code:'XX000'}};
   if(table==='conversations')return ok(f.conv);
   if(table==='conversation_members')return others?ok(f.otherMembers):{data:f.member,error:f.memberError?{code:'XX000'}:null};
   if(table==='messages')return ok(f.rows.find(row=>Object.entries(filters).every(([k,v])=>row[k]===v))||null);
   if(table==='profiles')return ok(fields.includes('notification_prefs')?{id:filters.id,notification_prefs:null}:{id:actor,username:'Synthetic sender'});
  }
  f.mutations.push({table,op,patch:{...patch}});
  if(table==='messages'&&op==='insert'){
   if(f.insertMode==='zero')return ok(null);
   if(f.insertMode==='wrong')return ok({...patch,sender_id:other});
   if(f.rows.some(row=>row.id===patch.id))return {data:null,error:{code:'23505',message:'Synthetic duplicate'}};
   const row={...patch,read_at:null};
   f.rows.push(row);
   if(f.insertMode==='lost')return {data:null,error:{code:'XX000',message:'Synthetic lost response'}};
   return ok(row);
  }
  if(table==='notifications'){f.notificationRows.push(patch);return ok(null);}
  if(table==='conversations')return ok(null);
  throw Error('Unexpected synthetic query '+table);
 };
 const q:any={select:(v:string)=>{fields=v;return q;},eq:(k:string,v:unknown)=>{filters[k]=v;return q;},neq:()=>{others=true;return q;},insert:(v:Record<string,unknown>)=>{op='insert';patch=v;return q;},update:(v:Record<string,unknown>)=>{op='update';patch=v;return q;},maybeSingle:async()=>exec(),then:(ok:any,bad:any)=>Promise.resolve().then(exec).then(ok,bad)};return q;
}})}));
const {sendMessageAction}=await import('@/app/actions');
const request=()=>({expectedUserId:actor,conversationId:conv,content:'Synthetic private text',messageId});
describe('text DM confirms exact persisted event before success and notifications',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.user=actor;f.conv={id:conv};f.member={conversation_id:conv,user_id:actor};f.memberError=false;f.otherMembers=[{conversation_id:conv,user_id:recipient}];f.rows=[];f.insertMode='normal';f.mutations=[];f.notificationRows=[];f.errorTable='';});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects membership response with data and error',async()=>{f.memberError=true;expect((await sendMessageAction(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects mismatching membership actor or conversation',async()=>{f.member!.user_id=other;expect((await sendMessageAction(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('does not report delivery or notify on zero insert row',async()=>{f.insertMode='zero';expect((await sendMessageAction(request())).success).toBe(false);expect(f.notificationRows).toHaveLength(0);});
 it('rejects mismatched returned message without persisted match',async()=>{f.insertMode='wrong';expect((await sendMessageAction(request())).success).toBe(false);expect(f.notificationRows).toHaveLength(0);});
 it('same persisted message ID and content succeeds without duplicate write/notification',async()=>{expect((await sendMessageAction(request())).success).toBe(true);expect((await sendMessageAction(request())).success).toBe(true);expect(f.mutations.filter(m=>m.table==='messages')).toHaveLength(1);expect(f.notificationRows).toHaveLength(1);});
 it('returns exact canonical text projection for authenticated member',async()=>{const out=await sendMessageAction(request());expect(out.success).toBe(true);expect(out.message).toMatchObject({id:messageId,conversation_id:conv,sender_id:actor,content:'Synthetic private text',created_at:expect.any(String),message_type:'text',is_voice_message:false});expect(f.notificationRows[0]).toMatchObject({user_id:recipient,sender_id:actor,type:'message'});});
 it('rejects mismatched conversation identity before any mutation',async()=>{f.conv={id:other};expect((await sendMessageAction(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects existing same id with different content without overwrite or notification',async()=>{f.rows=[{id:messageId,conversation_id:conv,sender_id:actor,content:'Different text',created_at:'2027-01-01T00:00:00Z'}];expect((await sendMessageAction(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('does not disclose a collision in another conversation or sender',async()=>{f.rows=[{id:messageId,conversation_id:other,sender_id:recipient,content:'Synthetic unrelated text',created_at:'2027-01-01T00:00:00Z'}];const out=await sendMessageAction(request());expect(out.success).toBe(false);expect(out).not.toHaveProperty('message');expect(f.notificationRows).toHaveLength(0);});
 it('recovers exact persisted event after ambiguous returned insert error without duplicate optional effects',async()=>{f.insertMode='lost';expect((await sendMessageAction(request())).success).toBe(true);expect((await sendMessageAction(request())).success).toBe(true);expect(f.rows).toHaveLength(1);expect(f.mutations.map(m=>m.table)).toEqual(['messages']);expect(f.notificationRows).toHaveLength(0);});
 it('only notifies exact verified other members and deduplicates recipient IDs',async()=>{f.otherMembers=[{conversation_id:conv,user_id:recipient},{conversation_id:conv,user_id:recipient},{conversation_id:other,user_id:other},{conversation_id:conv,user_id:actor},{conversation_id:conv,user_id:'invalid'}];expect((await sendMessageAction(request())).success).toBe(true);expect(f.notificationRows).toHaveLength(1);expect(f.notificationRows[0].user_id).toBe(recipient);});
 it.each(['conversations','conversation_members','messages'])('fails closed on %s lookup error',async(table)=>{f.errorTable=table;expect((await sendMessageAction(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('preserves stale account, malformed identifier, recorded audio and Preview blocking',async()=>{expect((await sendMessageAction({...request(),expectedUserId:recipient})).success).toBe(false);expect((await sendMessageAction({...request(),messageId:'invalid'})).success).toBe(false);expect((await sendMessageAction({...request(),messageType:'audio'})).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await sendMessageAction(request())).success).toBe(false);expect(f.mutations).toHaveLength(0);});
});
