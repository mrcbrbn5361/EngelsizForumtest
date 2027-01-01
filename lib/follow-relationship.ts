import type { SupabaseClient } from '@supabase/supabase-js';

export type FollowColumns = { actor: 'follower_id' | 'user_id'; target: 'following_id' | 'target_id' };
const canonical: FollowColumns = { actor: 'follower_id', target: 'following_id' };
const legacy: FollowColumns = { actor: 'user_id', target: 'target_id' };
type Result = { known: true; columns: FollowColumns; row: { id: string } | null } | { known: false };

/** Read an exact relationship using the caller's existing database client. Fall back only for a confirmed missing column. */
export async function readFollowRelationship(client: SupabaseClient, actorId: string, targetId: string, fixedColumns?: FollowColumns): Promise<Result> {
  let columns = fixedColumns || canonical;
  const read = () => client.from('follows').select(columns.actor === 'follower_id' ? 'id,follower_id,following_id' : 'id,user_id,target_id')
    .eq(columns.actor, actorId).eq(columns.target, targetId).maybeSingle();
  try {
    let result = await read();
    if (!fixedColumns && result.error && ['42703','PGRST204'].includes(result.error.code || '')) {
      columns = legacy;
      result = await read();
    }
    if (result.error) return { known: false };
    if (!result.data) return { known: true, columns, row: null };
    const row = result.data as Record<string, unknown>;
    if (typeof row.id !== 'string' || row[columns.actor] !== actorId || row[columns.target] !== targetId) return { known: false };
    return { known: true, columns, row: { id: row.id } };
  } catch {
    return { known: false };
  }
}
