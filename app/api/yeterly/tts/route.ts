import {NextRequest,NextResponse} from 'next/server';
import {generateTTSWithYeterlyOnce} from '@/lib/yeterly';
import {isExternalTtsEnabled} from '@/lib/ai-tts-config';
import {verifiedTtsAudio} from '@/lib/tts-audio-boundary';
import {readSummaryBody} from '@/lib/local-summary';
import {createClient} from '@/lib/supabase/server';
import {publicCategoryIds} from '@/lib/public-category-boundary';
import {publicFlag,validId} from '@/lib/public-discussion-discovery';
import {parseForumQuoteTree} from '@/lib/forum-quote-tree';
import {discussionPlainText} from '@/lib/discussion-preview';
import {containsRecordedAudioAttachment} from '@/lib/recorded-audio-disabled';
import {checkLimits,createRateLimiter,tooManyRequests} from '@/lib/rate-limit';
import type {SupabaseClient} from '@supabase/supabase-js';

const headers={'Cache-Control':'private, no-store'};
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const fallback=(status=200,code='browser_read_aloud',english=false)=>json({success:false,fallback:'web_speech',language:english?'en-US':'tr-TR',error:code},status);
const perMinute=createRateLimiter({limit:5,windowMs:60_000}),perHour=createRateLimiter({limit:20,windowMs:60*60_000});
const inFlight=new Set<string>(),MAX_TEXT=4000;
async function verifiedActor(db:SupabaseClient,id:string){
 try{
  const {data,error}=await db.auth.getUser();
  if(error||!data.user)return 401;
  if(data.user.id!==id)return 403;
  const {data:p,error:e}=await db.from('profiles').select('id,role,account_status,is_bot').eq('id',id).maybeSingle();
  return !e&&p?.id===id&&(p.account_status==='active'||p.account_status===null)&&(p.is_bot===false||p.is_bot===null)&&['user','admin','moderator'].includes(p.role)?200:403;
 }catch{return 403;}
}
async function verifiedTopic(db:SupabaseClient,id:string,authorId:string){
 try{
  const {data:t,error:e}=await db.from('topics').select('id,author_id,category_id,community_id,content').eq('id',id).maybeSingle();
  if(e||t?.id!==id||t.author_id!==authorId||!validId(t.category_id))return null;
  const {data:cats,error:ce}=await db.from('categories').select('id,parent_id,is_private');
  if(ce||!Array.isArray(cats)||!publicCategoryIds(cats.map(c=>({...c,is_private:c.is_private===null?false:c.is_private}))).has(t.category_id))return null;
  if(t.community_id!==null){
   if(!validId(t.community_id))return null;
   const {data:g,error:ge}=await db.from('communities').select('id,is_private').eq('id',t.community_id).maybeSingle();
   if(ge||g?.id!==t.community_id||!publicFlag(g.is_private))return null;
  }
  if(typeof t.content!=='string'||!t.content.trim()||t.content.length>MAX_TEXT||containsRecordedAudioAttachment(t.content))return null;
  const own=parseForumQuoteTree(t.content).filter(n=>n.kind==='text').map(n=>n.value).join(' ');
  if(/\[\/?QUOTE\b|^\s*>|<\/?blockquote\b|\[\/?AUDIO\b|<audio\b|data:audio\//im.test(own))return null;
  const text=discussionPlainText(own.replace(/<[^>]*>/g,' '));
  return text&&text.length<=MAX_TEXT?{categoryId:t.category_id,communityId:t.community_id,text}:null;
 }catch{return null;}
}
export async function POST(req:NextRequest){
 const body=await readSummaryBody(req);
 if(!body||typeof body!=='object'||Array.isArray(body))return fallback(400,'invalid_request');
 const english=body.locale==='en';
 if(body.mode===undefined||body.mode==='native'){
  // Old raw-text clients receive the browser fallback, not a provider call.
  return typeof body.text==='string'&&body.text.trim()?fallback(200,'browser_read_aloud',english):fallback(400,'invalid_request',english);
 }
 if(body.mode!=='external')return fallback(400,'invalid_request',english);
 if(process.env.VERCEL_ENV==='preview')return fallback(403,'preview_read_only',english);
 if(!isExternalTtsEnabled())return fallback(503,'speech_disabled',english);
 if(body.consent!==true||!validId(body.expectedUserId)||!validId(body.topicId))return fallback(400,'invalid_request',english);
 const {expectedUserId:id,topicId}=body;let acquired=false;
 try{
  const db=await createClient();const status=await verifiedActor(db,id);
  if(status!==200)return fallback(status,'account_unavailable',english);
  const initial=await verifiedTopic(db,topicId,id);
  if(!initial)return fallback(404,'topic_unavailable',english);
  const refused=checkLimits(id,[perMinute,perHour]);
  if(refused){const res=tooManyRequests(refused.retryAfterSeconds);res.headers.set('Cache-Control','private, no-store');return res;}
  if(inFlight.has(id)||inFlight.size>=50)return fallback(429,'speech_busy',english);
  inFlight.add(id);acquired=true;
  if(!isExternalTtsEnabled())return fallback(503,'speech_disabled',english);
  const again=await verifiedTopic(db,topicId,id);
  if(!again||JSON.stringify(again)!==JSON.stringify(initial)||await verifiedActor(db,id)!==200)return fallback(404,'topic_unavailable',english);
  const result=await generateTTSWithYeterlyOnce({text:initial.text,language:english?'en-US':'tr-TR',format:'mp3'});
  const latest=await verifiedTopic(db,topicId,id);
  if(!latest||JSON.stringify(latest)!==JSON.stringify(initial)||await verifiedActor(db,id)!==200)return fallback(404,'topic_unavailable',english);
  const audio=verifiedTtsAudio(result?.audio_base64,result?.format);
  return audio?json({success:true,source:'yeterly',...audio}):fallback(200,'speech_unavailable',english);
 }catch{return fallback(200,'speech_unavailable',english);}
 finally{if(acquired)inFlight.delete(id);}
}
