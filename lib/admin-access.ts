import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import {verifiedStaffRole,type StaffRole} from '@/lib/staff-account';

export type {StaffRole} from '@/lib/staff-account';

/** Checks the authoritative database role; client-side email and metadata are not permissions. */
export const getStaffAccess = cache(async (): Promise<{ id: string; role: StaffRole } | null> => {
  try {
    const client = await createClient();
    const { data, error } = await client.auth.getUser();
    if (error || typeof data.user?.id!=='string'||!data.user.id) return null;
    const { data: profile, error: profileError } = await client.from('profiles').select('id,role,account_status').eq('id', data.user.id).maybeSingle();
    if (profileError) return null;
    const role=verifiedStaffRole(profile,data.user.id);
    return role?{id:data.user.id,role}:null;
  } catch {
    return null;
  }
});
