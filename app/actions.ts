'use server';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { supabaseServer, getSupabaseServer } from '@/lib/supabase-server';
import { generateUUID, slugify, generateUniqueSlug } from '@/lib/utils';
import { REMEMBER_COOKIE, withRememberPreference } from '@/lib/session-persistence';
import { AVATAR_BUCKET, ownedAvatarObjectPath } from '@/lib/avatar';
import { previewGuardedFetch } from '@/lib/preview-write-guard';
import { containsRecordedAudioAttachment } from '@/lib/recorded-audio-disabled';
import {isDirectChatId,parseDirectChatTarget,matchesDirectChatTarget} from '@/lib/direct-chat-target';
import { voiceObjectPath, isSignedVoiceUrl, VOICE_SIGNED_TTL_SECONDS } from '@/lib/dm-voice-url';
import { v5 as uuidv5 } from 'uuid';
import { publicCategoryIds } from '@/lib/public-category-boundary';
import { readFollowRelationship } from '@/lib/follow-relationship';
import {profileReviewColumns,type ProfilePatch,type ProfileReview} from '@/lib/profile-draft';
import { parsePreferencesWrite, preferencesWriteVerified } from '@/lib/preferences-write-boundary';
import {parseNotificationToggle,notificationTogglePlan,samePreferenceJson,type NotificationToggle} from '@/lib/notification-toggle';
import { normalizeNotificationPrefs, wantsNotification, type NotificationPrefs, type PrivacyPrefs } from '@/lib/preferences';
import {profileVisibilityState,visibilityEditable,parseVisibilityChange,visibilityChangePlan,type VisibilityChange} from '@/lib/privacy-visibility-change';

/**
 * Creates an authenticated Supabase server client bound to request cookies.
 */
async function getSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: previewGuardedFetch(() => process.env.VERCEL_ENV === 'preview') },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          const remember = cookieStore.get(REMEMBER_COOKIE)?.value;
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, withRememberPreference(options, remember))
          );
        },
      },
    }
  );
}

/**
 * Creates a canonical topic for the verified account and selected public resource.
 */
export async function createTopicAction(formData: {
  title: string;
  categoryId: string;
  content: string;
  expectedUserId: string;
  tags?: string[];
  communityId?: string;
  isPinned?: boolean;
  isLocked?: boolean;
  requestId?: string;
}) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  const unverified={success:false,error:'Konu kaydı doğrulanamadı / Topic publication could not be verified.'};
  if(!formData||typeof formData.content!=='string')return unverified;
  if(containsRecordedAudioAttachment(formData.content))return {success:false,error:'RECORDED_AUDIO_DISABLED'};
  const isId=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  const {expectedUserId,categoryId}=formData;
  const communityId=formData.communityId??null;
  const title=typeof formData.title==='string'?formData.title.trim():'',content=formData.content.trim();
  if((formData.requestId!==undefined&&!isId(formData.requestId))||title.length<5||content.length<10||!isId(expectedUserId)||!isId(categoryId)||
    (communityId!==null&&!isId(communityId))||(formData.isPinned!==undefined&&typeof formData.isPinned!=='boolean')||
    (formData.isLocked!==undefined&&typeof formData.isLocked!=='boolean'))return unverified;
  const isPinned=formData.isPinned===true,isLocked=formData.isLocked===true;
  try {
    const db=await getSupabaseServerClient();
    const {data:{user},error:authError}=await db.auth.getUser();
    if(authError||user?.id!==expectedUserId)return unverified;
    const {data:profile,error:profileError}=await db.from('profiles').select('id,role,account_status').eq('id',user.id).maybeSingle();
    if(profileError||profile?.id!==user.id||(profile.account_status!==null&&profile.account_status!=='active'))return unverified;
    if((isPinned||isLocked)&&!['admin','moderator'].includes(profile.role))return unverified;

    const {data:categories,error:categoryError}=await db.from('categories').select('id,parent_id,is_private');
    if(categoryError||!categories||!publicCategoryIds(categories.map(row=>({...row,is_private:row.is_private===null?false:row.is_private}))).has(categoryId))return unverified;
    if(communityId!==null){
      const {data:group,error:groupError}=await supabaseServer.from('communities')
        .select('id,category_id,is_private').eq('id',communityId).maybeSingle();
      if(groupError||group?.id!==communityId||group.category_id!==categoryId||
        (group.is_private!==false&&group.is_private!==null))return unverified;
      const {data:member,error:memberError}=await supabaseServer.from('community_members')
        .select('id,community_id,user_id').eq('community_id',communityId).eq('user_id',user.id).maybeSingle();
      if(memberError||!member||member.community_id!==communityId||member.user_id!==user.id||member.id==null)return unverified;
    }

    // Modern composers retain one generated ID per normalized draft intent.
    // Legacy callers still get a generated ID, preserving their prior contract.
    const requestId=formData.requestId?.toLowerCase();
    const topicId=requestId||generateUUID();
    const payload={id:topicId,title,category_id:categoryId,community_id:communityId,content,author_id:user.id,
      slug:generateUniqueSlug(title),is_pinned:isPinned,is_locked:isLocked,is_solved:false,views_count:0};
    const fields='id,title,category_id,community_id,content,author_id,slug,is_pinned,is_locked,is_solved';
    const exact=(row:Record<string,unknown>|null|undefined)=>Boolean(row&&row.id===topicId&&row.title===title&&
      row.category_id===categoryId&&row.community_id===communityId&&row.content===content&&row.author_id===user.id&&
      row.is_pinned===isPinned&&row.is_locked===isLocked&&row.is_solved===false&&
      typeof row.slug==='string'&&/^[a-z0-9-]+$/.test(row.slug));
    const read=async()=>{
      // Same authenticated RLS client, exact actor and ID; never use service
      // access to recover a publication or disclose a conflicting owner.
      const result=await db.from('topics').select(fields).eq('id',topicId).eq('author_id',user.id).maybeSingle();
      if(result.error||result.data===undefined)return {state:'unverified' as const};
      if(result.data===null)return {state:'absent' as const};
      if(!exact(result.data))return {state:'unverified' as const};
      return {state:'verified' as const,slug:result.data.slug as string};
    };
    const success=(slug:string)=>{
      revalidatePath('/discussions');revalidatePath(`/category/${categoryId}`);revalidatePath('/');
      return {success:true as const,topicId,slug};
    };
    if(requestId){
      const previous=await read();
      if(previous.state==='verified')return success(previous.slug);
      if(previous.state!=='absent')return unverified;
    }
    for(let attempt=0;attempt<3;attempt++){
      if(attempt>0)payload.slug=generateUniqueSlug(title,8+attempt*2);
      const {data,error}=await db.from('topics').insert(payload).select(fields).single();
      if(!error&&exact(data)&&data.slug===payload.slug)return success(payload.slug);
      // An ambiguous insert may have persisted; recover only the exact row
      // for this actor and intent. A conflicting or unavailable row cannot
      // authorize a new insert, overwrite or compensating delete.
      if(requestId){
        const confirmed=await read();
        if(confirmed.state==='verified')return success(confirmed.slug);
        if(confirmed.state!=='absent')return unverified;
      }
      const knownSlugCollision=error?.code==='23505'&&(/topics_slug_key/i.test(error.message||'')||/key \(slug\)=/i.test(error.details||''));
      if(knownSlugCollision)continue;
      return unverified;
    }
    return unverified;
  }catch{
    return unverified;
  }
}

/**
 * Creates a canonical forum reply only for the verified account and visible current topic.
 */
export async function createCommentAction(formData: {
  topicId: string;
  content: string;
  expectedUserId: string;
  parentCommentId?: string | null;
  requestId?: string;
}) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  const unverified={success:false,error:'Yorum veya konu doğrulanamadı / Reply or topic could not be verified.'};
  if (!formData || typeof formData.content!=='string') return unverified;
  if (containsRecordedAudioAttachment(formData.content)) return {success:false,error:'RECORDED_AUDIO_DISABLED'};
  const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const isId=(value:unknown): value is string=>typeof value==='string'&&uuidPattern.test(value);
  const {topicId,expectedUserId}=formData;
  const content=formData.content.trim(),parentCommentId=formData.parentCommentId??null;
  if((formData.requestId!==undefined&&!isId(formData.requestId))||!isId(topicId)||!isId(expectedUserId)||!content||(parentCommentId!==null&&!isId(parentCommentId)))return unverified;
  try {
    const db=await getSupabaseServerClient();
    const {data:{user},error:authError}=await db.auth.getUser();
    if(authError||!user||user.id!==expectedUserId)return unverified;
    const {data:profile,error:profileError}=await db.from('profiles').select('id,role,account_status').eq('id',user.id).maybeSingle();
    if(profileError||profile?.id!==user.id||(profile.account_status!==null&&profile.account_status!=='active'))return unverified;
    const {data:topic,error:topicError}=await db.from('topics').select('id,category_id,community_id,is_locked').eq('id',topicId).maybeSingle();
    if(topicError||topic?.id!==topicId||(topic.is_locked!==null&&typeof topic.is_locked!=='boolean')||
      (topic.is_locked===true&&!['admin','moderator'].includes(profile.role)))return unverified;
    const {data:categories,error:categoryError}=await db.from('categories').select('id,parent_id,is_private');
    if(categoryError||!categories||!publicCategoryIds(categories.map(row=>({...row,is_private:row.is_private===null?false:row.is_private}))).has(topic.category_id))return unverified;
    if(topic.community_id!==null){
      if(!isId(topic.community_id))return unverified;
      const {data:group,error}=await db.from('communities').select('id,is_private').eq('id',topic.community_id).maybeSingle();
      if(error||group?.id!==topic.community_id||(group.is_private!==false&&group.is_private!==null))return unverified;
    }
    if(parentCommentId!==null){
      const {data:parent,error}=await db.from('comments').select('id,topic_id,visibility').eq('id',parentCommentId).eq('topic_id',topicId).maybeSingle();
      if(error||parent?.id!==parentCommentId||parent.topic_id!==topicId||(parent.visibility!==null&&parent.visibility!=='public'))return unverified;
    }
    const requestId=formData.requestId?.toLowerCase();
    const commentId=requestId||generateUUID();
    const payload={id:commentId,topic_id:topicId,author_id:user.id,content,parent_comment_id:parentCommentId,is_solution:false,created_at:new Date().toISOString()};
    const fields='id,topic_id,author_id,content,parent_comment_id,is_solution,created_at,visibility,author:profiles(id,username,avatar_url,role,level,xp)';
    const canonical=(row:any)=>{
      if(!row||row.id!==commentId||row.topic_id!==topicId||row.author_id!==user.id||
        row.content!==content||row.parent_comment_id!==parentCommentId||row.is_solution!==false||
        typeof row.created_at!=='string'||!Number.isFinite(Date.parse(row.created_at))||
        (row.visibility!==null&&row.visibility!=='public'))return null;
      const author=Array.isArray(row.author)?(row.author.length===1?row.author[0]:row.author.length===0?null:undefined):row.author;
      if(author===undefined||author!==null&&author.id!==user.id)return null;
      return {id:commentId,topic_id:topicId,author_id:user.id,content,parent_comment_id:parentCommentId,is_solution:false,
        created_at:row.created_at,visibility:row.visibility,
        author:author===null?null:{id:user.id,username:typeof author.username==='string'?author.username:'',avatar_url:typeof author.avatar_url==='string'?author.avatar_url:null,role:typeof author.role==='string'?author.role:'user',level:typeof author.level==='number'?author.level:1,xp:typeof author.xp==='number'?author.xp:0}};
    };
    const read=async()=>{
      // Readback uses the same authenticated RLS client and binds the exact
      // reply, topic and owner. Unknown or conflicting rows cannot authorize
      // a second insert or an overwrite.
      const result=await db.from('comments').select(fields).eq('id',commentId).eq('topic_id',topicId).eq('author_id',user.id).maybeSingle();
      if(result.error||result.data===undefined)return {state:'unverified' as const};
      if(result.data===null)return {state:'absent' as const};
      const comment=canonical(result.data);
      return comment?{state:'verified' as const,comment}:{state:'unverified' as const};
    };
    const success=(comment:NonNullable<ReturnType<typeof canonical>>,created:boolean)=>{
      revalidatePath(`/discussions/${topicId}`);
      return {success:true as const,commentId,comment,created};
    };
    if(requestId){
      const previous=await read();
      if(previous.state==='verified')return success(previous.comment,false);
      if(previous.state!=='absent')return unverified;
    }
    const {data,error}=await db.from('comments').insert(payload).select(fields).maybeSingle();
    const comment=error?null:canonical(data);
    if(comment)return success(comment,true);
    // An ambiguous write may have persisted. Recovery is a verified receipt,
    // not a fresh creation: callers must not replay optional effects.
    if(requestId){
      const recovered=await read();
      if(recovered.state==='verified')return success(recovered.comment,false);
    }
    return unverified;
  } catch {
    return unverified;
  }
}

/**
 * Server Action: Deletes a topic if the user is its author or a staff member.
 * Removes the row from both `topics` and the legacy `threads` store (which may be a
 * separate table in some databases) and verifies that nothing is left behind, so a
 * deleted topic cannot keep appearing in listings.
 */
export async function deleteTopicAction(topicId: string, expectedUserId:string, staffOnly=false) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  if (typeof topicId!=='string'||!topicId||typeof staffOnly!=='boolean') {
    return { success: false, error: 'Geçersiz konu.' };
  }

  const supabase = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user || user.id!==expectedUserId) {
    return { success: false, error: 'Bu işlem için oturum açmalısınız.' };
  }

  try {
    const serviceClient = getSupabaseServer();
    const [topicLookup, threadLookup, profileLookup] = await Promise.all([
      serviceClient.from('topics').select('id,author_id').eq('id', topicId).maybeSingle(),
      serviceClient.from('threads').select('id,author_id').eq('id', topicId).maybeSingle(),
      serviceClient.from('profiles').select('id,role,account_status').eq('id', user.id).maybeSingle(),
    ]);
    // A legacy relation may be absent; every other read error leaves the ownership
    // and deletion result unverified and must not permit any mutation.
    const missingLegacyRelation = (error: {code?: string} | null) =>
      Boolean(error && ['42P01', 'PGRST205'].includes(error.code || ''));
    if (topicLookup.error || (threadLookup.error && !missingLegacyRelation(threadLookup.error))) {
      return { success: false, error: 'Konu sahipliği doğrulanamadı.' };
    }

    const topicRow = topicLookup.data;
    const threadRow = threadLookup.error ? null : threadLookup.data;
    if ((topicRow&&topicRow.id!==topicId)||(threadRow&&threadRow.id!==topicId)) return {success:false,error:'Konu sahipliği doğrulanamadı / Topic ownership could not be verified.'};
    if (!topicRow && !threadRow) return { success: false, error: 'Konu bulunamadı veya zaten silinmiş.' };

    const profile = profileLookup.error ? null : profileLookup.data;
    // The existing staff-access contract tolerates legacy NULL account status, but
    // an explicitly non-active account or a failed profile lookup grants no staff authority.
    const isStaff = Boolean(profile && profile.id===user.id && (profile.account_status == null || profile.account_status === 'active') &&
      (profile.role === 'admin' || profile.role === 'moderator'));
    const ownsEveryRow = [topicRow, threadRow].filter(Boolean).every(row => row?.author_id === user.id);
    if (!isStaff && (staffOnly || !ownsEveryRow)) {
      return { success: false, error: 'Yalnızca konunun sahibi veya aktif moderatörler silebilir.' };
    }

    // An author may delete only their own rows at mutation time, including a
    // legacy relation with a colliding ID. Staff authorization remains unchanged.
    if (topicRow) {
      let query = serviceClient.from('topics').delete().eq('id', topicId);
      if (!isStaff) query = query.eq('author_id', user.id);
      const { error } = await query;
      if (error) return { success: false, error: 'Konu silinemedi.' };
      const confirmed = await serviceClient.from('topics').select('id').eq('id', topicId).maybeSingle();
      if (confirmed.error || confirmed.data) return { success: false, error: 'Konu silinemedi veya sahipliği değişti.' };
    }

    if (threadRow) {
      // A legacy view can already be empty after deleting its underlying topic.
      const current = await serviceClient.from('threads').select('id,author_id').eq('id', topicId).maybeSingle();
      if (current.error && !missingLegacyRelation(current.error)) {
        return { success: false, error: 'Eski konu kaydı doğrulanamadı.' };
      }
      if (!current.error && current.data) {
        if(current.data.id!==topicId)return {success:false,error:'Eski konu kaydı doğrulanamadı / Legacy topic could not be verified.'};
        if (!isStaff && current.data.author_id !== user.id) {
          return { success: false, error: 'Eski konu kaydının sahipliği değişti.' };
        }
        let query = serviceClient.from('threads').delete().eq('id', topicId);
        if (!isStaff) query = query.eq('author_id', user.id);
        const { error } = await query;
        if (error) return { success: false, error: 'Eski konu kaydı silinemedi.' };
      }
    }

    const [topicLeft, threadLeft] = await Promise.all([
      serviceClient.from('topics').select('id').eq('id', topicId).maybeSingle(),
      serviceClient.from('threads').select('id').eq('id', topicId).maybeSingle(),
    ]);
    if (topicLeft.error || (threadLeft.error && !missingLegacyRelation(threadLeft.error)) || topicLeft.data || threadLeft.data) {
      return { success: false, error: 'Konu tamamen silinemedi.' };
    }

  } catch (err: any) {
    return { success: false, error: err?.message || 'Konu silinirken bir hata oluştu.' };
  }

  revalidatePath('/discussions');
  revalidatePath(`/discussions/${topicId}`);
  revalidatePath('/');
  return { success: true };
}

const isReactionId=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const reactionUnverified={success:false as const,error:'Beğeni durumu doğrulanamadı / Reaction state could not be verified.'};

/** Verify the same public topic and current account without privileged reads. */
async function verifyTopicLikeContext(topicId:string,expectedUserId:string){
  if(!isReactionId(topicId)||!isReactionId(expectedUserId))return null;
  const db=await getSupabaseServerClient();
  const {data:{user},error:authError}=await db.auth.getUser();
  if(authError||user?.id!==expectedUserId)return null;
  const {data:profile,error:profileError}=await db.from('profiles').select('id,account_status').eq('id',user.id).maybeSingle();
  if(profileError||profile?.id!==user.id||(profile.account_status!==null&&profile.account_status!=='active'))return null;
  const {data:topic,error:topicError}=await db.from('topics').select('id,category_id,community_id').eq('id',topicId).maybeSingle();
  if(topicError||topic?.id!==topicId)return null;
  const {data:categories,error:categoryError}=await db.from('categories').select('id,parent_id,is_private');
  if(categoryError||!categories||!publicCategoryIds(categories.map(row=>({...row,is_private:row.is_private===null?false:row.is_private}))).has(topic.category_id))return null;
  if(topic.community_id!==null){
    if(!isReactionId(topic.community_id))return null;
    const {data:group,error}=await db.from('communities').select('id,is_private').eq('id',topic.community_id).maybeSingle();
    if(error||group?.id!==topic.community_id||(group.is_private!==false&&group.is_private!==null))return null;
  }
  return {db,userId:user.id};
}

/** Verify exact owned topic-like state, not any reaction by that user. */
async function readTopicLike(db:Awaited<ReturnType<typeof getSupabaseServerClient>>,topicId:string,userId:string):
    Promise<{known:true;row:{id:string}|null}|{known:false}>{
  const {data,error}=await db.from('reactions').select('id,user_id,topic_id,reaction_type')
    .eq('topic_id',topicId).eq('user_id',userId).eq('reaction_type','like').maybeSingle();
  if(error)return {known:false};
  if(data===null)return {known:true,row:null};
  if(!data||!isReactionId(data.id)||data.user_id!==userId||data.topic_id!==topicId||data.reaction_type!=='like')return {known:false};
  return {known:true,row:{id:data.id}};
}

export async function getTopicReactionStateAction(topicId:string,expectedUserId:string){
  try{
    const context=await verifyTopicLikeContext(topicId,expectedUserId);
    if(!context)return reactionUnverified;
    const state=await readTopicLike(context.db,topicId,context.userId);
    return state.known?{success:true as const,reacted:Boolean(state.row)}:reactionUnverified;
  }catch{return reactionUnverified;}
}

/** Set the requested like state, instead of toggling an unverified old UI state. */
export async function toggleReactionAction(topicId:string,expectedUserId:string,desiredLiked:boolean){
  if(process.env.VERCEL_ENV==='preview')return {success:false as const,error:'Önizleme salt okunur / Preview is read-only.'};
  if(typeof desiredLiked!=='boolean')return reactionUnverified;
  try{
    const context=await verifyTopicLikeContext(topicId,expectedUserId);
    if(!context)return reactionUnverified;
    const {db,userId}=context;
    const current=await readTopicLike(db,topicId,userId);
    if(!current.known)return reactionUnverified;
    if(Boolean(current.row)===desiredLiked)return {success:true as const,reacted:desiredLiked,changed:false,eventId:null};
    if(desiredLiked){
      const id=generateUUID();
      const {error}=await db.from('reactions').insert({id,topic_id:topicId,user_id:userId,reaction_type:'like'});
      if(error&&error.code!=='23505')return reactionUnverified;
      const confirmed=await readTopicLike(db,topicId,userId);
      if(!confirmed.known||!confirmed.row)return reactionUnverified;
      const changed=!error&&confirmed.row.id===id;
      return {success:true as const,reacted:true,changed,eventId:changed?id:null};
    }
    const {data:removed,error}=await db.from('reactions').delete().eq('id',current.row!.id)
      .eq('topic_id',topicId).eq('user_id',userId).eq('reaction_type','like').select('id').maybeSingle();
    if(error||(removed&&removed.id!==current.row!.id))return reactionUnverified;
    const confirmed=await readTopicLike(db,topicId,userId);
    if(!confirmed.known||confirmed.row)return reactionUnverified;
    return {success:true as const,reacted:false,changed:Boolean(removed),eventId:null};
  }catch{return reactionUnverified;}
}

/**
 * Server Action: Updates user profile details securely with validation.
 */
export async function updateProfileServerAction(profileData: ProfilePatch, expectedUserId: string, reviewed?: Partial<ProfileReview>) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  const invalid = { success: false, error: 'Geçersiz profil değişikliği / Invalid profile change.' };
  if (typeof expectedUserId !== 'string' || !expectedUserId || !profileData ||
      typeof profileData !== 'object' || Array.isArray(profileData)) return invalid;

  const keys = Object.keys(profileData);
  if (!keys.length || keys.some(key => !['username', 'fullName', 'bio'].includes(key))) return invalid;
  if(reviewed!==undefined&&(!reviewed||typeof reviewed!=='object'||Array.isArray(reviewed)||
    Object.keys(reviewed).length!==keys.length||keys.some(key=>!Object.prototype.hasOwnProperty.call(reviewed,key)||
      ((reviewed as Record<string,unknown>)[key]!==null&&typeof (reviewed as Record<string,unknown>)[key]!=='string'))))return invalid;
  const updates: Record<string, string | null> = {};

  if (keys.includes('username')) {
    if (typeof profileData.username !== 'string') return invalid;
    const cleanUsername = profileData.username.trim();
    if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
      return { success: false, error: 'Kullanıcı adı 3–30 küçük harf, rakam veya alt çizgi olmalıdır / Use 3–30 lowercase letters, digits or underscores.' };
    }
    updates.username = cleanUsername;
  }
  if (keys.includes('fullName')) {
    if (profileData.fullName !== null && typeof profileData.fullName !== 'string') return invalid;
    if ((profileData.fullName?.trim().length || 0) > 70) return { success: false, error: 'Ad soyad en fazla 70 karakter / Full name must be at most 70 characters.' };
    updates.full_name = profileData.fullName?.trim() || null;
  }
  if (keys.includes('bio')) {
    if (profileData.bio !== null && typeof profileData.bio !== 'string') return invalid;
    if ((profileData.bio?.trim().length || 0) > 300) return { success: false, error: 'Biyografi en fazla 300 karakter / Biography must be at most 300 characters.' };
    updates.bio = profileData.bio?.trim() || null;
  }

  const supabase = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user || user.id !== expectedUserId) {
    return { success: false, error: 'Profil hesabınızı doğrulayamadık / Could not verify your profile account.' };
  }

  let query=supabase.from('profiles').update({...updates,updated_at:new Date().toISOString()}).eq('id',user.id);
  if(reviewed!==undefined)for(const key of keys as (keyof ProfileReview)[]){
    const prior=reviewed[key]!;
    query=prior===null?query.is(profileReviewColumns[key],null):query.eq(profileReviewColumns[key],prior);
  }
  const {data:updatedProfile,error:updateError}=await query.select('id,username,full_name,bio').maybeSingle();
  if(reviewed!==undefined&&!updateError&&updatedProfile===null)return {success:false,error:'PROFILE_STATE_CHANGED'};

  if (updateError || updatedProfile?.id !== user.id ||
      Object.entries(updates).some(([key, value]) => (updatedProfile as Record<string, unknown>)[key] !== value)) {
    return { success: false, error: 'Profil değişiklikleri doğrulanamadı / Could not verify profile changes.' };
  }

  revalidatePath('/profile');
  revalidatePath(`/profile/${user.id}`);
  return { success: true };
}

/**
 * Server Action: Read the verified current account's notification and privacy preferences only.
 * Bind the UI account to the authenticated request to avoid stale-account reads.
 */
export async function getPreferencesAction(expectedUserId: string): Promise<
  { success: true; notifications: NotificationPrefs; privacy: PrivacyPrefs|null; privacyEditable?:boolean } | { success: false; error: string }
> {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return { success: false, error: 'FORBIDDEN' };
    if (typeof expectedUserId !== 'string' || expectedUserId !== user.id) return { success: false, error: 'SESSION_CHANGED' };
    const { data, error } = await supabase.from('profiles').select('id,notification_prefs,privacy_prefs').eq('id', user.id).maybeSingle();
    if (error || !data || data.id !== user.id) return { success: false, error: 'PREFERENCES_UNVERIFIED' };
    const visibility=profileVisibilityState(data.privacy_prefs);
    const notifications=normalizeNotificationPrefs(data.notification_prefs);
    // Match the public profile gate: only documented legacy null/missing key
    // defaults to everyone. Unknown root/explicit values are never shown public.
    return visibility==='unknown'
      ?{success:true,notifications,privacy:null,privacyEditable:visibilityEditable(data.privacy_prefs)}
      :{success:true,notifications,privacy:{profileVisibility:visibility}};
  } catch {
    return { success: false, error: 'PREFERENCES_UNVERIFIED' };
  }
}

/**
 * Server Action: Save only the authenticated UI account's explicitly validated preferences.
 * Require a returned matching row and values before claiming a successful save.
 */
export async function updatePreferencesAction(input: { notifications?: NotificationPrefs; privacy?: PrivacyPrefs }, expectedUserId: string) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'PREVIEW_READ_ONLY' };
  const patch = parsePreferencesWrite(input);
  if (!patch) return { success: false, error: 'INVALID_REQUEST' };
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return { success: false, error: 'FORBIDDEN' };
    if (typeof expectedUserId !== 'string' || expectedUserId !== user.id) return { success: false, error: 'SESSION_CHANGED' };

    const updates: Record<string, unknown> = {};
    if (patch.notifications) updates.notification_prefs = patch.notifications;
    if (patch.privacy) updates.privacy_prefs = patch.privacy;
    const fields = ['id', ...Object.keys(updates)].join(',');
    const { data, error } = await supabase.from('profiles').update(updates).eq('id', user.id).select(fields).maybeSingle();
    if (error || !preferencesWriteVerified(data, user.id, patch)) return { success: false, error: 'PREFERENCES_UNVERIFIED' };
    revalidatePath(`/profile/${user.id}`);
    return { success: true };
  } catch {
    return { success: false, error: 'PREFERENCES_UNVERIFIED' };
  }
}

/**
 * Change one notification toggle without replacing a stale full preference
 * snapshot. Preserve all sibling/unknown JSON keys and guard the current raw
 * stored value in the same update. Existing aggregate callers remain separate.
 */
export async function updateNotificationPreferenceAction(input:NotificationToggle,expectedUserId:string){
 const fail=(error:string)=>({success:false as const,error});
 if(process.env.VERCEL_ENV==='preview')return fail('PREVIEW_READ_ONLY');
 const intent=parseNotificationToggle(input);
 if(!intent)return fail('INVALID_REQUEST');
 try{
  const db=await getSupabaseServerClient();
  const {data:{user},error:authError}=await db.auth.getUser();
  if(authError||!user)return fail('FORBIDDEN');
  if(typeof expectedUserId!=='string'||expectedUserId!==user.id)return fail('SESSION_CHANGED');
  const current=await db.from('profiles').select('id,notification_prefs').eq('id',user.id).maybeSingle();
  if(current.error||current.data?.id!==user.id||current.data.notification_prefs===undefined)return fail('PREFERENCES_UNVERIFIED');
  const raw=current.data.notification_prefs;
  const plan=notificationTogglePlan(raw,intent);
  if(!plan)return fail('PREFERENCES_UNVERIFIED');
  if(plan.kind==='unchanged')return {success:true as const,notifications:plan.notifications};
  if(plan.kind==='conflict')return fail('PREFERENCES_CHANGED');
  let query=db.from('profiles').update({notification_prefs:plan.merged}).eq('id',user.id);
  // PostgREST eq passes the serialized JSONB operand as one equality value;
  // SQL NULL is matched separately, never normalized into an empty object.
  query=raw===null?query.is('notification_prefs',null):query.eq('notification_prefs',JSON.stringify(raw));
  const result=await query.select('id,notification_prefs').maybeSingle();
  if(result.error)return fail('PREFERENCES_UNVERIFIED');
  if(result.data===null)return fail('PREFERENCES_CHANGED');
  if(result.data?.id!==user.id||!samePreferenceJson(result.data.notification_prefs,plan.merged))return fail('PREFERENCES_UNVERIFIED');
  revalidatePath(`/profile/${user.id}`);
  return {success:true as const,notifications:normalizeNotificationPrefs(result.data.notification_prefs)};
 }catch{return fail('PREFERENCES_UNVERIFIED');}
}

/**
 * Explicit profile visibility choice with current raw JSONB compare-and-set.
 * An unknown object is repairable only by explicit user choice; malformed
 * roots cannot be silently replaced.
 */
export async function updateProfileVisibilityAction(input:VisibilityChange,expectedUserId:string){
 const fail=(error:string)=>({success:false as const,error});
 if(process.env.VERCEL_ENV==='preview')return fail('PREVIEW_READ_ONLY');
 const intent=parseVisibilityChange(input);
 if(!intent)return fail('INVALID_REQUEST');
 try{
  const db=await getSupabaseServerClient();
  const {data:{user},error:authError}=await db.auth.getUser();
  if(authError||!user)return fail('FORBIDDEN');
  if(typeof expectedUserId!=='string'||expectedUserId!==user.id)return fail('SESSION_CHANGED');
  const current=await db.from('profiles').select('id,privacy_prefs').eq('id',user.id).maybeSingle();
  if(current.error||current.data?.id!==user.id||current.data.privacy_prefs===undefined)return fail('PREFERENCES_UNVERIFIED');
  const raw=current.data.privacy_prefs,plan=visibilityChangePlan(raw,intent);
  if(!plan)return fail('PREFERENCES_UNVERIFIED');
  if(plan.kind==='unchanged')return {success:true as const,privacy:plan.privacy};
  if(plan.kind==='conflict')return fail('PREFERENCES_CHANGED');
  let query=db.from('profiles').update({privacy_prefs:plan.merged}).eq('id',user.id);
  query=raw===null?query.is('privacy_prefs',null):query.eq('privacy_prefs',JSON.stringify(raw));
  const result=await query.select('id,privacy_prefs').maybeSingle();
  if(result.error)return fail('PREFERENCES_UNVERIFIED');
  if(result.data===null)return fail('PREFERENCES_CHANGED');
  if(result.data?.id!==user.id||!samePreferenceJson(result.data.privacy_prefs,plan.merged)||profileVisibilityState(result.data.privacy_prefs)!==intent.value)return fail('PREFERENCES_UNVERIFIED');
  revalidatePath(`/profile/${user.id}`);
  return {success:true as const,privacy:{profileVisibility:intent.value}};
 }catch{return fail('PREFERENCES_UNVERIFIED');}
}

/**
 * Set or clear the expected signed-in account's avatar. Cleanup is restricted to
 * the confirmed previous owned object, never to arbitrary contents of a folder.
 */
export async function updateAvatarAction(avatarUrl: string | null, expectedUserId: string, expectedAvatarUrl: string | null) {
  const failed = (error: string) => ({success:false as const,error});
  if (process.env.VERCEL_ENV === 'preview') return failed('PREVIEW_READ_ONLY');
  if ((avatarUrl !== null && typeof avatarUrl !== 'string') ||
      (expectedAvatarUrl !== null && typeof expectedAvatarUrl !== 'string')) return failed('INVALID_REQUEST');

  try {
    const supabase = await getSupabaseServerClient();
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if (authError || !user) return failed('FORBIDDEN');
    if (typeof expectedUserId !== 'string' || expectedUserId !== user.id) return failed('SESSION_CHANGED');

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const newPath = avatarUrl === null ? null : ownedAvatarObjectPath(avatarUrl,supabaseUrl,user.id);
    if (avatarUrl !== null && !newPath) return failed('INVALID_AVATAR');

    const current = await supabase.from('profiles').select('id,avatar_url').eq('id',user.id).maybeSingle();
    if (current.error || !current.data || current.data.id !== user.id ||
        (current.data.avatar_url !== null && typeof current.data.avatar_url !== 'string')) return failed('AVATAR_UNVERIFIED');
    const previous = current.data.avatar_url;
    // An empty legacy avatar was displayed by the UI as no picture.
    if ((previous || null) !== expectedAvatarUrl) return failed('AVATAR_CHANGED');
    if (previous === avatarUrl) return {success:true as const,cleanup:'not_needed' as const};

    if (newPath) {
      const {data,error}=await supabase.storage.from(AVATAR_BUCKET).exists(newPath);
      if (error || data !== true) return failed('AVATAR_OBJECT_UNVERIFIED');
    }

    // Compare-and-set the exact persisted previous value, including legacy empty string.
    let update = supabase.from('profiles').update({avatar_url:avatarUrl,updated_at:new Date().toISOString()}).eq('id',user.id);
    update = previous === null ? update.is('avatar_url',null) : update.eq('avatar_url',previous);
    const saved = await update.select('id,avatar_url').maybeSingle();
    if (saved.error || !saved.data || saved.data.id !== user.id || saved.data.avatar_url !== avatarUrl) return failed('AVATAR_UNVERIFIED');

    const oldPath = ownedAvatarObjectPath(previous,supabaseUrl,user.id);
    let cleanup: 'not_needed'|'removed'|'retained' = 'not_needed';
    if (oldPath && oldPath !== newPath) {
      cleanup = 'retained';
      try {
        // A second auth and exact persisted-value check precede any irreversible
        // operation. Do not remove if another request changed the selected image.
        const latestAuth=await supabase.auth.getUser();
        if (!latestAuth.error && latestAuth.data.user?.id===user.id) {
          const latest=await supabase.from('profiles').select('id,avatar_url').eq('id',user.id).maybeSingle();
          if (!latest.error && latest.data?.id===user.id && latest.data.avatar_url===avatarUrl) {
            const removed=await supabase.storage.from(AVATAR_BUCKET).remove([oldPath]);
            const filename=oldPath.slice(user.id.length+1);
            if (!removed.error && Array.isArray(removed.data) &&
                removed.data.some(file=>file.name===oldPath||file.name===filename)) cleanup='removed';
          }
        }
      } catch {
        // The profile change is already verified. Never claim cleanup or retry an
        // unverified destructive request; leave the old object for safe review.
      }
    }

    revalidatePath('/profile');
    revalidatePath(`/profile/${user.id}`);
    return {success:true as const,cleanup};
  } catch {
    return failed('AVATAR_UNVERIFIED');
  }
}

/**
 * Server Action: Reports content (topic, comment, or user).
 */
export async function reportContentAction(reportData: {
  targetId: string;
  targetType: 'topic' | 'comment' | 'user';
  reason: string;
  description?: string;
}) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  if (!reportData || !['topic','comment','user'].includes(reportData.targetType) || typeof reportData.targetId!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reportData.targetId) || typeof reportData.reason!=='string' || !reportData.reason.trim()) return {success:false,error:'Geçersiz bildirim / Invalid report.'};
  const supabase = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Bildirimde bulunmak için lütfen oturum açın.' };
  }

  const { error } = await supabase
    .from('reports')
    .insert({
      id: generateUUID(),
      reporter_id: user.id,
      target_id: reportData.targetId,
      target_type: reportData.targetType,
      reason: [reportData.reason?.trim(),reportData.description?.trim()].filter(Boolean).join(' — ').slice(0,1500),
      ...(reportData.targetType==='topic'?{topic_id:reportData.targetId}:reportData.targetType==='comment'?{comment_id:reportData.targetId}:{}),
      status: 'pending',
      created_at: new Date().toISOString()
    });

  if (error) {
    console.error('Error submitting report:', error);
    return { success: false, error: 'Bildirim kaydedilemedi / Could not submit report.' };
  }

  return { success: true };
}

/**
 * Fetches total and active visitor statistics.
 */
export async function getVisitorStats() {
  try {
    const { count: totalCount, error: totalError } = await supabaseServer
      .from('visitors')
      .select('*', { count: 'exact', head: true });

    if (totalError) {
      console.error('Failed to fetch total visitors:', totalError);
    }

    const { count: activeCount, error: activeError } = await supabaseServer
      .from('visitors')
      .select('*', { count: 'exact', head: true })
      .gt('last_seen', new Date(Date.now() - 5 * 60 * 1000).toISOString());

    if (activeError) {
      console.error('Failed to fetch active visitors:', activeError);
    }
    
    return { 
      total_visitors: totalCount || 0,
      active_visitors: activeCount || 0,
      available: !totalError && !activeError && typeof totalCount === 'number' && typeof activeCount === 'number'
    };
  } catch (err) {
    return { total_visitors: 0, active_visitors: 0, available: false };
  }
}

/**
 * Server Action: Records or updates a visitor activity heartbeat using a device ID.
 */
export async function recordVisitor(deviceId: string) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  if (!deviceId) return { success: false };

  try {
    const { error } = await supabaseServer
      .from('visitors')
      .upsert(
        { device_id: deviceId, last_seen: new Date().toISOString() },
        { onConflict: 'device_id' }
      );

    if (error) {
      console.error('Error recording visitor:', error);
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Visitor record error' };
  }
}

/**
 * Sets the requested follow state for the verified current UI account.
 * An unknown relationship state never becomes permission to mutate.
 */
export async function toggleFollowAction(targetUserId: string, expectedUserId: string, desiredFollowing: boolean) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  if (typeof targetUserId !== 'string' || !targetUserId || typeof desiredFollowing !== 'boolean') {
    return { success: false, error: 'Geçersiz takip isteği / Invalid follow request.' };
  }
  const supabaseUserClient = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser();
  if (authError || !user || user.id !== expectedUserId) {
    return { success: false, error: 'Hesap doğrulanamadı / Account could not be verified.' };
  }
  if (user.id === targetUserId) return { success: false, error: 'Kendinizi takip edemezsiniz / You cannot follow yourself.' };

  const serviceClient = getSupabaseServer();
  const unverified = { success: false, error: 'Takip durumu doğrulanamadı / Follow status could not be verified.' };
  try {
    const current = await readFollowRelationship(serviceClient, user.id, targetUserId);
    if (!current.known) return unverified;
    const { columns } = current;
    if (Boolean(current.row) === desiredFollowing) return { success: true, following: desiredFollowing };

    if (!desiredFollowing) {
      const { error } = await serviceClient.from('follows').delete()
        .eq('id', current.row!.id).eq(columns.actor, user.id).eq(columns.target, targetUserId);
      if (error) return unverified;
      const confirmed = await readFollowRelationship(serviceClient, user.id, targetUserId, columns);
      if (!confirmed.known || confirmed.row) return unverified;
    } else {
      const followId = generateUUID();
      const { error } = await serviceClient.from('follows').insert({
        id: followId, [columns.actor]: user.id, [columns.target]: targetUserId,
        created_at: new Date().toISOString()
      });
      if (error && error.code !== '23505') return unverified;
      const confirmed = await readFollowRelationship(serviceClient, user.id, targetUserId, columns);
      if (!confirmed.known || !confirmed.row) return unverified;
      if (!error && confirmed.row.id === followId) {
        try {
          const { data: senderProfile } = await serviceClient
            .from('profiles')
            .select('full_name, username')
            .eq('id', user.id)
            .maybeSingle();
          const senderName = senderProfile?.full_name || senderProfile?.username || user.email?.split('@')[0] || 'Bir üye';
          if (await recipientWantsNotification(serviceClient, targetUserId, 'follow')) await serviceClient.from('notifications').insert({
            id: generateUUID(),
            user_id: targetUserId,
            sender_id: user.id,
            type: 'follow',
            title: 'Yeni Takipçi',
            body: `${senderName} sizi takip etmeye başladı.`,
            content: `${senderName} sizi takip etmeye başladı.`,
            data: { link: `/profile/${user.id}` },
            created_at: new Date().toISOString()
          });
        } catch (notifErr) {
          console.warn('Could not create follow notification:', notifErr);
        }
      }
    }
    revalidatePath(`/profile/${targetUserId}`);
    revalidatePath(`/profile/${user.id}`);
    return { success: true, following: desiredFollowing };
  } catch {
    return unverified;
  }
}

/**
 * Resolve a verified conversation-bound stored object to a short-lived private playback URL.
 * A historical public URL is only an object identifier, never a browser response or fetch target.
 */
async function resolveServerAudioUrl(audioPath: string | null | undefined, serviceClient: any, conversationId: string): Promise<string> {
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const file = voiceObjectPath(audioPath, conversationId, configuredUrl);
  if (!file) return '';
  try {
    if (serviceClient?.storage) {
      const { data, error } = await serviceClient.storage
        .from('voice-messages')
        .createSignedUrl(file, VOICE_SIGNED_TTL_SECONDS);
      if (!error && isSignedVoiceUrl(data?.signedUrl, configuredUrl, file)) return data.signedUrl;
    }
  } catch {}
  return '';
}

/**
 * Sends canonical text only and acknowledges an exact persisted message.
 */
export async function sendMessageAction(params: {
  expectedUserId: string;
  conversationId: string;
  content: string;
  messageType?: 'text' | 'audio' | 'voice' | 'image' | 'file';
  audioUrl?: string | null;
  duration?: number;
  messageId?: string;
}) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  const unverified={success:false as const,error:'Mesaj kaydı doğrulanamadı / Message could not be verified.'};
  if(!params||typeof params.content!=='string')return unverified;
  const {conversationId,content,messageType='text',audioUrl,messageId}=params;
  if(audioUrl||messageType!=='text'||containsRecordedAudioAttachment(content))return {success:false,error:'VOICE_MESSAGES_DISABLED'};
  const isId=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  if(!isId(conversationId)||(messageId!==undefined&&!isId(messageId))||!content.trim()||content.length>20000)return unverified;

  const supabaseUserClient=await getSupabaseServerClient();
  const {data:{user},error:authError}=await supabaseUserClient.auth.getUser();
  if(authError||!user)return {success:false,error:'Mesaj göndermek için oturum açmalısınız.'};
  if(params.expectedUserId!==user.id)return {success:false,error:'SESSION_CHANGED'};

  const id=messageId||generateUUID(),now=new Date().toISOString(),text=content.trim();
  const serviceClient=getSupabaseServer();
  try{
    const {data:conv,error:convError}=await serviceClient.from('conversations').select('id').eq('id',conversationId).maybeSingle();
    if(convError||conv?.id!==conversationId)return unverified;
    // Privileged writes and receipts require a fresh exact membership proof.
    // These checks narrow the race window; they are not a transaction or a
    // membership lock and never authorize a compensating delete.
    const membershipVerified=async()=>{
      const {data:member,error:memberError}=await serviceClient.from('conversation_members')
        .select('conversation_id,user_id').eq('conversation_id',conversationId).eq('user_id',user.id).maybeSingle();
      return !memberError&&member?.conversation_id===conversationId&&member.user_id===user.id;
    };
    if(!await membershipVerified())return unverified;

    const fields='id,conversation_id,sender_id,content,created_at,read_at';
    const read=()=>serviceClient.from('messages').select(fields).eq('id',id).eq('conversation_id',conversationId).eq('sender_id',user.id).maybeSingle();
    const checked=(row:Record<string,unknown>|null|undefined)=>{
      if(!row||row.id!==id||row.conversation_id!==conversationId||row.sender_id!==user.id||row.content!==text||
        typeof row.created_at!=='string'||!Number.isFinite(Date.parse(row.created_at)))return null;
      return {id,conversation_id:conversationId,sender_id:user.id,content:text,created_at:row.created_at,
        read_at:typeof row.read_at==='string'?row.read_at:null,message_type:'text' as const,is_voice_message:false};
    };
    const before=await read();
    if(before.error||before.data===undefined)return unverified;
    if(before.data!==null){
      const message=checked(before.data);
      return message&&await membershipVerified()?{success:true as const,message}:unverified;
    }
    if(!await membershipVerified())return unverified;
    const payload={id,conversation_id:conversationId,sender_id:user.id,content:text,created_at:now};
    const {data:inserted,error:insertError}=await serviceClient.from('messages').insert(payload).select(fields).maybeSingle();
    const message=insertError?null:checked(inserted);
    if(!message){
      if(!await membershipVerified())return unverified;
      const confirmed=await read();
      const recovered=confirmed.error?null:checked(confirmed.data);
      return recovered&&await membershipVerified()?{success:true as const,message:recovered}:unverified;
    }

    // A write may have persisted while membership changed; withhold success
    // and optional effects. An explicit later retry of the same ID can recover
    // the event if the actor is authorized again, without adding duplicates.
    if(!await membershipVerified())return unverified;
    try{
      await serviceClient.from('conversations').update({updated_at:now}).eq('id',conversationId);
    }catch{}

    try{
      const {data:members,error:membersError}=await serviceClient.from('conversation_members')
        .select('conversation_id,user_id').eq('conversation_id',conversationId).neq('user_id',user.id);
      if(!membersError&&Array.isArray(members)){
        const recipients=new Set(members.filter(row=>row.conversation_id===conversationId&&isId(row.user_id)&&row.user_id!==user.id).map(row=>row.user_id));
        const {data:sender,error:senderError}=await serviceClient.from('profiles').select('id,full_name,username').eq('id',user.id).maybeSingle();
        const senderName=!senderError&&sender?.id===user.id?(sender.full_name||sender.username||'Bir üye'):'Bir üye';
        for(const recipientId of recipients){
          if(!(await recipientWantsNotification(serviceClient,recipientId,'message')))continue;
          if(!await membershipVerified())return unverified;
          await serviceClient.from('notifications').insert({
            id:uuidv5(JSON.stringify(['engelsizforum-dm-notification',id,recipientId]),uuidv5.URL),
            user_id:recipientId,sender_id:user.id,type:'message',title:'Yeni Doğrudan Mesaj',
            body:`${senderName} size bir mesaj gönderdi.`,content:`${senderName} size bir mesaj gönderdi.`,
            data:{conversation_id:conversationId,link:`/messages?userId=${user.id}`},created_at:now,
          });
        }
      }
    }catch{}
    return await membershipVerified()?{success:true as const,message}:unverified;
  }catch{return unverified;}
}

/**
 * Server Action: Finds or creates a direct conversation between current user and target user.
 */
export async function createOrGetConversationAction(targetUserId: string, expectedUserId: string) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  const unverified={success:false as const,error:'Sohbet doğrulanamadı / Direct conversation could not be verified.'};
  const target=parseDirectChatTarget(targetUserId);
  if(!target)return unverified;
  const supabaseUserClient=await getSupabaseServerClient();
  const {data:{user},error:authError}=await supabaseUserClient.auth.getUser();
  if(authError||!user)return {success:false,error:'Sohbet başlatmak için oturum açmalısınız.'};
  if(expectedUserId!==user.id)return {success:false,error:'SESSION_CHANGED'};
  if(!isDirectChatId(user.id))return unverified;

  const db=getSupabaseServer(),actor=user.id;
  try{
    // Exactly the requested identifier, one unambiguous active target.
    const {data:profile,error:profileError}=await db.from('profiles')
      .select('id,username,full_name,avatar_url,last_seen_at,account_status')
      .eq(target.kind==='id'?'id':'username',target.value).maybeSingle();
    if(profileError||!profile||!matchesDirectChatTarget(target,profile)||(profile.account_status!=='active'&&profile.account_status!==null))return unverified;
    const other=profile.id as string;
    if(other.toLowerCase()===actor.toLowerCase())return {success:false,error:'Kendinizle sohbet başlatamazsınız.'};
    const optional=(value:unknown)=>typeof value==='string'?value:null;
    const otherUser={id:other,username:optional(profile.username)||'',full_name:optional(profile.full_name),avatar_url:optional(profile.avatar_url),last_seen_at:optional(profile.last_seen_at)};

    // Only use a complete, exact actor/target membership lookup. Do not treat
    // a failed/capped lookup as absence and create duplicate conversations.
    const exactIds=(result:{data:unknown;error:unknown;count:number|null},owner:string):string[]|null=>{
      if(result.error||!Array.isArray(result.data)||result.count!==result.data.length)return null;
      const ids:string[]=[];
      for(const row of result.data){if(!row||row.user_id!==owner||!isDirectChatId(row.conversation_id)||ids.includes(row.conversation_id))return null;ids.push(row.conversation_id);}
      return ids;
    };
    const verifyPair=async(id:string):Promise<'direct'|'group'|'unverified'>=>{
      const {data:conversation,error:conversationError}=await db.from('conversations').select('id').eq('id',id).maybeSingle();
      if(conversationError||conversation?.id!==id)return 'unverified';
      const {data:members,error,count}=await db.from('conversation_members').select('conversation_id,user_id',{count:'exact'}).eq('conversation_id',id);
      if(error||!Array.isArray(members)||count!==members.length)return 'unverified';
      const ids=new Set<string>();
      for(const row of members){if(!row||row.conversation_id!==id||!isDirectChatId(row.user_id)||ids.has(row.user_id))return 'unverified';ids.add(row.user_id);}
      if(!ids.has(actor)||!ids.has(other))return 'unverified';
      return ids.size===2?'direct':'group';
    };
    const own=await db.from('conversation_members').select('conversation_id,user_id',{count:'exact'}).eq('user_id',actor);
    const ownIds=exactIds(own,actor);
    if(!ownIds)return unverified;
    if(ownIds.length){
      const common=await db.from('conversation_members').select('conversation_id,user_id',{count:'exact'}).eq('user_id',other).in('conversation_id',ownIds);
      const candidates=exactIds(common,other);
      if(!candidates||candidates.some(id=>!ownIds.includes(id))||candidates.length>100)return unverified;
      for(const id of candidates){
        const pair=await verifyPair(id);
        if(pair==='unverified')return unverified;
        if(pair==='direct')return {success:true as const,conversationId:id,otherUser,isNew:false};
        // A verified group is not the requested one-to-one conversation.
      }
    }
    const newId=generateUUID(),now=new Date().toISOString();
    if(!isDirectChatId(newId))return unverified;
    const inserted=await db.from('conversations').insert({id:newId,created_at:now,updated_at:now}).select('id').maybeSingle();
    if(inserted.error||inserted.data?.id!==newId)return unverified;
    const pairRows=[{conversation_id:newId,user_id:actor,joined_at:now},{conversation_id:newId,user_id:other,joined_at:now}];
    const membership=await db.from('conversation_members').insert(pairRows).select('conversation_id,user_id');
    if(membership.error||!Array.isArray(membership.data)||membership.data.length!==2)return unverified;
    const receiptIds=new Set(membership.data.filter(row=>row?.conversation_id===newId).map(row=>row.user_id));
    if(receiptIds.size!==2||!receiptIds.has(actor)||!receiptIds.has(other)||await verifyPair(newId)!=='direct')return unverified;
    // Separate statements cannot be made transactional here. On ambiguous
    // failure leave state unverified, never issue a blind compensating DELETE.
    return {success:true as const,conversationId:newId,otherUser,isNew:true};
  }catch{return unverified;}
}

/**
 * Server Action: Fetches all messages for a specific conversation safely with auth & membership checks.
 */
export async function getConversationMessagesAction(conversationId: string, expectedUserId: string) {
  if (!isDirectChatId(conversationId)) return { success: false, error: 'Geçersiz sohbet ID.' };

  const supabaseUserClient = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser();
  if (authError || !user) return { success: false, error: 'Mesajları görmek için oturum açmalısınız.' };
  if (expectedUserId !== user.id) return { success: false, error: 'SESSION_CHANGED' };

  const unverified={success:false as const,error:'Mesajlar doğrulanamadı / Message history could not be verified.'};
  if(!isDirectChatId(user.id))return unverified;
  const serviceClient = getSupabaseServer();

  try {
    // Do not allow an ambiguous or unrelated receipt to authorize a privileged
    // read. The actor and exact conversation must both be known.
    const memberCheck=await serviceClient.from('conversation_members')
      .select('conversation_id,user_id').eq('conversation_id',conversationId).eq('user_id',user.id).maybeSingle();
    if(memberCheck.error||memberCheck.data?.conversation_id!==conversationId||memberCheck.data?.user_id!==user.id)return unverified;
    const conversation=await serviceClient.from('conversations').select('id').eq('id',conversationId).maybeSingle();
    if(conversation.error||conversation.data?.id!==conversationId)return unverified;

    const readMembers=async():Promise<Set<string>|null>=>{
      const result=await serviceClient.from('conversation_members')
        .select('conversation_id,user_id',{count:'exact'}).eq('conversation_id',conversationId);
      if(result.error||!Array.isArray(result.data)||result.count!==result.data.length)return null;
      const members=new Set<string>();
      for(const row of result.data){
        if(!row||row.conversation_id!==conversationId||!isDirectChatId(row.user_id)||members.has(row.user_id))return null;
        members.add(row.user_id);
      }
      return members.has(user.id)?members:null;
    };
    const members=await readMembers();
    if(!members)return unverified;

    // This endpoint has no pagination contract. Never silently present a
    // truncated result as complete history.
    const result=await serviceClient.from('messages')
      .select('id,conversation_id,sender_id,content,read_at,created_at',{count:'exact'})
      .eq('conversation_id',conversationId).order('created_at',{ascending:true});
    if(result.error||!Array.isArray(result.data)||result.count!==result.data.length)return unverified;
    const msgs: {id:string;conversation_id:string;sender_id:string;content:string;read_at:string|null;created_at:string}[]=[];
    const senderByMessage=new Map<string,string>();
    for(const msg of result.data){
      if(!msg||!isDirectChatId(msg.id)||senderByMessage.has(msg.id)||msg.conversation_id!==conversationId||
          !members.has(msg.sender_id)||typeof msg.content!=='string')return unverified;
      senderByMessage.set(msg.id,msg.sender_id);
      msgs.push({id:msg.id,conversation_id:conversationId,sender_id:msg.sender_id,content:msg.content,
        read_at:typeof msg.read_at==='string'?msg.read_at:null,created_at:typeof msg.created_at==='string'?msg.created_at:''});
    }
    // Detect membership changes during history retrieval before returning or
    // looking up legacy audio. This is not a transactional authorization lock.
    const current=await readMembers();
    if(!current||current.size!==members.size||[...members].some(id=>!current.has(id)))return unverified;

    // Existing legacy playback compatibility only; no new recording, storage
    // upload, or provider capability. Foreign/ambiguous metadata is ignored.
    const voiceMap = new Map<string, any>();
    if (msgs.length > 0) {
      const voiceResult=await serviceClient.from('voice_messages')
        .select('id,user_id,conversation_id,audio_url,duration,file_size,mime_type,created_at')
        .eq('conversation_id',conversationId).in('id',[...senderByMessage.keys()]);
      if(!voiceResult.error&&Array.isArray(voiceResult.data)){
        const occurrences=new Map<string,number>();
        for(const vm of voiceResult.data)if(vm&&typeof vm.id==='string')occurrences.set(vm.id,(occurrences.get(vm.id)||0)+1);
        for(const vm of voiceResult.data){
          if(!vm||occurrences.get(vm.id)!==1||vm.conversation_id!==conversationId||
              senderByMessage.get(vm.id)!==vm.user_id||!members.has(vm.user_id))continue;
          const resolvedAudioUrl=await resolveServerAudioUrl(vm.audio_url,serviceClient,conversationId);
          voiceMap.set(vm.id,{id:vm.id,user_id:vm.user_id,conversation_id:conversationId,audio_url:resolvedAudioUrl||null,
            duration:vm.duration,file_size:vm.file_size,mime_type:vm.mime_type,created_at:vm.created_at});
        }
      }
    }
    const enrichedMessages=msgs.map(m=>{
      const vm=voiceMap.get(m.id);
      return vm?{...m,audio_url:vm.audio_url,media_url:vm.audio_url,duration:vm.duration||1,is_voice_message:true,voice:vm}:m;
    });
    return {success:true as const,messages:enrichedMessages};
  }catch{return unverified;}
}

/**
 * Server Action: Fetches conversations and other members for current user.
 */
export async function getUserConversationsAction(expectedUserId: string) {
  const supabaseUserClient = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser();
  if (authError || !user) return { success: false, error: 'Oturum açılmamış.' };
  if (expectedUserId !== user.id) return { success: false, error: 'SESSION_CHANGED' };

  const unverified={success:false as const,error:'Konuşmalar doğrulanamadı / Conversations could not be verified.'};
  if(!isDirectChatId(user.id))return unverified;

  const serviceClient = getSupabaseServer();
  try {
    // A capped, failed, duplicate or foreign owner-membership result is not an
    // authoritative empty or complete inbox.
    const own=await serviceClient.from('conversation_members')
      .select('conversation_id,user_id',{count:'exact'}).eq('user_id',user.id);
    if(own.error||!Array.isArray(own.data)||own.count!==own.data.length)return unverified;
    const convIds=new Set<string>();
    for(const row of own.data){
      if(!row||row.user_id!==user.id||!isDirectChatId(row.conversation_id)||convIds.has(row.conversation_id))return unverified;
      convIds.add(row.conversation_id);
    }
    if(!convIds.size)return {success:true as const,conversations:[]};
    const ids=[...convIds];

    // Verify complete member sets independently of embedded query pagination.
    const membership=await serviceClient.from('conversation_members')
      .select('conversation_id,user_id',{count:'exact'}).in('conversation_id',ids);
    if(membership.error||!Array.isArray(membership.data)||membership.count!==membership.data.length)return unverified;
    const membersById=new Map(ids.map(id=>[id,new Set<string>()]));
    for(const row of membership.data){
      const set=membersById.get(row?.conversation_id);
      if(!set||!isDirectChatId(row?.user_id)||set.has(row.user_id))return unverified;
      set.add(row.user_id);
    }
    if([...membersById.values()].some(set=>!set.has(user.id)))return unverified;

    const result=await serviceClient.from('conversations').select(`
        id,created_at,updated_at,
        members:conversation_members(
          user_id,
          user:profiles(id,username,full_name,avatar_url,last_seen_at)
        ),
        messages:messages(id,conversation_id,content,created_at,sender_id,read_at)
      `,{count:'exact'})
      .in('id',ids)
      .order('created_at',{ascending:false,referencedTable:'messages'})
      .limit(1,{referencedTable:'messages'})
      .order('updated_at',{ascending:false});
    if(result.error||!Array.isArray(result.data)||result.count!==result.data.length||result.data.length!==ids.length)return unverified;

    const seen=new Set<string>();
    const optional=(value:unknown)=>typeof value==='string'?value:null;
    type Other={id:string;username:string;full_name:string|null;avatar_url:string|null;last_seen_at:string|null};
    type Last={id:string;content:string;created_at:string;sender_id:string;read_at:string|null};
    const conversations:{id:string;created_at:string|null;updated_at:string;other_user:Other|null;last_message:Last|null;unread_count:number}[]=[];
    for(const conv of result.data){
      const verified=membersById.get(conv?.id);
      if(!verified||seen.has(conv.id)||!Array.isArray(conv.members)||conv.members.length!==verified.size||!Array.isArray(conv.messages)||conv.messages.length>1)return unverified;
      seen.add(conv.id);
      const nested=new Set<string>();
      let otherUser:Other|null=null,foundOther=false;
      for(const member of conv.members){
        if(!member||!verified.has(member.user_id)||nested.has(member.user_id))return unverified;
        nested.add(member.user_id);
        const raw=member.user;
        if(Array.isArray(raw)&&raw.length>1)return unverified;
        const profile=Array.isArray(raw)?raw[0]??null:raw;
        if(profile===undefined||profile!==null&&profile.id!==member.user_id)return unverified;
        // Keep the existing first-other display for a verified group and the
        // existing deleted-user fallback on a null joined profile.
        if(member.user_id!==user.id&&!foundOther){
          foundOther=true;
          if(profile)otherUser={id:profile.id,username:optional(profile.username)||'',full_name:optional(profile.full_name),avatar_url:optional(profile.avatar_url),last_seen_at:optional(profile.last_seen_at)};
        }
      }
      const msg=conv.messages[0];
      let lastMessage:Last|null=null;
      if(msg){
        if(!isDirectChatId(msg.id)||msg.conversation_id!==conv.id||!verified.has(msg.sender_id)||typeof msg.content!=='string')return unverified;
        lastMessage={id:msg.id,content:msg.content,created_at:optional(msg.created_at)||'',sender_id:msg.sender_id,read_at:optional(msg.read_at)};
      }else if(conv.messages.length)return unverified;
      conversations.push({id:conv.id,created_at:optional(conv.created_at),updated_at:optional(conv.updated_at)||'',other_user:otherUser,last_message:lastMessage,unread_count:0});
    }
    return {success:true as const,conversations};
  } catch {return unverified;}
}

/**
 * Compatibility endpoint for already-open older clients. Recorded voice sending is disabled.
 * No auth-dependent storage access, upload, object deletion, or database write occurs.
 */
export async function sendVoiceMessageAction(_params: {
  expectedUserId: string;
  conversationId: string;
  audioBase64: string;
  mimeType?: string;
  duration?: number;
  messageId?: string;
}) {
  return { success: false as const, error: 'VOICE_MESSAGES_DISABLED' };
}

/**
 * True when the recipient has not turned this notification type off on /tercihler.
 * Unknown lookup state suppresses optional notifications; verified legacy NULL keeps defaults.
 */
async function recipientWantsNotification(serviceClient: ReturnType<typeof getSupabaseServer>, recipientId: string, type: string): Promise<boolean> {
  try {
    const { data, error } = await serviceClient.from('profiles').select('id,notification_prefs').eq('id', recipientId).maybeSingle();
    if (error || data?.id !== recipientId || data.notification_prefs === undefined) return false;
    return wantsNotification(data.notification_prefs, type);
  } catch {
    return false;
  }
}

/**
 * Sends an optional notification for a verified actor-owned discussion event.
 * The user's client verifies the resource before any privileged delivery.
 */
export async function createNotificationAction(payload: {
  type: 'like' | 'comment'; topicId: string; eventId: string; expectedUserId: string
}) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const isId = (value: unknown): value is string => typeof value === 'string' && uuidPattern.test(value);
  const unverified = { success: false, error: 'Bildirim olayı doğrulanamadı / Notification event could not be verified.' };
  if (!payload || !['like','comment'].includes(payload.type) || !isId(payload.topicId) ||
      !isId(payload.eventId) || !isId(payload.expectedUserId)) return unverified;

  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || user.id !== payload.expectedUserId) return unverified;

    const { data: sender, error: senderError } = await supabase.from('profiles')
      .select('id,full_name,username,role,account_status').eq('id',user.id).maybeSingle();
    if (senderError || sender?.id !== user.id ||
        (sender.account_status !== null && sender.account_status !== 'active')) return unverified;

    const { data: topic, error: topicError } = await supabase.from('topics')
      .select('id,title,author_id,category_id,community_id,is_locked').eq('id',payload.topicId).maybeSingle();
    if (topicError || topic?.id !== payload.topicId || !isId(topic.author_id) ||
        typeof topic.title !== 'string') return unverified;
    if (payload.type === 'comment' && (topic.is_locked !== null && typeof topic.is_locked !== 'boolean' ||
        topic.is_locked === true && !['admin','moderator'].includes(sender.role))) return unverified;

    const { data: categories, error: categoryError } = await supabase.from('categories').select('id,parent_id,is_private');
    if (categoryError || !categories ||
        !publicCategoryIds(categories.map(row=>({...row,is_private:row.is_private===null?false:row.is_private}))).has(topic.category_id)) return unverified;
    if (topic.community_id !== null) {
      if (!isId(topic.community_id)) return unverified;
      const { data: group, error: groupError } = await supabase.from('communities')
        .select('id,is_private').eq('id',topic.community_id).maybeSingle();
      if (groupError || group?.id !== topic.community_id ||
          (group.is_private !== null && group.is_private !== false)) return unverified;
    }

    if (payload.type === 'like') {
      const { data: reaction, error } = await supabase.from('reactions')
        .select('id,user_id,topic_id,reaction_type')
        .eq('id',payload.eventId).eq('user_id',user.id).eq('topic_id',topic.id).maybeSingle();
      if (error || reaction?.id !== payload.eventId || reaction.user_id !== user.id ||
          reaction.topic_id !== topic.id || reaction.reaction_type !== 'like') return unverified;
    } else {
      const { data: comment, error } = await supabase.from('comments')
        .select('id,author_id,topic_id,visibility')
        .eq('id',payload.eventId).eq('author_id',user.id).eq('topic_id',topic.id).maybeSingle();
      if (error || comment?.id !== payload.eventId || comment.author_id !== user.id ||
          comment.topic_id !== topic.id || (comment.visibility !== null && comment.visibility !== 'public')) return unverified;
    }
    if (topic.author_id === user.id) return { success: true, skipped: true };

    const serviceClient = getSupabaseServer();
    if (!(await recipientWantsNotification(serviceClient, topic.author_id, payload.type))) {
      return { success: true, skipped: true };
    }

    const senderName = sender.full_name || sender.username || 'Bir üye';
    const verb = payload.type === 'like' ? 'konunuzu beğendi' : 'konunuza cevap yazdı';
    const notificationId = uuidv5(JSON.stringify(['engelsizforum-discussion-notification',payload.type,payload.eventId.toLowerCase()]),uuidv5.URL);
    const { error } = await serviceClient.from('notifications').insert({
      id: notificationId,
      user_id: topic.author_id,
      sender_id: user.id,
      type: payload.type,
      content: `${senderName} "${topic.title}" ${verb}.`,
      is_read: false,
      data: { link: `/discussions/${topic.id}` },
      created_at: new Date().toISOString()
    });
    if (error?.code === '23505') return { success: true, skipped: true };
    if (error) return { success: false, error: 'Bildirim gönderilemedi / Notification could not be sent.' };
    return { success: true };
  } catch {
    return unverified;
  }
}
