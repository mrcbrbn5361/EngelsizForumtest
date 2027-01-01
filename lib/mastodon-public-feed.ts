import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { publicCategoryIds, filterPublicMastodonTopics } from './public-category-boundary';

export const PUBLIC_PROFILE_FIELDS = 'id,username,full_name,avatar_url,bio,created_at,level,xp';
const TOPIC_FIELDS = 'id,author_id,category_id,community_id,title,content,created_at,updated_at,comments_count,likes_count,category:categories!inner(id,is_private)';

/** Anonymous public reads only. Never borrow a cookie/session or a service role. */
export function createPublicMastodonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Public feed is not configured');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function getPublicMastodonTopics(db: SupabaseClient, limit: number, authorId?: string) {
  const categories = await db.from('categories').select('id,parent_id,is_private');
  if (categories.error || !categories.data) return {data: [], error: categories.error || new Error('Category visibility unavailable')};
  const initial = publicCategoryIds(categories.data);
  if (!initial.size) return {data: [], error: null};

  let query = db.from('topics').select(TOPIC_FIELDS)
    .in('category_id', [...initial])
    .is('community_id', null)
    .eq('category.is_private', false);
  if (authorId !== undefined) query = query.eq('author_id', authorId);
  const topics = await query.order('created_at', {ascending: false}).limit(limit);
  if (topics.error || !topics.data) return {data: [], error: topics.error || new Error('Topics unavailable')};

  // Recheck ancestry after the topic read, so a concurrently changed category
  // is omitted if it is no longer verified public. DB-side atomic visibility
  // enforcement still belongs in the RLS contract.
  const final = await db.from('categories').select('id,parent_id,is_private');
  if (final.error || !final.data) return {data: [], error: final.error || new Error('Category visibility unavailable')};
  const eligible = publicCategoryIds(final.data);
  return {data: filterPublicMastodonTopics(topics.data, eligible), error: null};
}
