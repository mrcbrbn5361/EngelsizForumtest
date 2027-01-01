import {NextRequest,NextResponse} from 'next/server';
import {generateContentOnce} from '@/lib/gemini';
import {isCopilotEnabled} from '@/lib/ai-copilot-config';
import {createClient} from '@/lib/supabase/server';
import {validId} from '@/lib/public-discussion-discovery';
import {checkLimits,createRateLimiter,tooManyRequests} from '@/lib/rate-limit';
import type {SupabaseClient} from '@supabase/supabase-js';

const headers={'Cache-Control':'private, no-store'};
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const perMinute=createRateLimiter({limit:8,windowMs:60_000});
const perHour=createRateLimiter({limit:40,windowMs:60*60_000});
const inFlight=new Set<string>();
const MAX_MESSAGE_CHARS=2000,MAX_HISTORY=10,MAX_BODY_BYTES=128*1024;
async function verifiedActor(db:SupabaseClient,id:string){
 try{
  const {data,error}=await db.auth.getUser();
  if(error||!data.user)return 401;
  if(data.user.id!==id)return 403;
  const {data:profile,error:profileError}=await db.from('profiles').select('id,role,account_status,is_bot').eq('id',id).maybeSingle();
  return !profileError&&profile?.id===id&&(profile.account_status==='active'||profile.account_status===null)&&
   (profile.is_bot===false||profile.is_bot===null)&&['user','admin','moderator'].includes(profile.role)?200:403;
 }catch{return 403;}
}
async function bodyWithinLimit(req:NextRequest){
 const size=req.headers.get('content-length');
 if(size&&(!/^\d+$/.test(size)||Number(size)>MAX_BODY_BYTES))return null;
 const reader=req.body?.getReader();if(!reader)return null;
 const decoder=new TextDecoder('utf-8',{fatal:true});let total=0,text='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY_BYTES){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();return JSON.parse(text);}
 catch{return null;}finally{reader.releaseLock();}
}
export async function POST(req:NextRequest){
 if(process.env.VERCEL_ENV==='preview')return json({error:'preview_read_only'},403);
 if(!isCopilotEnabled())return json({error:'assistant_disabled'},503);
 const body=await bodyWithinLimit(req);
 if(!body||typeof body!=='object'||Array.isArray(body)||body.consent!==true||!validId(body.expectedUserId)||
  typeof body.message!=='string'||!body.message.trim()||body.message.length>MAX_MESSAGE_CHARS)return json({error:'invalid_request'},400);
 const {expectedUserId:id,message,history,locale}=body;
 if(history!==undefined&&!Array.isArray(history))return json({error:'invalid_request'},400);
 const turns=[];
 for(const h of (history||[]).slice(-MAX_HISTORY)){
  if(!h||typeof h!=='object'||!['user','ai','model'].includes(h.role))return json({error:'invalid_request'},400);
  const content=h.text??h.content;
  if(typeof content!=='string'||!content.trim())return json({error:'invalid_request'},400);
  turns.push({role:h.role==='user'?'user':'model',parts:[{text:content.slice(0,MAX_MESSAGE_CHARS)}]});
 }
 let acquired=false;
 try{
  const db=await createClient();const status=await verifiedActor(db,id);
  if(status!==200)return json({error:status===401?'sign_in_required':'account_unavailable'},status);
  const refused=checkLimits(id,[perMinute,perHour]);
  if(refused){const res=tooManyRequests(refused.retryAfterSeconds);res.headers.set('Cache-Control','private, no-store');return res;}
  if(inFlight.has(id)||inFlight.size>=100)return json({error:'assistant_busy'},429);
  inFlight.add(id);acquired=true;
  if(!isCopilotEnabled())return json({error:'assistant_disabled'},503);
  const language=locale==='en'?'English':'Turkish';
  const result=await generateContentOnce({contents:[...turns,{role:'user',parts:[{text:message}]}],config:{
   systemInstruction:'You are EngelsizForum’s accessibility and community guide. Answer in '+language+'. Provide respectful general information about accessibility, assistive technologies and disability rights. Do not request personal or health data, invent facts, or present answers as official or professional determinations. Clearly acknowledge uncertainty.',
   maxOutputTokens:2048,
  }});
  if(await verifiedActor(db,id)!==200)return json({error:'account_unavailable'},403);
  if(typeof result?.text!=='string'||!result.text.trim())return json({error:'assistant_unavailable'},500);
  return json({text:result.text});
 }catch{return json({error:'assistant_unavailable'},500);}
 finally{if(acquired)inFlight.delete(id);}
}
