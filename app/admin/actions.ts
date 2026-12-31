'use server';

import { getStaffAccess } from '@/lib/admin-access';
import { getSupabaseServer } from '@/lib/supabase-server';

const allowedRoles = ['user','moderator','admin'] as const;
const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

export async function updateMemberAction(id: string, patch: { role?: 'user'|'moderator'|'admin'; is_verified?: boolean }) {
  const staff = await getStaffAccess();
  if (!staff || staff.role !== 'admin') return { ok:false, error:'FORBIDDEN' };
  if (process.env.VERCEL_ENV === 'preview') return { ok:false,error:'PREVIEW_READ_ONLY' };
  if (!uuidPattern.test(id) || !process.env.SUPABASE_SERVICE_ROLE_KEY || !patch || typeof patch !== 'object' || Array.isArray(patch)) return {ok:false,error:'INVALID_REQUEST'};
  const allowed: {role?: string; is_verified?: boolean} = {};
  if ('role' in patch) {
    if (!patch.role || !allowedRoles.includes(patch.role) || id === staff.id) return {ok:false,error:'INVALID_ROLE'};
    allowed.role = patch.role;
  }
  if ('is_verified' in patch) {
    if (typeof patch.is_verified !== 'boolean') return {ok:false,error:'INVALID_REQUEST'};
    allowed.is_verified = patch.is_verified;
  }
  if (!Object.keys(allowed).length || Object.keys(patch).some(key=>!Object.prototype.hasOwnProperty.call(allowed,key))) return {ok:false,error:'INVALID_REQUEST'};
  const { data, error } = await getSupabaseServer().from('profiles').update(allowed).eq('id',id).select('id').maybeSingle();
  return error || !data ? {ok:false,error:'UPDATE_FAILED'} : {ok:true};
}

export async function listReportsAction() {
  const staff = await getStaffAccess();
  if (!staff || !process.env.SUPABASE_SERVICE_ROLE_KEY) return {ok:false, reports:[]};
  const { data, error } = await getSupabaseServer().from('reports').select('id,topic_id,reason,status,created_at').order('created_at',{ascending:false}).limit(100);
  if (error) return {ok:false,reports:[]};
  return {ok:true,reports:data ?? []};
}

export async function updateReportAction(id: string, status: 'resolved'|'dismissed') {
  const staff = await getStaffAccess();
  if (!staff || !process.env.SUPABASE_SERVICE_ROLE_KEY) return {ok:false,error:'FORBIDDEN'};
  if (process.env.VERCEL_ENV === 'preview') return {ok:false,error:'PREVIEW_READ_ONLY'};
  if (!uuidPattern.test(id) || !['resolved','dismissed'].includes(status)) return {ok:false,error:'INVALID_REQUEST'};
  const {error,data} = await getSupabaseServer().from('reports').update({status}).eq('id',id).eq('status','pending').select('id').maybeSingle();
  return error || !data ? {ok:false,error:'UPDATE_FAILED'} : {ok:true};
}
