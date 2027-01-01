'use server';

import { getStaffAccess } from '@/lib/admin-access';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseServer } from '@/lib/supabase-server';
import {isTopicFlag,topicFlagsKnown,type TopicModerationFlags} from '@/lib/topic-moderation-state';
import {categoryId,categoryVisibilitySnapshot,sameCategoryVisibility,type CategoryVisibilitySnapshot} from '@/lib/admin-category-visibility';
import {memberReviewKeys,memberVerificationReview,sameMemberVerificationReview,type MemberVerificationReview} from '@/lib/member-verification-review';

const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

type MemberVerificationResult={ok:true;changed:boolean;member:{id:string}&MemberVerificationReview}|{ok:false;error:string};
export async function updateMemberAction(id: string, patch: { role?: 'user'|'moderator'|'admin'; is_verified?: boolean }, expectedStaffId: string, reviewed?:MemberVerificationReview):Promise<MemberVerificationResult> {
  const staff = await getStaffAccess();
  if (!staff || staff.role !== 'admin' || staff.id !== expectedStaffId) return { ok:false, error:'FORBIDDEN' };
  if (process.env.VERCEL_ENV === 'preview') return { ok:false,error:'PREVIEW_READ_ONLY' };
  if (typeof id !== 'string' || !uuidPattern.test(id) || !process.env.SUPABASE_SERVICE_ROLE_KEY || !patch || typeof patch !== 'object' || Array.isArray(patch)) return {ok:false,error:'INVALID_REQUEST'};
  // Admin is a moderation role, not a verified role-grant authority.
  if ('role' in patch) return {ok:false,error:'ROLE_ASSIGNMENT_RESTRICTED'};
  if (!Object.prototype.hasOwnProperty.call(patch,'is_verified') || typeof patch.is_verified !== 'boolean' || Object.keys(patch).some(key=>key!=='is_verified')) return {ok:false,error:'INVALID_REQUEST'};
  const observed=memberVerificationReview(reviewed);
  if(!observed||!reviewed||Object.keys(reviewed).length!==memberReviewKeys.length)return {ok:false,error:'INVALID_REQUEST'};
  const fields='id,username,role,account_status,is_verified';
  const changed=observed.is_verified!==patch.is_verified;
  try{
    const db=getSupabaseServer();
    let result;
    if(changed){
      // The reviewed identity, role, account state and prior flag must match
      // in the same update. Only is_verified can ever be written here.
      let query=db.from('profiles').update({is_verified:patch.is_verified}).eq('id',id);
      for(const key of memberReviewKeys){const value=observed[key];query=value===null?query.is(key,null):query.eq(key,value);}
      result=await query.select(fields).maybeSingle();
    }else{
      // Explicit same-prior request is read-only, not a fabricated update.
      let query=db.from('profiles').select(fields).eq('id',id);
      for(const key of memberReviewKeys){const value=observed[key];query=value===null?query.is(key,null):query.eq(key,value);}
      result=await query.maybeSingle();
    }
    if(result.error)return {ok:false,error:'UPDATE_FAILED'};
    if(!result.data)return {ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'};
    const canonical=memberVerificationReview(result.data);
    if(result.data.id!==id||!canonical||!sameMemberVerificationReview(canonical,{...observed,is_verified:patch.is_verified}))return {ok:false,error:'UPDATE_FAILED'};
    return {ok:true,changed,member:{id,...canonical}};
  }catch{return {ok:false,error:'UPDATE_FAILED'};}
}

export async function listReportsAction(expectedStaffId: string) {
  const staff = await getStaffAccess();
  if (!staff || staff.id !== expectedStaffId || !process.env.SUPABASE_SERVICE_ROLE_KEY) return {ok:false, reports:[]};
  const { data, error } = await getSupabaseServer().from('reports').select('id,topic_id,comment_id,target_type,target_id,reason,status,created_at').order('created_at',{ascending:false}).limit(100);
  if (error) return {ok:false,reports:[]};
  return {ok:true,reports:data ?? []};
}

export async function updateReportAction(id: string, status: 'resolved'|'dismissed', expectedStaffId: string) {
  const staff = await getStaffAccess();
  if (!staff || staff.id !== expectedStaffId || !process.env.SUPABASE_SERVICE_ROLE_KEY) return {ok:false,error:'FORBIDDEN'};
  if (process.env.VERCEL_ENV === 'preview') return {ok:false,error:'PREVIEW_READ_ONLY'};
  if (typeof id !== 'string' || !uuidPattern.test(id) || !['resolved','dismissed'].includes(status)) return {ok:false,error:'INVALID_REQUEST'};
  const {error,data} = await getSupabaseServer().from('reports').update({status}).eq('id',id).eq('status','pending').select('id,status').maybeSingle();
  return error || data?.id !== id || data.status !== status ? {ok:false,error:'UPDATE_FAILED'} : {ok:true};
}

export async function listMemberDashboardAction(expectedStaffId:string) {
 const staff=await getStaffAccess();
 if(staff?.role!=='admin'||staff.id!==expectedStaffId||!process.env.SUPABASE_SERVICE_ROLE_KEY)return {ok:false as const,members:[],badges:[],awards:[],count:null};
 const db=getSupabaseServer();
 const [members,badges,awards]=await Promise.all([
  db.from('profiles').select('id,username,full_name,avatar_url,role,account_status,created_at,is_verified,reputation_points,xp,level',{count:'exact'}).order('created_at',{ascending:false}).limit(1000),
  db.from('badges').select('id,name,slug,description,icon').order('name'),
  db.from('user_badges').select('user_id,badge_id,awarded_at').limit(5000),
 ]);
 if(members.error||badges.error||awards.error)return {ok:false as const,members:[],badges:[],awards:[],count:null};
 return {ok:true as const,members:members.data||[],badges:badges.data||[],awards:awards.data||[],count:members.count};
}
export async function createBadgeAction(input:{name:string;slug:string;description:string;icon:string},expectedStaffId:string){
 const staff=await getStaffAccess();if(staff?.role!=='admin'||staff.id!==expectedStaffId||!process.env.SUPABASE_SERVICE_ROLE_KEY)return {ok:false,error:'FORBIDDEN'};
 if(process.env.VERCEL_ENV==='preview')return {ok:false,error:'PREVIEW_READ_ONLY'};
 if(!input||typeof input!=='object'||Array.isArray(input))return {ok:false,error:'INVALID_REQUEST'};
 const name=typeof input.name==='string'?input.name.trim():'',slug=typeof input.slug==='string'?input.slug.trim().toLowerCase():'',description=typeof input.description==='string'?input.description.trim():'';
 if(name.length<2||name.length>80||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80||description.length>300||!['award','heart','star','shield','book'].includes(input.icon))return {ok:false,error:'INVALID_REQUEST'};
 const db=getSupabaseServer();const {data:existing,error:lookupError}=await db.from('badges').select('id').eq('slug',slug).maybeSingle();
 if(lookupError||existing)return {ok:false,error:'BADGE_EXISTS_OR_LOOKUP_FAILED'};
 const {data,error}=await db.from('badges').insert({name,slug,description,icon:input.icon,criteria:{type:'manual'}}).select('id,name,slug,description,icon').maybeSingle();
 const verified=!error&&typeof data?.id==='string'&&uuidPattern.test(data.id)&&data.name===name&&data.slug===slug&&data.description===description&&data.icon===input.icon;
 return verified?{ok:true}:{ok:false,error:'CREATE_FAILED'};
}
type BadgeAwardResult={ok:true;changed:boolean}|{ok:false;error:string};
export async function setBadgeAwardAction(memberId:string,badgeId:string,award:boolean,expectedStaffId:string):Promise<BadgeAwardResult>{
 const staff=await getStaffAccess();if(staff?.role!=='admin'||staff.id!==expectedStaffId||!process.env.SUPABASE_SERVICE_ROLE_KEY)return {ok:false,error:'FORBIDDEN'};
 if(process.env.VERCEL_ENV==='preview')return {ok:false,error:'PREVIEW_READ_ONLY'};
 if(typeof memberId!=='string'||typeof badgeId!=='string'||!uuidPattern.test(memberId)||!uuidPattern.test(badgeId)||typeof award!=='boolean')return {ok:false,error:'INVALID_REQUEST'};
 try{
  const db=getSupabaseServer();const [member,badge]=await Promise.all([db.from('profiles').select('id').eq('id',memberId).maybeSingle(),db.from('badges').select('id').eq('id',badgeId).maybeSingle()]);
  if(member.error||badge.error||member.data?.id!==memberId||badge.data?.id!==badgeId)return {ok:false,error:'NOT_FOUND'};
  const fields='user_id,badge_id';
  const exact=(row:unknown)=>Boolean(row&&typeof row==='object'&&!Array.isArray(row)&&(row as Record<string,unknown>).user_id===memberId&&(row as Record<string,unknown>).badge_id===badgeId);
  // Preserve duplicate-safe upsert and exact relationship removal. The returned
  // representation is the mutation receipt; zero affected rows are not a change.
  const query=award?db.from('user_badges').upsert({user_id:memberId,badge_id:badgeId},{onConflict:'user_id,badge_id',ignoreDuplicates:true}):db.from('user_badges').delete().eq('user_id',memberId).eq('badge_id',badgeId);
  const result=await query.select(fields).maybeSingle();
  if(result.error||(result.data!==null&&!exact(result.data)))return {ok:false,error:'UPDATE_FAILED'};
  const changed=result.data!==null;
  const confirmed=await db.from('user_badges').select(fields).eq('user_id',memberId).eq('badge_id',badgeId).maybeSingle();
  if(confirmed.error||(confirmed.data!==null&&!exact(confirmed.data)))return {ok:false,error:'UPDATE_FAILED'};
  if(award?!exact(confirmed.data):confirmed.data!==null)return {ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'};
  return {ok:true,changed};
 }catch{return {ok:false,error:'UPDATE_FAILED'};}
}

export async function listCategoriesAdminAction(expectedStaffId:string){
 const staff=await getStaffAccess();if(staff?.role!=='admin'||staff.id!==expectedStaffId||!process.env.SUPABASE_SERVICE_ROLE_KEY)return {ok:false as const,categories:[]};
 const {data,error}=await getSupabaseServer().from('categories').select('id,name,slug,description,icon,sort_order,parent_id,is_private').order('sort_order').order('name');
 return {ok:!error,categories:data||[]};
}
export async function saveCategoryAction(input:{id?:string;name:string;slug:string;description:string;icon:string;sort_order:number;parent_id:string|null},expectedStaffId:string,observed?:CategoryVisibilitySnapshot){
 const staff=await getStaffAccess();if(staff?.role!=='admin'||staff.id!==expectedStaffId||!process.env.SUPABASE_SERVICE_ROLE_KEY)return {ok:false,error:'FORBIDDEN'};
 if(process.env.VERCEL_ENV==='preview')return {ok:false,error:'PREVIEW_READ_ONLY'};
 if(!input||typeof input!=='object'||Array.isArray(input)||(input.id!==undefined&&!categoryId(input.id))||(input.parent_id!==null&&!categoryId(input.parent_id)))return {ok:false,error:'INVALID_REQUEST'};
 const name=typeof input.name==='string'?input.name.trim():'',slug=typeof input.slug==='string'?input.slug.trim().toLowerCase():'',description=typeof input.description==='string'?input.description.trim():'';
 if(name.length<2||name.length>120||slug.length>120||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||description.length>1200||!Number.isInteger(input.sort_order)||input.sort_order<0||input.sort_order>10000)return {ok:false,error:'INVALID_REQUEST'};
 const expected=input.id?categoryVisibilitySnapshot(observed):null;
 if(input.id&&(!expected||!observed||Object.keys(observed).length!==2))return {ok:false,error:'INVALID_REQUEST'};
 if(!input.id&&observed!==undefined)return {ok:false,error:'INVALID_REQUEST'};
 const db=getSupabaseServer();
 // Bounded exact ancestry reads. A private ancestor makes the whole path private;
 // missing, malformed, cyclic or ambiguous responses are not permission to publish.
 const parentVisibility=async(parentId:string|null):Promise<'public'|'private'|'unknown'>=>{
  const visited=new Set<string>();let parent=parentId;
  while(parent!==null){
   const key=parent.toLowerCase();
   if(key===input.id?.toLowerCase()||visited.has(key)||visited.size>=100)return 'unknown';
   visited.add(key);
   const {data,error}=await db.from('categories').select('id,parent_id,is_private').eq('id',parent).maybeSingle();
   const row=categoryVisibilitySnapshot(data);
   if(error||data?.id!==parent||!row)return 'unknown';
   if(row.is_private===true)return 'private';
   parent=row.parent_id;
  }
  return 'public';
 };
 try{
  let current:CategoryVisibilitySnapshot|null=null;
  if(input.id&&expected){
   const {data,error}=await db.from('categories').select('id,parent_id,is_private').eq('id',input.id).maybeSingle();
   current=categoryVisibilitySnapshot(data);
   if(error||data?.id!==input.id||!current)return {ok:false,error:'VISIBILITY_UNVERIFIED'};
   if(!sameCategoryVisibility(current,expected))return {ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'};
   // All permitted destination parents are public. An implicitly private child
   // cannot move out of its protected chain via this hierarchy-only editor.
   if(current.is_private!==true){
    const visibility=await parentVisibility(current.parent_id);
    if(visibility==='private')return {ok:false,error:'VISIBILITY_CHANGE_RESTRICTED'};
    if(visibility!=='public')return {ok:false,error:'VISIBILITY_UNVERIFIED'};
   }
  }
  if(await parentVisibility(input.parent_id)!=='public')return {ok:false,error:'INVALID_PARENT'};
  const patch={name,slug,description,icon:typeof input.icon==='string'?input.icon.slice(0,50):'MessageSquare',sort_order:input.sort_order,parent_id:input.parent_id};
  const fields='id,name,slug,description,icon,sort_order,parent_id,is_private';
  let result;
  if(input.id&&current){
   let query=db.from('categories').update(patch).eq('id',input.id);
   // Match the exact observed target parent/privacy in the same update. Ancestor
   // reads are separate; this does not claim a cross-row transaction.
   query=current.parent_id===null?query.is('parent_id',null):query.eq('parent_id',current.parent_id);
   query=current.is_private===null?query.is('is_private',null):query.eq('is_private',current.is_private);
   result=await query.select(fields).maybeSingle();
  }else result=await db.from('categories').insert({...patch,is_private:false}).select(fields).maybeSingle();
  const row=result.data;
  if(result.error)return {ok:false,error:'SAVE_FAILED'};
  if(input.id&&!row)return {ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'};
  if(!row||!categoryId(row.id)||(input.id?row.id!==input.id||row.is_private!==current?.is_private:row.is_private!==false)||Object.entries(patch).some(([key,value])=>(row as Record<string,unknown>)[key]!==value))return {ok:false,error:'SAVE_FAILED'};
  return {ok:true};
 }catch{return {ok:false,error:'SAVE_FAILED'};}
}

/** List the existing moderator workspace with the same authenticated RLS projection. */
export async function listTopicModerationAction(expectedStaffId:string){
 const staff=await getStaffAccess();
 if(!staff||staff.id!==expectedStaffId)return {ok:false,topics:[]};
 const db=await createClient();
 const {data,error}=await db.from('topics').select('id,title,is_pinned,is_locked,views_count,comments_count,created_at,author:profiles(username,full_name),category:categories(name,slug)').order('created_at',{ascending:false}).limit(100);
 return {ok:!error,topics:error?[]:data||[]};
}
type TopicModerationResult={ok:true;topic:{id:string}&TopicModerationFlags}|{ok:false;error:string};
export async function updateTopicModerationAction(id:string,patch:{is_pinned?:boolean;is_locked?:boolean},expectedStaffId:string,observed:Partial<TopicModerationFlags>):Promise<TopicModerationResult>{
 const staff=await getStaffAccess();if(!staff||staff.id!==expectedStaffId||!process.env.SUPABASE_SERVICE_ROLE_KEY)return {ok:false,error:'FORBIDDEN'};
 if(process.env.VERCEL_ENV==='preview')return {ok:false,error:'PREVIEW_READ_ONLY'};
 if(typeof id!=='string'||!uuidPattern.test(id)||!patch||typeof patch!=='object'||Array.isArray(patch)||Object.keys(patch).length===0||Object.keys(patch).some(key=>!['is_pinned','is_locked'].includes(key)||typeof patch[key as keyof typeof patch]!=='boolean'))return {ok:false,error:'INVALID_REQUEST'};
 const keys=Object.keys(patch) as (keyof TopicModerationFlags)[];
 if(!observed||typeof observed!=='object'||Array.isArray(observed)||Object.keys(observed).length!==keys.length||keys.some(key=>!Object.prototype.hasOwnProperty.call(observed,key)||!isTopicFlag(observed[key])))return {ok:false,error:'INVALID_REQUEST'};
 try{
  // Atomic compare-and-set of only requested flags; an independent sibling flag
  // may change concurrently and must be returned as persisted, not overwritten.
  let query=getSupabaseServer().from('topics').update(patch).eq('id',id);
  for(const key of keys){const prior=observed[key];query=prior===null?query.is(key,null):query.eq(key,prior);}
  const {data,error}=await query.select('id,is_pinned,is_locked').maybeSingle();
  if(error)return {ok:false,error:'UPDATE_FAILED'};
  if(!data)return {ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'};
  if(data.id!==id||!topicFlagsKnown(data)||!keys.every(key=>data[key]===patch[key]))return {ok:false,error:'UPDATE_FAILED'};
  return {ok:true,topic:{id:data.id,is_pinned:data.is_pinned,is_locked:data.is_locked}};
 }catch{return {ok:false,error:'UPDATE_FAILED'};}
}
