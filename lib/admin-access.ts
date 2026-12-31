import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

export type StaffRole = 'admin' | 'moderator';

/** Checks the authoritative database role; client-side email and metadata are not permissions. */
export const getStaffAccess = cache(async (): Promise<{ id: string; role: StaffRole } | null> => {
  try {
    const client = await createClient();
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) return null;
    const { data: profile, error: profileError } = await client.from('profiles').select('role,account_status').eq('id', data.user.id).maybeSingle();
    if (profileError || !profile || (profile.account_status && profile.account_status !== 'active')) return null;
    if (profile.role !== 'admin' && profile.role !== 'moderator') return null;
    return { id: data.user.id, role: profile.role };
  } catch {
    return null;
  }
});
