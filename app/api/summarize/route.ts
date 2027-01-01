import {NextRequest,NextResponse} from 'next/server';
import {summarizeWithYeterlyOnce} from '@/lib/yeterly';
import {isExternalSummaryEnabled} from '@/lib/ai-summary-config';
import {localSummary,MAX_SUMMARY_TEXT,readSummaryBody} from '@/lib/local-summary';
import {createClient} from '@/lib/supabase/server';
import {publicCategoryIds} from '@/lib/public-category-boundary';
import {publicFlag,validId} from '@/lib/public-discussion-discovery';
import {parseForumQuoteTree} from '@/lib/forum-quote-tree';
import {discussionPlainText} from '@/lib/discussion-preview';
import {containsRecordedAudioAttachment} from '@/lib/recorded-audio-disabled';
import {checkLimits,createRateLimiter,getClientKey,tooManyRequests} from '@/lib/rate-limit';
import type {SupabaseClient} from '@supabase/supabase-js';

const headers={'Cache-Control':'private, no-store'};
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const localMinute=createRateLimiter({limit:10,windowMs:60_000}),localHour=createRateLimiter({limit:60,windowMs:60*60_000});
const externalMinute=createRateLimiter({limit:10,windowMs:60_000}),externalHour=createRateLimiter({limit:60,windowMs:60*60_000});
const inFlight=new Set<string>();
function limit(key:string,limits:Parameters<typeof checkLimits>[1]){
 const refused=checkLimits(key,limits);if(!refused)return null;
 const res=tooManyRequests(refused.retryAfterSeconds);res.headers.set('Cache-Control','private, no-store');return res;
}
function localResult(content:string,title:string,english:boolean){
 const summary=localSummary(content,title,english);
 return json({text:summary.text,summary:summary.text,source:summary.source,...(summary.source==='local-extractor'?{model:'smart-extractive-v1'}:{})});
}
async function verifiedActor(db:SupabaseClient,id:string){
 try{
  const {data,error}=await db.auth.getUser();
  if(error||!data.user)return 401;
  if(data.user.id!==id)return 403;
  const {data:p,error:e}=await db.from('profiles').select('id,role,account_status,is_bot').eq('id',id).maybeSingle();
  return !e&&p?.id===id&&(p.account_status==='active'||p.account_status===null)&&(p.is_bot===false||p.is_bot===null)&&['user','admin','moderator'].includes(p.role)?200:403;
 }catch{return 403;}
}
function ownText(raw:unknown,max:number){
 if(typeof raw!=='string'||!raw.trim()||raw.length>max||containsRecordedAudioAttachment(raw))return null;
 const text=parseForumQuoteTree(raw).filter(n=>n.kind==='text').map(n=>n.value).join(' ');
 if(/\[\/?QUOTE\b|^\s*>|<\/?blockquote\b|\[\/?AUDIO\b|<audio\b|data:audio\//im.test(text))return null;
 const cleaned=discussionPlainText(text.replace(/<[^>]*>/g,' '));
 return cleaned&&cleaned.length<=max?cleaned:null;
}
async function verifiedTopic(db:SupabaseClient,id:string,authorId:string){
 try{
  const {data:t,error:e}=await db.from('topics').select('id,author_id,category_id,community_id,title,content').eq('id',id).maybeSingle();
  if(e||t?.id!==id||t.author_id!==authorId||!validId(t.category_id))return null;
  const {data:cats,error:ce}=await db.from('categories').select('id,parent_id,is_private');
  if(ce||!Array.isArray(cats)||!publicCategoryIds(cats.map(c=>({...c,is_private:c.is_private===null?false:c.is_private}))).has(t.category_id))return null;
  if(t.community_id!==null){
   if(!validId(t.community_id))return null;
   const {data:g,error:ge}=await db.from('communities').select('id,is_private').eq('id',t.community_id).maybeSingle();
   if(ge||g?.id!==t.community_id||!publicFlag(g.is_private))return null;
  }
  const title=ownText(t.title,300),content=ownText(t.content,MAX_SUMMARY_TEXT);
  return title&&content?{categoryId:t.category_id,communityId:t.community_id,title,content}:null;
 }catch{return null;}
}
export async function POST(req:NextRequest){
 const body=await readSummaryBody(req);
 if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'invalid_request'},400);
 const english=body.locale==='en';
 if(body.mode===undefined||body.mode==='local'){
  const denied=limit(getClientKey(req),[localMinute,localHour]);if(denied)return denied;
  const content=body.content??body.text??'',title=body.title??'';
  if(typeof content!=='string'||typeof title!=='string')return json({error:'invalid_request'},400);
  return localResult(content,title,english);
 }
 if(body.mode!=='external')return json({error:'invalid_request'},400);
 if(process.env.VERCEL_ENV==='preview')return json({error:'preview_read_only'},403);
 if(!isExternalSummaryEnabled())return json({error:'summary_disabled'},503);
 if(body.consent!==true||!validId(body.expectedUserId)||!validId(body.topicId))return json({error:'invalid_request'},400);
 const {expectedUserId:id,topicId}=body;let acquired=false;
 try{
  const db=await createClient();const status=await verifiedActor(db,id);
  if(status!==200)return json({error:status===401?'sign_in_required':'account_unavailable'},status);
  const initial=await verifiedTopic(db,topicId,id);
  if(!initial)return json({error:'topic_unavailable'},404);
  const denied=limit(id,[externalMinute,externalHour]);if(denied)return denied;
  if(inFlight.has(id)||inFlight.size>=50)return json({error:'summary_busy'},429);
  inFlight.add(id);acquired=true;
  if(!isExternalSummaryEnabled())return json({error:'summary_disabled'},503);
  const recheck=await verifiedTopic(db,topicId,id);
  if(!recheck||JSON.stringify(recheck)!==JSON.stringify(initial)||await verifiedActor(db,id)!==200)return json({error:'topic_unavailable'},404);
  let result:null|{summary:string;model?:string}=null;
  try{result=await summarizeWithYeterlyOnce({text:initial.title+'\n'+initial.content,language:english?'en':'tr',style:'short'});}catch{/* local extraction remains available */}
  const final=await verifiedTopic(db,topicId,id);
  if(!final||JSON.stringify(final)!==JSON.stringify(initial)||await verifiedActor(db,id)!==200)return json({error:'topic_unavailable'},404);
  if(!result||typeof result.summary!=='string'||!result.summary.trim())return localResult(initial.content,initial.title,english);
  const summary=result.summary.trim().slice(0,4000);
  return json({text:summary,summary,source:'yeterly',model:typeof result.model==='string'?result.model.slice(0,100):'yeterly-ai'});
 }catch{return json({error:'summary_unavailable'},500);}
 finally{if(acquired)inFlight.delete(id);}
}
