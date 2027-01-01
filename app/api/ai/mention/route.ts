import {NextRequest,NextResponse} from 'next/server';
import type {SupabaseClient} from '@supabase/supabase-js';
import {v5 as uuidv5} from 'uuid';
import {generateContentOnce} from '@/lib/gemini';
import {getMentionConfig} from '@/lib/ai-mention-config';
import {getSupabaseServer} from '@/lib/supabase-server';
import {createClient} from '@/lib/supabase/server';
import {checkLimits,createRateLimiter,tooManyRequests} from '@/lib/rate-limit';
import {publicCategoryIds} from '@/lib/public-category-boundary';
import {validId,publicFlag} from '@/lib/public-discussion-discovery';
import {parseForumQuoteTree} from '@/lib/forum-quote-tree';
import {discussionPlainText} from '@/lib/discussion-preview';
import {containsRecordedAudioAttachment} from '@/lib/recorded-audio-disabled';
import {wantsNotification} from '@/lib/preferences';
import {revalidatePath} from 'next/cache';

const headers={'Cache-Control':'private, no-store'};
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const unavailable=()=>json({error:'EngelsizAI şu anda kullanılamıyor.'},503);
const unverified=()=>json({error:'Konu veya etiket doğrulanamadı.'},404);
const invalid=()=>json({error:'Eksik veya geçersiz parametreler.'},400);
const perMinute=createRateLimiter({limit:3,windowMs:60_000});
const perHour=createRateLimiter({limit:20,windowMs:60*60_000});
const inFlight=new Set<string>();
const MAX_PROMPT_CHARS=2000,MAX_REPLY_CHARS=4000;
const mention=/@engelsizai\b/i;
const isPublicComment=(flag:unknown)=>flag===null||flag==='public';
const COMMENT_FIELDS='id,topic_id,author_id,parent_comment_id,content,is_solution,created_at,visibility';

async function verifiedActor(db:SupabaseClient,expectedId:string){
 try{
  const {data,error}=await db.auth.getUser();
  if(error||!data.user||data.user.id!==expectedId)return false;
  const {data:profile,error:profileError}=await db.from('profiles').select('id,role,account_status,is_bot').eq('id',expectedId).maybeSingle();
  return !profileError&&profile?.id===expectedId&&(profile.account_status===null||profile.account_status==='active')&&
    (profile.is_bot===false||profile.is_bot===null)&&['user','admin','moderator'].includes(profile.role);
 }catch{return false;}
}
function ownMentionText(content:unknown){
 if(typeof content!=='string'||!content.trim()||content.length>MAX_PROMPT_CHARS||containsRecordedAudioAttachment(content))return null;
 // Only top-level author-written text is sent. Quoted prior posts/voice
 // payloads are not third-party context for an external AI provider.
 const own=parseForumQuoteTree(content).filter(node=>node.kind==='text').map(node=>node.value).join(' ');
 if(/\[\/?QUOTE\b/i.test(own)||/\[AUDIO\]|<audio\b|data:audio\//i.test(own)||!mention.test(own))return null;
 const text=discussionPlainText(own).trim();
 return text.replace(/@engelsizai\b/gi,'').trim()?text:null;
}
async function verifiedResource(db:SupabaseClient,actorId:string,topicId:string,eventId:string){
 try{
  const {data:topic,error:topicError}=await db.from('topics').select('id,author_id,category_id,community_id,is_locked').eq('id',topicId).maybeSingle();
  // The bot does not override a lock even if the requesting staff member can
  // post their own human reply in the locked discussion.
  if(topicError||topic?.id!==topicId||!validId(topic.category_id)||(topic.is_locked!==false&&topic.is_locked!==null)||
    (topic.author_id!==null&&!validId(topic.author_id)))return null;
  const {data:categories,error:categoryError}=await db.from('categories').select('id,parent_id,is_private');
  if(categoryError||!Array.isArray(categories)||!publicCategoryIds(categories.map(row=>({...row,is_private:row.is_private===null?false:row.is_private}))).has(topic.category_id))return null;
  if(topic.community_id!==null){
   if(!validId(topic.community_id))return null;
   const {data:group,error}=await db.from('communities').select('id,is_private').eq('id',topic.community_id).maybeSingle();
   if(error||group?.id!==topic.community_id||!publicFlag(group.is_private))return null;
  }
  const {data:event,error:eventError}=await db.from('comments').select('id,topic_id,author_id,content,visibility')
   .eq('id',eventId).eq('topic_id',topicId).eq('author_id',actorId).maybeSingle();
  if(eventError||event?.id!==eventId||event.author_id!==actorId||event.topic_id!==topicId||!isPublicComment(event.visibility))return null;
  const prompt=ownMentionText(event.content);
  return prompt?{prompt,topicAuthorId:topic.author_id,categoryId:topic.category_id,communityId:topic.community_id}:null;
 }catch{return null;}
}
async function verifiedBot(db:SupabaseClient,id:string){
 try{
  const {data,error}=await db.from('profiles').select('id,username,role,is_bot,account_status,avatar_url,level,xp').eq('id',id).maybeSingle();
  // Preprovisioned least-privilege bot only. Do not list auth users, reset
  // credentials, create accounts, elevate a role, or mutate its profile.
  if(error||data?.id!==id||typeof data.username!=='string'||data.username.toLowerCase()!=='engelsizai'||data.is_bot!==true||
    data.role!=='user'||(data.account_status!==null&&data.account_status!=='active'))return null;
  return {id,username:data.username,avatar_url:typeof data.avatar_url==='string'?data.avatar_url:null,role:'user',level:data.level,xp:data.xp};
 }catch{return null;}
}
function exactReply(row:any,id:string,topicId:string,botId:string,eventId:string,content?:string){
 return Boolean(row&&row.id===id&&row.topic_id===topicId&&row.author_id===botId&&row.parent_comment_id===eventId&&
  isPublicComment(row.visibility)&&row.is_solution===false&&typeof row.content==='string'&&row.content.trim()&&
  (content===undefined||row.content===content)&&typeof row.created_at==='string'&&Number.isFinite(Date.parse(row.created_at)));
}
function displayedReply(row:any,bot:{id:string;username:string;avatar_url:string|null;role:string;level:any;xp:any},created:boolean){
 return json({success:true,created,comment:{id:row.id,topic_id:row.topic_id,author_id:row.author_id,
  parent_comment_id:row.parent_comment_id,content:row.content,is_solution:false,created_at:row.created_at,author:bot}});
}
async function readExisting(db:SupabaseClient,id:string){
 const {data,error}=await db.from('comments').select(COMMENT_FIELDS).eq('id',id).maybeSingle();
 if(error||data===undefined)throw Error('Reply unavailable');
 return data;
}
async function optionalEffects(db:SupabaseClient,topicId:string,topicAuthorId:string|null,botId:string,replyId:string){
 try{
  const {data,error}=await db.from('topics').select('id,author_id,comments_count').eq('id',topicId).maybeSingle();
  if(!error&&data?.id===topicId&&data.author_id===topicAuthorId&&(data.comments_count===null||
    typeof data.comments_count==='number'&&Number.isSafeInteger(data.comments_count)&&data.comments_count>=0&&data.comments_count<Number.MAX_SAFE_INTEGER)){
   const next=(data.comments_count??0)+1;
   let query=db.from('topics').update({comments_count:next}).eq('id',topicId);
   query=data.comments_count===null?query.is('comments_count',null):query.eq('comments_count',data.comments_count);
   // Compare-and-set; a concurrent reply may win. Never overwrite its count.
   const updated=await query.select('id,comments_count').maybeSingle();
   // No count success is reported unless this exact compare-and-set result is verified.
   if(updated.error||updated.data?.id!==topicId||updated.data.comments_count!==next){/* Optional count remains unverified. */}
  }
 }catch{/* Notification and count remain best effort, not fabricated success. */}
 if(!validId(topicAuthorId)||topicAuthorId===botId)return;
 try{
  const {data,error}=await db.from('profiles').select('id,notification_prefs').eq('id',topicAuthorId).maybeSingle();
  if(error||data?.id!==topicAuthorId||data.notification_prefs===undefined||!wantsNotification(data.notification_prefs,'comment'))return;
  const id=uuidv5(JSON.stringify(['engelsizforum-ai-mention-notification',replyId,topicAuthorId]),uuidv5.URL);
  const notification=await db.from('notifications').insert({id,user_id:topicAuthorId,sender_id:botId,type:'comment',
   content:'EngelsizAI konunuza bir yanıt ekledi.',is_read:false,created_at:new Date().toISOString()})
   .select('id,user_id,sender_id,type').maybeSingle();
  if(notification.error||notification.data?.id!==id||notification.data.user_id!==topicAuthorId||
   notification.data.sender_id!==botId||notification.data.type!=='comment')return;
 }catch{/* Optional notification failure must not invalidate an already stored reply. */}
}

export async function POST(req:NextRequest){
 const config=getMentionConfig();
 if(!config)return unavailable();
 const body=await req.json().catch(()=>null);
 if(!body||body.consent!==true||!validId(body.topicId)||!validId(body.eventId)||!validId(body.expectedUserId))return invalid();
 const {topicId,eventId,expectedUserId}=body;
 let ownsFlight=false;
 try{
  const viewer=await createClient();
  if(!await verifiedActor(viewer,expectedUserId))return json({error:'Aktif hesabınızla giriş yapmalısınız.'},401);
  const refused=checkLimits('user:'+expectedUserId,[perMinute,perHour]);
  if(refused)return tooManyRequests(refused.retryAfterSeconds,headers);
  const initial=await verifiedResource(viewer,expectedUserId,topicId,eventId);
  if(!initial)return unverified();
  const replyId=uuidv5(JSON.stringify(['engelsizforum-ai-mention',eventId.toLowerCase()]),uuidv5.URL);
  if(inFlight.has(replyId))return json({error:'Bu etiket için bir yanıt hazırlanıyor.'},409);
  if(inFlight.size>=32)return unavailable();
  inFlight.add(replyId);ownsFlight=true;
  const service=getSupabaseServer(),bot=await verifiedBot(service,config.botId);
  if(!bot)return unavailable();
  const confirmResource=async()=>{
   if(getMentionConfig()?.botId!==config.botId||!await verifiedActor(viewer,expectedUserId))return false;
   const latest=await verifiedResource(viewer,expectedUserId,topicId,eventId);
   return Boolean(latest&&latest.prompt===initial.prompt&&latest.topicAuthorId===initial.topicAuthorId&&latest.categoryId===initial.categoryId&&latest.communityId===initial.communityId);
  };
  if(!await confirmResource())return unverified();
  const existing=await readExisting(service,replyId);
  if(existing!==null){
   if(!await confirmResource())return unverified();
   return exactReply(existing,replyId,topicId,bot.id,eventId)?displayedReply(existing,bot,false):unavailable();
  }
  let answer:string;
  try{
   const response=await generateContentOnce({contents:[{role:'user',parts:[{text:initial.prompt}]}],
    config:{systemInstruction:'You are EngelsizAI, an AI assistant for disability accessibility and general informational support. Reply in the author’s language. Do not invent facts, reveal personal information, or present medical/legal determinations. Only the author’s explicit question is provided; acknowledge missing context. Provide concise, respectful guidance.'}});
   if(typeof response?.text!=='string'||!response.text.trim())return unavailable();
   answer=response.text.trim().slice(0,MAX_REPLY_CHARS);
   if(!answer||containsRecordedAudioAttachment(answer)||/data:audio\/|<audio\b|\[AUDIO\]/i.test(answer))return unavailable();
  }catch{return unavailable();}
  if(!await confirmResource())return unverified();
  const finalBot=await verifiedBot(service,config.botId);
  if(!finalBot)return unavailable();
  const payload={id:replyId,topic_id:topicId,author_id:bot.id,parent_comment_id:eventId,content:answer,is_solution:false,visibility:'public',created_at:new Date().toISOString()};
  const inserted=await service.from('comments').insert(payload).select(COMMENT_FIELDS).maybeSingle();
  if(inserted.error||!exactReply(inserted.data,replyId,topicId,bot.id,eventId,answer)){
   const confirmed=await readExisting(service,replyId);
   if(!await confirmResource())return unverified();
   return exactReply(confirmed,replyId,topicId,bot.id,eventId)?displayedReply(confirmed,finalBot,false):unavailable();
  }
  if(!await confirmResource())return unverified();
  await optionalEffects(service,topicId,initial.topicAuthorId,bot.id,replyId);
  try{revalidatePath('/discussions/'+topicId);}catch{/* The reply is already verified and stored. */}
  return displayedReply(inserted.data,finalBot,true);
 }catch{return json({error:'EngelsizAI yanıtı doğrulanamadı.'},500)}
 finally{if(ownsFlight)inFlight.delete(uuidv5(JSON.stringify(['engelsizforum-ai-mention',eventId.toLowerCase()]),uuidv5.URL));}
}
