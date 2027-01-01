'use server';

import { createClient } from '@/lib/supabase/server';
import { publicCategoryIds } from '@/lib/public-category-boundary';
import { revalidatePath } from 'next/cache';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (value: unknown): value is string => typeof value === 'string' && uuidPattern.test(value);
const failure = (error: string) => ({ success: false as const, error });

/**
 * The forum uses the existing single-solution atomic RPC through the authenticated
 * caller, never a service-role mutation. This guard applies only to the app action;
 * the direct RPC grants and policy still need their own database-level review.
 */
export async function toggleTopicSolutionAction(input: {
  topicId: string;
  commentId: string;
  expectedUserId: string;
  expectedSolutionId: string | null;
}) {
  if (process.env.VERCEL_ENV === 'preview') return failure('PREVIEW_READ_ONLY');
  if (!input || !isUuid(input.topicId) || !isUuid(input.commentId) ||
      !isUuid(input.expectedUserId) || (input.expectedSolutionId !== null && !isUuid(input.expectedSolutionId))) {
    return failure('INVALID_REQUEST');
  }
  const {topicId,commentId,expectedUserId,expectedSolutionId}=input;

  try {
    const db = await createClient();
    const {data:{user},error:authError}=await db.auth.getUser();
    if (authError || !user) return failure('FORBIDDEN');
    if (user.id !== expectedUserId) return failure('SESSION_CHANGED');

    const {data:profile,error:profileError}=await db.from('profiles').select('role,account_status').eq('id',user.id).maybeSingle();
    if (profileError || !profile || (profile.account_status != null && profile.account_status !== 'active')) return failure('FORBIDDEN');

    const {data:topic,error:topicError}=await db.from('topics')
      .select('id,author_id,category_id,community_id,is_solved,solution_comment_id').eq('id',topicId).maybeSingle();
    if (topicError || !topic || topic.id !== topicId) return failure('NOT_FOUND');
    if (topic.author_id !== user.id && profile.role !== 'admin' && profile.role !== 'moderator') return failure('FORBIDDEN');

    // The web forum historically treats an explicit NULL category flag as public.
    // Preserve that legacy interpretation, but require the entire known ancestry.
    const {data:categories,error:categoryError}=await db.from('categories').select('id,parent_id,is_private');
    if (categoryError || !categories || !publicCategoryIds(categories.map(row=>({...row,is_private:row.is_private===null?false:row.is_private}))).has(topic.category_id)) {
      return failure('NOT_FOUND');
    }
    if (topic.community_id !== null) {
      if (typeof topic.community_id !== 'string' || !uuidPattern.test(topic.community_id)) return failure('NOT_FOUND');
      const {data:group,error:groupError}=await db.from('communities').select('id,is_private').eq('id',topic.community_id).maybeSingle();
      if (groupError || !group || group.id !== topic.community_id || (group.is_private !== false && group.is_private !== null)) return failure('NOT_FOUND');
    }
    const {data:comment,error:commentError}=await db.from('comments').select('id,topic_id,visibility')
      .eq('id',commentId).eq('topic_id',topicId).maybeSingle();
    if (commentError || !comment || comment.id !== commentId || comment.topic_id !== topicId ||
        (comment.visibility !== null && comment.visibility !== 'public')) return failure('NOT_FOUND');

    if (topic.is_solved !== null && typeof topic.is_solved !== 'boolean') return failure('SOLUTION_UNVERIFIED');
    if (topic.solution_comment_id !== null && (typeof topic.solution_comment_id !== 'string' || !uuidPattern.test(topic.solution_comment_id))) {
      return failure('SOLUTION_UNVERIFIED');
    }
    const current = topic.is_solved === true ? topic.solution_comment_id : null;
    if (current !== expectedSolutionId) return failure('SOLUTION_CHANGED');

    // Existing database RPC locks the topic, validates relation and sets one solution
    // (or clears it); do not reimplement its two-table mutation in application code.
    const {error:rpcError}=await db.rpc('toggle_topic_solution',{p_topic_id:topicId,p_comment_id:commentId});
    if (rpcError) return failure('UPDATE_FAILED');

    const [updated,marked]=await Promise.all([
      db.from('topics').select('id,is_solved,solution_comment_id').eq('id',topicId).maybeSingle(),
      db.from('comments').select('id').eq('topic_id',topicId).eq('is_solution',true),
    ]);
    if (updated.error || !updated.data || updated.data.id !== topicId || marked.error || !marked.data) return failure('SOLUTION_UNVERIFIED');
    const solved=updated.data.is_solved;
    const selected=updated.data.solution_comment_id;
    if ((solved !== true && solved !== false) ||
        (solved ? typeof selected !== 'string' || !uuidPattern.test(selected) || marked.data.length !== 1 || marked.data[0].id !== selected
                : selected !== null || marked.data.length !== 0)) return failure('SOLUTION_UNVERIFIED');

    revalidatePath('/discussions');
    revalidatePath('/discussions/'+topicId);
    return {success:true as const,isSolved:solved,solutionCommentId:selected as string|null};
  } catch {
    return failure('UPDATE_FAILED');
  }
}
