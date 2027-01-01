'use server';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { supabaseServer, getSupabaseServer } from '@/lib/supabase-server';
import { generateUUID, slugify, generateUniqueSlug } from '@/lib/utils';
import { REMEMBER_COOKIE, withRememberPreference } from '@/lib/session-persistence';
import { AVATAR_BUCKET, ownedAvatarObjectPath, isAllowedAvatarUrl } from '@/lib/avatar';
import { previewGuardedFetch } from '@/lib/preview-write-guard';
import { containsRecordedAudioAttachment } from '@/lib/recorded-audio-disabled';
import { voiceObjectPath, isSignedVoiceUrl, VOICE_SIGNED_TTL_SECONDS } from '@/lib/dm-voice-url';
import { parsePreferencesWrite, preferencesWriteVerified } from '@/lib/preferences-write-boundary';
import { normalizeNotificationPrefs, normalizePrivacyPrefs, wantsNotification, type NotificationPrefs, type PrivacyPrefs } from '@/lib/preferences';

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
 * Server Action: Creates a new topic safely checking user session.
 */
export async function createTopicAction(formData: {
  title: string;
  categoryId: string;
  content: string;
  tags?: string[];
  communityId?: string;
  isPinned?: boolean;
  isLocked?: boolean;
}) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  if (containsRecordedAudioAttachment(formData.content)) return {success:false,error:'RECORDED_AUDIO_DISABLED'};
  const supabase = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Konu oluşturmak için lütfen oturum açın.' };
  }

  const title = (formData.title || '').trim();
  const categoryId = (formData.categoryId || '').trim();
  const content = (formData.content || '').trim();

  if (title.length < 5) {
    return { success: false, error: 'Başlık en az 5 karakter olmalıdır.' };
  }
  if (!categoryId) {
    return { success: false, error: 'Geçerli bir kategori seçmelisiniz.' };
  }
  if (content.length < 10) {
    return { success: false, error: 'İçerik en az 10 karakter olmalıdır.' };
  }

  if (formData.isPinned || formData.isLocked) {
    const { data: staff, error: staffError } = await supabase.from('profiles').select('role,account_status').eq('id',user.id).maybeSingle();
    if (staffError || !staff || (staff.account_status && staff.account_status !== 'active') || !['admin','moderator'].includes(staff.role)) {
      return { success:false,error:'Bu işlem yalnızca yönetim ekibine açıktır.' };
    }
  }

  const {data:category,error:categoryError}=await supabase.from('categories').select('id').eq('id',categoryId).or('is_private.eq.false,is_private.is.null').maybeSingle();
  if(categoryError||!category)return {success:false,error:'Geçerli bir açık kategori seçin / Choose a public category.'};
  let communityId:string|null=null;
  if(formData.communityId){
    const {data:community}=await supabaseServer.from('communities').select('id,category_id').eq('id',formData.communityId).or('is_private.eq.false,is_private.is.null').maybeSingle();
    const {data:member}=await supabaseServer.from('community_members').select('id').eq('community_id',formData.communityId).eq('user_id',user.id).maybeSingle();
    if(!community||community.category_id!==categoryId||!member)return {success:false,error:'Topluluk üyesi olmalı ve doğru kategoriyi seçmelisiniz / Join the community and select its category.'};
    communityId=community.id;
  }

  const topicId = generateUUID();
  let slug = generateUniqueSlug(title);

  const payload: any = {
    id: topicId,
    title,
    category_id: categoryId,
    ...(communityId?{community_id:communityId}:{}),
    content,
    author_id: user.id,
    slug,
    is_pinned: Boolean(formData.isPinned),
    is_locked: Boolean(formData.isLocked),
    is_solved: false,
    views_count: 0
  };

  let insertedTopic: any = null;
  let lastError: any = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      payload.slug = generateUniqueSlug(title, 8 + attempt * 2);
    }

    const { data, error } = await supabase
      .from('topics')
      .insert(payload)
      .select('id, slug')
      .single();

    if (!error && data) {
      insertedTopic = data;
      lastError = null;
      break;
    }

    lastError = error;

    const isSlugCollision = error?.message?.includes('topics_slug_key') || 
                            error?.message?.includes('duplicate key') || 
                            error?.code === '23505';

    if (!isSlugCollision) {
      if(communityId) break;
      // Fallback to threads
      const { data: thData, error: threadErr } = await supabase
        .from('threads')
        .insert(payload)
        .select('id, slug')
        .single();

      if (!threadErr && thData) {
        insertedTopic = thData;
        lastError = null;
        break;
      }
      if (threadErr) lastError = threadErr;
    }
  }

  if (lastError && !insertedTopic) {
    console.error('Error inserting topic in createTopicAction:', lastError);
    return { success: false, error: lastError.message || 'Konu kaydedilemedi.' };
  }

  revalidatePath('/discussions');
  revalidatePath(`/category/${categoryId}`);
  revalidatePath('/');

  return { success: true, topicId: insertedTopic?.id || topicId, slug: insertedTopic?.slug || payload.slug };
}

/**
 * Server Action: Creates a reply comment to a topic safely verifying user session.
 */
export async function createCommentAction(formData: {
  topicId: string;
  content: string;
  parentCommentId?: string | null;
}) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  if (containsRecordedAudioAttachment(formData.content)) return {success:false,error:'RECORDED_AUDIO_DISABLED'};
  const supabase = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Yorum yazmak için lütfen oturum açın.' };
  }

  const topicId = (formData.topicId || '').trim();
  const content = (formData.content || '').trim();

  if (!topicId) {
    return { success: false, error: 'Geçersiz tartışma konusu.' };
  }
  if (!content) {
    return { success: false, error: 'Yorum içeriği boş bırakılamaz.' };
  }

  const commentId = generateUUID();
  const payload = {
    id: commentId,
    topic_id: topicId,
    author_id: user.id,
    content,
    parent_comment_id: formData.parentCommentId || null
  };

  const { error: commentErr } = await supabase
    .from('comments')
    .insert(payload);

  if (commentErr) {
    // Fallback for posts view
    const { error: postErr } = await supabase.from('posts').insert(payload);
    if (postErr) {
      return { success: false, error: commentErr.message || 'Cevap gönderilemedi.' };
    }
  }

  revalidatePath(`/discussions/${topicId}`);
  return { success: true, commentId };
}

/**
 * Server Action: Deletes a topic if the user is its author or a staff member.
 * Removes the row from both `topics` and the legacy `threads` store (which may be a
 * separate table in some databases) and verifies that nothing is left behind, so a
 * deleted topic cannot keep appearing in listings.
 */
export async function deleteTopicAction(topicId: string) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  if (!topicId) {
    return { success: false, error: 'Geçersiz konu.' };
  }

  const supabase = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Bu işlem için oturum açmalısınız.' };
  }

  try {
    const serviceClient = getSupabaseServer();
    const [topicLookup, threadLookup, profileLookup] = await Promise.all([
      serviceClient.from('topics').select('author_id').eq('id', topicId).maybeSingle(),
      serviceClient.from('threads').select('author_id').eq('id', topicId).maybeSingle(),
      serviceClient.from('profiles').select('role,account_status').eq('id', user.id).maybeSingle(),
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
    if (!topicRow && !threadRow) return { success: false, error: 'Konu bulunamadı veya zaten silinmiş.' };

    const profile = profileLookup.error ? null : profileLookup.data;
    // The existing staff-access contract tolerates legacy NULL account status, but
    // an explicitly non-active account or a failed profile lookup grants no staff authority.
    const isStaff = Boolean(profile && (profile.account_status == null || profile.account_status === 'active') &&
      (profile.role === 'admin' || profile.role === 'moderator'));
    const ownsEveryRow = [topicRow, threadRow].filter(Boolean).every(row => row?.author_id === user.id);
    if (!isStaff && !ownsEveryRow) {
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
      const current = await serviceClient.from('threads').select('author_id').eq('id', topicId).maybeSingle();
      if (current.error && !missingLegacyRelation(current.error)) {
        return { success: false, error: 'Eski konu kaydı doğrulanamadı.' };
      }
      if (!current.error && current.data) {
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

/**
 * Server Action: Toggles a topic reaction for the authenticated user.
 */
export async function toggleReactionAction(topicId: string, emoji = '👍') {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  const supabase = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Beğenmek için giriş yapmalısınız.' };
  }

  const { data: existing } = await supabase
    .from('reactions')
    .select('id')
    .eq('topic_id', topicId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) {
    const {error} = await supabase.from('reactions').delete().eq('id', existing.id);
    if(error) return {success:false,error:error.message};
    return { success: true, reacted: false };
  } else {
    const {error} = await supabase.from('reactions').insert({
      id: generateUUID(),
      topic_id: topicId,
      user_id: user.id,
      emoji
    });
    if(error) return {success:false,error:error.message};
    return { success: true, reacted: true };
  }
}

/**
 * Server Action: Updates user profile details securely with validation.
 */
export async function updateProfileServerAction(profileData: {
  username?: string;
  fullName?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  accessibilityPrefs?: any;
  notificationPrefs?: any;
}) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  const supabase = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Profil güncellemek için oturum açmalısınız.' };
  }

  const updates: any = {
    updated_at: new Date().toISOString()
  };

  if (profileData.username !== undefined && profileData.username !== null) {
    const cleanUsername = profileData.username.trim();
    if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
      return { success: false, error: 'Kullanıcı adı 3–30 küçük harf, rakam veya alt çizgi olmalıdır / Use 3–30 lowercase letters, digits or underscores.' };
    }
    updates.username = cleanUsername;
  }

  if (profileData.fullName !== undefined) {
    if ((profileData.fullName?.trim().length||0)>70) return {success:false,error:'Ad soyad en fazla 70 karakter / Full name must be at most 70 characters.'};
    updates.full_name = profileData.fullName?.trim() || null;
  }

  if (profileData.bio !== undefined) {
    if ((profileData.bio?.trim().length||0)>300) return {success:false,error:'Biyografi en fazla 300 karakter / Biography must be at most 300 characters.'};
    updates.bio = profileData.bio?.trim() || null;
  }

  if (profileData.avatarUrl !== undefined) {
    const nextAvatar = profileData.avatarUrl?.trim() || null;
    const { data: current } = await supabase.from('profiles').select('avatar_url').eq('id', user.id).maybeSingle();
    if (!isAllowedAvatarUrl(nextAvatar, { supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '', userId: user.id, currentUrl: current?.avatar_url })) {
      return { success: false, error: 'Profil resmi yalnızca bu sayfadaki "Fotoğraf yükle" ile eklenebilir.' };
    }
    updates.avatar_url = nextAvatar;
  }

  if (profileData.accessibilityPrefs !== undefined) {
    updates.accessibility_prefs = profileData.accessibilityPrefs;
  }

  if (profileData.notificationPrefs !== undefined) {
    updates.notification_prefs = profileData.notificationPrefs;
  }

  const { data: updatedProfile, error: updateError } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id).select('id').maybeSingle();

  if (updateError || !updatedProfile) {
    console.error('Error updating profile in server action:', updateError);
    return { success: false, error: updateError?.message || 'Profil güncellenemedi.' };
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
  { success: true; notifications: NotificationPrefs; privacy: PrivacyPrefs } | { success: false; error: string }
> {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return { success: false, error: 'FORBIDDEN' };
    if (typeof expectedUserId !== 'string' || expectedUserId !== user.id) return { success: false, error: 'SESSION_CHANGED' };
    const { data, error } = await supabase.from('profiles').select('id,notification_prefs,privacy_prefs').eq('id', user.id).maybeSingle();
    if (error || !data || data.id !== user.id) return { success: false, error: 'PREFERENCES_UNVERIFIED' };
    return {
      success: true,
      notifications: normalizeNotificationPrefs(data.notification_prefs),
      privacy: normalizePrivacyPrefs(data.privacy_prefs),
    };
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
 * Server Action: Toggles following a user safely on the server side with privilege fallback.
 */
export async function toggleFollowAction(targetUserId: string) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  if (!targetUserId) {
    return { success: false, error: 'Geçersiz kullanıcı hedefi.' };
  }

  const supabaseUserClient = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Kullanıcıyı takip etmek için oturum açmalısınız.' };
  }

  if (user.id === targetUserId) {
    return { success: false, error: 'Kendinizi takip edemezsiniz.' };
  }

  const serviceClient = getSupabaseServer();

  let isFollowing = false;
  let followRecordId: string | null = null;

  try {
    const { data: existing } = await serviceClient
      .from('follows')
      .select('id')
      .eq('follower_id', user.id)
      .eq('following_id', targetUserId)
      .maybeSingle();

    if (existing) {
      isFollowing = true;
      followRecordId = existing.id;
    }
  } catch (err) {
    try {
      const { data: existingAlt } = await serviceClient
        .from('follows')
        .select('id')
        .eq('user_id', user.id)
        .eq('target_id', targetUserId)
        .maybeSingle();
      if (existingAlt) {
        isFollowing = true;
        followRecordId = existingAlt.id;
      }
    } catch {}
  }

  if (isFollowing) {
    // Unfollow
    let deleteErr: any = null;
    if (followRecordId) {
      const { error } = await serviceClient.from('follows').delete().eq('id', followRecordId);
      deleteErr = error;
    } else {
      const { error } = await serviceClient
        .from('follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', targetUserId);
      deleteErr = error;
    }

    if (deleteErr) {
      console.error('Error deleting follow:', deleteErr);
      return { success: false, error: deleteErr.message || 'Takip bırakılamadı.' };
    }

    revalidatePath(`/profile/${targetUserId}`);
    revalidatePath(`/profile/${user.id}`);
    return { success: true, following: false };
  } else {
    // Follow
    const followId = generateUUID();
    const payload: any = {
      id: followId,
      follower_id: user.id,
      following_id: targetUserId,
      created_at: new Date().toISOString()
    };

    let insertErr = null;
    const { error } = await serviceClient.from('follows').insert(payload);
    insertErr = error;

    if (insertErr && (insertErr.code === '42703' || insertErr.message?.includes('column'))) {
      const altPayload = {
        id: followId,
        user_id: user.id,
        target_id: targetUserId,
        created_at: new Date().toISOString()
      };
      const { error: altErr } = await serviceClient.from('follows').insert(altPayload);
      insertErr = altErr;
    }

    if (insertErr && insertErr.code !== '23505') {
      console.error('Error inserting follow:', insertErr);
      return { success: false, error: insertErr.message || 'Takip edilemedi.' };
    }

    // Send notification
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

    revalidatePath(`/profile/${targetUserId}`);
    revalidatePath(`/profile/${user.id}`);
    return { success: true, following: true };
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
 * Server Action: Sends a direct message with strict membership and conversation-bound signed URL resolution.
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
  const { conversationId, content, messageType = 'text', audioUrl, duration, messageId } = params;
  // Upload voice through the dedicated server action only; never let a caller reference or delete another audio object.
  if (audioUrl || messageType !== 'text' || containsRecordedAudioAttachment(content)) return {success:false,error:'VOICE_MESSAGES_DISABLED'};
  if (!conversationId || typeof content !== 'string' || !content.trim() || content.length>20000) {
    return { success: false, error: 'Mesaj içeriği boş olamaz.' };
  }

  const supabaseUserClient = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Mesaj göndermek için oturum açmalısınız.' };
  }

  if (params.expectedUserId !== user.id) return { success: false, error: 'SESSION_CHANGED' };

  const serviceClient = getSupabaseServer();
  const id = messageId || generateUUID();
  const now = new Date().toISOString();

  // 1. Verify conversation exists and sender is ALREADY a member (No auto-joining)
  try {
    const { data: conv } = await serviceClient
      .from('conversations')
      .select('id')
      .eq('id', conversationId)
      .maybeSingle();

    if (!conv) {
      return { success: false, error: 'Sohbet bulunamadı.' };
    }

    const { data: member } = await serviceClient
      .from('conversation_members')
      .select('conversation_id')
      .eq('conversation_id', conversationId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!member) {
      return { success: false, error: 'Bu sohbete mesaj gönderme yetkiniz yok.' };
    }
  } catch (convErr: any) {
    console.error('Conversation membership verification error:', convErr);
    return { success: false, error: 'Sohbet üyelik kontrolü başarısız oldu.' };
  }

  // 2. Insert message with canonical schema columns only (no audio_url in messages table)
  const fullPayload: any = {
    id,
    conversation_id: conversationId,
    sender_id: user.id,
    content: content.trim(),
    created_at: now,
  };

  const { data: inserted, error: insertError } = await serviceClient
    .from('messages')
    .insert(fullPayload)
    .select('*')
    .maybeSingle();

  if (insertError) {
    console.error('Error inserting message via server action:', insertError);
    return { success: false, error: insertError.message || 'Mesaj iletilemedi.' };
  }

  // 3. Update conversation updated_at
  try {
    await serviceClient
      .from('conversations')
      .update({ updated_at: now })
      .eq('id', conversationId);
  } catch {}

  // 4. Send notification to conversation participants
  try {
    const { data: otherMembers } = await serviceClient
      .from('conversation_members')
      .select('user_id')
      .eq('conversation_id', conversationId)
      .neq('user_id', user.id);

    if (otherMembers && otherMembers.length > 0) {
      const { data: senderProfile } = await serviceClient
        .from('profiles')
        .select('full_name, username')
        .eq('id', user.id)
        .maybeSingle();
      const senderName = senderProfile?.full_name || senderProfile?.username || 'Bir üye';

      for (const other of otherMembers) {
        if (!other?.user_id) continue;
        if (!(await recipientWantsNotification(serviceClient, other.user_id, 'message'))) continue;
        await serviceClient.from('notifications').insert({
          id: generateUUID(),
          user_id: other.user_id,
          sender_id: user.id,
          type: 'message',
          title: 'Yeni Doğrudan Mesaj',
          body: `${senderName} size bir mesaj gönderdi.`,
          content: `${senderName} size bir mesaj gönderdi.`,
          data: { conversation_id: conversationId, link: `/messages?userId=${user.id}` },
          created_at: now,
        });
      }
    }
  } catch (notifErr) {
    console.warn('Could not generate message notification:', notifErr);
  }

  return { success:true,message:{...(inserted||fullPayload),message_type:'text',is_voice_message:false} };
}

/**
 * Server Action: Finds or creates a direct conversation between current user and target user.
 */
export async function createOrGetConversationAction(targetUserId: string, expectedUserId: string) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  if (!targetUserId) {
    return { success: false, error: 'Hedef kullanıcı belirtilmedi.' };
  }

  const supabaseUserClient = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Sohbet başlatmak için oturum açmalısınız.' };
  }

  if (expectedUserId !== user.id) return { success: false, error: 'SESSION_CHANGED' };

  const serviceClient = getSupabaseServer();

  // Resolve target user
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetUserId);
  let profQuery = serviceClient.from('profiles').select('id,username,full_name,avatar_url,last_seen_at,account_status');
  if (isUUID) {
    profQuery = profQuery.eq('id', targetUserId);
  } else {
    profQuery = profQuery.eq('username', targetUserId);
  }

  let { data: otherProfile } = await profQuery.maybeSingle();
  if (!otherProfile && isUUID) {
    const { data: byUser } = await serviceClient.from('profiles').select('id,username,full_name,avatar_url,last_seen_at,account_status').eq('username', targetUserId).maybeSingle();
    if (byUser) otherProfile = byUser;
  }

  if (!otherProfile || otherProfile.account_status && otherProfile.account_status!=='active') {
    return { success: false, error: 'Kullanıcı profili bulunamadı veya aktif değil.' };
  }

  const resolvedTargetId = otherProfile.id;
  if (resolvedTargetId === user.id) {
    return { success: false, error: 'Kendinizle sohbet başlatamazsınız.' };
  }

  // Find existing conversation with both users
  try {
    const { data: myConvs } = await serviceClient
      .from('conversation_members')
      .select('conversation_id')
      .eq('user_id', user.id);

    if (myConvs && myConvs.length > 0) {
      const convIds = myConvs.map(m => m.conversation_id);
      const { data: commonMembers } = await serviceClient
        .from('conversation_members')
        .select('conversation_id')
        .eq('user_id', resolvedTargetId)
        .in('conversation_id', convIds);

      if (commonMembers && commonMembers.length > 0) {
        const existingConvId = commonMembers[0].conversation_id;
        return { success: true, conversationId: existingConvId, otherUser: {id:otherProfile.id,username:otherProfile.username,full_name:otherProfile.full_name,avatar_url:otherProfile.avatar_url,last_seen_at:otherProfile.last_seen_at}, isNew: false };
      }
    }
  } catch (err) {
    console.warn('Error checking existing conversations:', err);
  }

  // Create new conversation
  const newConvId = generateUUID();
  const now = new Date().toISOString();

  const { error: convErr } = await serviceClient.from('conversations').insert({
    id: newConvId,
    created_at: now,
    updated_at: now,
  });

  if (convErr) {
    console.error('Error creating conversation:', convErr);
    return { success: false, error: 'Sohbet oluşturulamadı.' };
  }

  const { error: memErr1 } = await serviceClient.from('conversation_members').insert({
    conversation_id: newConvId,
    user_id: user.id,
    joined_at: now,
  });

  if (memErr1 && memErr1.code !== '23505') {
    console.error('Error inserting sender member:', memErr1);
    await serviceClient.from('conversations').delete().eq('id',newConvId);
    return { success: false, error: 'Sohbet katılımcısı eklenemedi.' };
  }

  const { error: memErr2 } = await serviceClient.from('conversation_members').insert({
    conversation_id: newConvId,
    user_id: resolvedTargetId,
    joined_at: now,
  });

  if (memErr2 && memErr2.code !== '23505') {
    console.error('Error inserting target member:', memErr2);
    await serviceClient.from('conversation_members').delete().eq('conversation_id',newConvId).eq('user_id',user.id);
    await serviceClient.from('conversations').delete().eq('id',newConvId);
    return { success: false, error: 'Sohbet katılımcısı eklenemedi.' };
  }

  return { success: true, conversationId: newConvId, otherUser: {id:otherProfile.id,username:otherProfile.username,full_name:otherProfile.full_name,avatar_url:otherProfile.avatar_url,last_seen_at:otherProfile.last_seen_at}, isNew: true };
}

/**
 * Server Action: Fetches all messages for a specific conversation safely with auth & membership checks.
 */
export async function getConversationMessagesAction(conversationId: string, expectedUserId: string) {
  if (!conversationId) {
    return { success: false, error: 'Geçersiz sohbet ID.' };
  }

  const supabaseUserClient = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Mesajları görmek için oturum açmalısınız.' };
  }

  if (expectedUserId !== user.id) return { success: false, error: 'SESSION_CHANGED' };

  const serviceClient = getSupabaseServer();

  try {
    // Verify user is a member of this conversation
    const { data: memberCheck } = await serviceClient
      .from('conversation_members')
      .select('conversation_id')
      .eq('conversation_id', conversationId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!memberCheck) {
      return { success: false, error: 'Bu sohbete erişim yetkiniz yok.' };
    }

    const { data: messages, error: fetchErr } = await serviceClient
      .from('messages')
      .select('id,conversation_id,sender_id,content,read_at,created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (fetchErr) {
      console.error('Error in getConversationMessagesAction:', fetchErr);
      return { success: false, error: fetchErr.message };
    }

    const msgs = messages || [];
    const messageIds = msgs.map(m => m.id);
    const senderByMessage = new Map(msgs.map(m => [m.id, m.sender_id]));

    let voiceMap = new Map<string, any>();
    if (messageIds.length > 0) {
      const { data: voiceRows } = await serviceClient
        .from('voice_messages')
        .select('id,user_id,conversation_id,audio_url,duration,file_size,mime_type,created_at')
        .eq('conversation_id',conversationId)
        .in('id', messageIds);

      if (voiceRows) {
        for (const vm of voiceRows) {
          if (vm.conversation_id !== conversationId || senderByMessage.get(vm.id) !== vm.user_id) continue;
          const resolvedAudioUrl = await resolveServerAudioUrl(vm.audio_url, serviceClient, conversationId);
          voiceMap.set(vm.id, {
            ...vm, audio_url: resolvedAudioUrl || null,
          });
        }
      }
    }

    const enrichedMessages = msgs.map(m => {
      const vm = voiceMap.get(m.id);
      if (vm) {
        const resolvedAudioUrl = vm.audio_url;
        return {
          ...m,
          audio_url: resolvedAudioUrl,
          media_url: resolvedAudioUrl,
          duration: vm.duration || 1,
          is_voice_message: true,
          voice: {
            ...vm,
            audio_url: resolvedAudioUrl,
          },
        };
      }
      return m;
    });

    return { success: true, messages: enrichedMessages };
  } catch (err: any) {
    console.error('Fatal error fetching conversation messages:', err);
    return { success: false, error: err?.message || 'Mesajlar alınamadı.' };
  }
}

/**
 * Server Action: Fetches conversations and other members for current user.
 */
export async function getUserConversationsAction(expectedUserId: string) {
  const supabaseUserClient = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Oturum açılmamış.' };
  }

  if (expectedUserId !== user.id) return { success: false, error: 'SESSION_CHANGED' };

  const serviceClient = getSupabaseServer();

  try {
    // 1. Get conversation memberships for user
    const { data: memberships, error: memErr } = await serviceClient
      .from('conversation_members')
      .select('conversation_id')
      .eq('user_id', user.id);

    if (memErr) {
      console.error('Error fetching conversation memberships:', memErr);
      return { success: false, error: memErr.message };
    }

    const convIds = (memberships || []).map(m => m.conversation_id);
    if (convIds.length === 0) {
      return { success: true, conversations: [] };
    }

    // 2. Fetch conversations
    const { data: convData, error: convErr } = await serviceClient
      .from('conversations')
      .select(`
        id,created_at,updated_at,
        members:conversation_members(
          user_id,
          user:profiles(id,username,full_name,avatar_url,last_seen_at)
        ),
        messages:messages(id,content,created_at,sender_id,read_at)
      `)
      .in('id', convIds)
      .order('created_at',{ascending:false,referencedTable:'messages'})
      .limit(1,{referencedTable:'messages'})
      .order('updated_at', { ascending: false });

    if (convErr) {
      console.error('Error fetching conversations details:', convErr);
      return { success: false, error: convErr.message };
    }

    const processed = (convData || [])
      .map(conv => {
        const otherMember = conv.members?.find((m: any) => m?.user_id !== user.id);
        const messagesList = conv.messages || [];
        const lastMsg = messagesList.length > 0
          ? [...messagesList].sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]
          : null;

        return {
          id: conv.id,
          created_at: conv.created_at,
          updated_at: conv.updated_at,
          other_user: (Array.isArray(otherMember?.user)?otherMember.user[0]:otherMember?.user)||null,
          last_message: lastMsg,
          unread_count: 0
        };
      });

    return { success: true, conversations: processed };
  } catch (err: any) {
    console.error('Fatal error in getUserConversationsAction:', err);
    return { success: false, error: err?.message || 'Sohbetler alınamadı.' };
  }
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
 * Fails open (sends) when preferences cannot be read.
 */
async function recipientWantsNotification(serviceClient: ReturnType<typeof getSupabaseServer>, recipientId: string, type: string): Promise<boolean> {
  try {
    const { data } = await serviceClient.from('profiles').select('notification_prefs').eq('id', recipientId).maybeSingle();
    return wantsNotification(data?.notification_prefs, type);
  } catch {
    return true;
  }
}

/**
 * Server Action: Notifies a topic's author that the current user liked or answered it.
 * The recipient, text and link are built on the server from the topic, so a client cannot
 * send arbitrary notifications (e.g. phishing links) to other members.
 */
export async function createNotificationAction(payload: { type: 'like' | 'comment'; topicId: string }) {
  if (process.env.VERCEL_ENV === 'preview') return { success: false, error: 'Önizleme salt okunur / Preview is read-only.' };
  try {
    if (payload.type !== 'like' && payload.type !== 'comment') {
      return { success: false, error: 'Geçersiz bildirim türü.' };
    }
    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: 'Oturum açmanız gerekiyor.' };
    }

    const serviceClient = getSupabaseServer();
    const { data: topic } = await serviceClient.from('topics').select('id, title, author_id').eq('id', payload.topicId).maybeSingle();
    if (!topic?.author_id || topic.author_id === user.id) {
      return { success: true, skipped: true };
    }
    if (!(await recipientWantsNotification(serviceClient, topic.author_id, payload.type))) {
      return { success: true, skipped: true };
    }

    const { data: senderProfile } = await serviceClient
      .from('profiles')
      .select('full_name, username')
      .eq('id', user.id)
      .maybeSingle();
    const senderName = senderProfile?.full_name || senderProfile?.username || 'Bir üye';
    const verb = payload.type === 'like' ? 'konunuzu beğendi' : 'konunuza cevap yazdı';

    const { error } = await serviceClient.from('notifications').insert({
      id: generateUUID(),
      user_id: topic.author_id,
      sender_id: user.id,
      type: payload.type,
      content: `${senderName} "${topic.title}" ${verb}.`,
      is_read: false,
      data: { link: `/discussions/${topic.id}` },
      created_at: new Date().toISOString()
    });

    if (error) {
      console.error('Error inserting notification via serviceClient:', error);
      return { success: false, error: 'Bildirim gönderilemedi.' };
    }

    return { success: true };
  } catch (err: any) {
    console.error('Fatal error in createNotificationAction:', err);
    return { success: false, error: 'Bildirim gönderilemedi.' };
  }
}





