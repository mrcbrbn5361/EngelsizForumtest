'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { CheckCircle2, ExternalLink, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Profile } from '@/types/database';
import { UserAvatar } from '@/components/ui/user-avatar';
import { UserRoleBadge } from '@/components/ui/user-badge';
import { normalizePrivacyPrefs } from '@/lib/preferences';

interface UserProfileDialogProps {
  profile: Profile | null;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

interface ActivityCounts {
  topics: number | null;
  comments: number | null;
}

/**
 * Formats an ISO date for the admin detail view, falling back to a dash when missing or invalid.
 */
function formatDate(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
}

/**
 * Admin-side detail window for a member: profile fields, privacy setting and activity counts.
 */
export function UserProfileDialog({ profile, onClose, returnFocusRef }: UserProfileDialogProps) {
  const [counts, setCounts] = useState<ActivityCounts>({ topics: null, comments: null });
  const profileId = profile?.id;

  useEffect(() => {
    if (!profileId || !isSupabaseConfigured) return;
    let cancelled = false;
    setCounts({ topics: null, comments: null });

    const countRows = async (table: 'topics' | 'comments') => {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true })
        .eq('author_id', profileId);
      return error ? null : count ?? 0;
    };

    Promise.all([countRows('topics'), countRows('comments')]).then(([topics, comments]) => {
      if (!cancelled) setCounts({ topics, comments });
    });

    return () => {
      cancelled = true;
    };
  }, [profileId]);

  const displayName = profile ? profile.full_name || profile.username || 'İsimsiz üye' : '';
  const visibility = profile ? normalizePrivacyPrefs((profile as { privacy_prefs?: unknown }).privacy_prefs).profileVisibility : 'everyone';

  const rows: { label: string; value: React.ReactNode }[] = profile
    ? [
        { label: 'Kullanıcı adı', value: profile.username ? `@${profile.username}` : '-' },
        { label: 'Ad soyad', value: profile.full_name || '-' },
        { label: 'Rol', value: <UserRoleBadge role={profile.role || 'user'} size="xs" /> },
        {
          label: 'Doğrulama',
          value: profile.is_verified ? (
            <span className="inline-flex items-center gap-1.5 text-indigo-400 light:text-indigo-700 font-semibold">
              <CheckCircle2 size={13} aria-hidden="true" /> Doğrulanmış
            </span>
          ) : (
            'Doğrulanmamış'
          ),
        },
        { label: 'Seviye / XP', value: `L${profile.level || 1} · ${profile.xp || 0} XP` },
        { label: 'İtibar puanı', value: profile.reputation_points || 0 },
        { label: 'Konu sayısı', value: counts.topics ?? '-' },
        { label: 'Yorum sayısı', value: counts.comments ?? '-' },
        { label: 'Profil görünürlüğü', value: visibility === 'members' ? 'Yalnızca üyeler' : 'Herkese açık' },
        { label: 'Kayıt tarihi', value: formatDate(profile.created_at) },
        { label: 'Son görülme', value: formatDate(profile.last_seen_at || profile.last_seen) },
      ]
    : [];

  return (
    <Dialog.Root open={profile !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocusRef?.current?.focus();
          }}
          className="fixed z-[101] left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-lg max-h-[calc(100dvh-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-md border border-line bg-surface-raised p-5 sm:p-6 shadow-2xl text-fg focus:outline-none"
        >
          {profile && (
            <>
              <div className="flex items-start gap-4">
                <UserAvatar src={profile.avatar_url} name={displayName} username={profile.username} size="xl" />
                <div className="min-w-0 flex-1 space-y-1">
                  <Dialog.Title className="text-lg font-bold text-fg font-heading break-words">{displayName}</Dialog.Title>
                  <Dialog.Description className="text-xs text-fg-4">Üye profili ve hesap bilgileri</Dialog.Description>
                </div>
                <Dialog.Close
                  className="shrink-0 p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border border-line bg-surface-hover hover:bg-line text-fg-3 cursor-pointer"
                  aria-label="Profil penceresini kapat"
                >
                  <X size={16} aria-hidden="true" />
                </Dialog.Close>
              </div>

              <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
                {rows.map((row) => (
                  <div key={row.label} className="min-w-0">
                    <dt className="text-[10px] font-bold uppercase tracking-widest text-fg-4">{row.label}</dt>
                    <dd className="mt-0.5 font-medium text-fg-1 break-words">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4 text-xs">
                <div className="text-[10px] font-bold uppercase tracking-widest text-fg-4">Hakkında</div>
                <p className="mt-0.5 text-fg-2 whitespace-pre-wrap break-words">{profile.bio?.trim() || 'Biyografi girilmemiş.'}</p>
              </div>

              <div className="mt-4 text-xs">
                <div className="text-[10px] font-bold uppercase tracking-widest text-fg-4">Üye kimliği</div>
                <p className="mt-0.5 font-mono text-[11px] text-fg-3 break-all select-all">{profile.id}</p>
              </div>

              <div className="mt-6 flex justify-end">
                <Link
                  href={`/profile/${profile.id}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  <span>Genel profil sayfasını aç</span>
                </Link>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
