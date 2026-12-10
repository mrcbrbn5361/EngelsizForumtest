'use client';

import { useState, useEffect } from 'react';
import { 
  ArrowRight,
  Percent,
  Car,
  FileText
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useIntlLocale } from '@/hooks/use-locale-format';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

interface ActiveProfile {
  id: string;
  username: string;
  role: string;
}

export default function ClassicSidebar() {
  const t = useTranslations('forum.sidebar');
  const intlLocale = useIntlLocale();
  const [stats, setStats] = useState({
    topics: 0,
    comments: 0,
    users: 0,
    latestUser: '',
    latestUserId: '',
  });
  const [realUsers, setRealUsers] = useState<ActiveProfile[]>([]);

  useEffect(() => {
    async function loadStats() {
      if (!isSupabaseConfigured) {
        setStats({
          topics: 0,
          comments: 0,
          users: 0,
          latestUser: '',
          latestUserId: '',
        });
        setRealUsers([]);
        return;
      }

      try {
        const [topicsRes, commentsRes, profilesCountRes, latestProfileRes, profilesListRes] = await Promise.all([
          supabase.from('topics').select('*', { count: 'exact', head: true }),
          supabase.from('comments').select('*', { count: 'exact', head: true }),
          supabase.from('profiles').select('*', { count: 'exact', head: true }),
          supabase.from('profiles').select('id, username').order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('profiles').select('id, username, role').order('created_at', { ascending: false }).limit(6)
        ]);

        setStats({
          topics: topicsRes.count || 0,
          comments: commentsRes.count || 0,
          users: profilesCountRes.count || 0,
          latestUser: latestProfileRes.data?.username || '',
          latestUserId: latestProfileRes.data?.id || '',
        });

        if (profilesListRes.data && profilesListRes.data.length > 0) {
          setRealUsers(profilesListRes.data);
        }
      } catch (err) {
        console.error('Error loading sidebar stats:', err);
      }
    }

    loadStats();
  }, []);

  return (
    <aside className="w-full space-y-6" aria-label={t('aria')}>
      
      {/* 1. Quick CTA */}
      <div className="space-y-3 pb-6 border-b border-line">
        <Link 
          href="/discussions/new" 
          className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors"
        >
          <span>{t('newTopic')}</span>
          <ArrowRight size={14} />
        </Link>
        <p className="text-xs text-fg-4 leading-relaxed font-normal">
          {t('newTopicHint')}
        </p>
      </div>

      {/* 2. Hızlı Mevzuat & Hesaplama Araçları */}
      <div className="space-y-2 pb-6 border-b border-line">
        <div className="text-xs font-semibold uppercase tracking-wider text-fg-3 mb-2 font-heading">
          {t('popularTools')}
        </div>
        <div className="space-y-1">
          <Link
            href="/hesaplama/balthazard"
            className="flex items-center justify-between p-2 rounded-md hover:bg-surface-raised transition-colors text-xs text-fg-3 group"
          >
            <span className="flex items-center gap-2 group-hover:text-indigo-400 light:group-hover:text-indigo-700 font-medium">
              <Percent size={14} className="text-indigo-400 light:text-indigo-700" />
              <span>{t('balthazardBot')}</span>
            </span>
            <span className="text-[11px] font-mono text-fg-4">2019/30692</span>
          </Link>

          <Link
            href="/hesaplama/otv"
            className="flex items-center justify-between p-2 rounded-md hover:bg-surface-raised transition-colors text-xs text-fg-3 group"
          >
            <span className="flex items-center gap-2 group-hover:text-emerald-400 light:group-hover:text-emerald-700 font-medium">
              <Car size={14} className="text-emerald-400 light:text-emerald-700" />
              <span>{t('otvExemption')}</span>
            </span>
            <span className="text-[11px] font-mono text-fg-4">2.87M ₺</span>
          </Link>

          <Link
            href="/hesaplama/erken-emeklilik"
            className="flex items-center justify-between p-2 rounded-md hover:bg-surface-raised transition-colors text-xs text-fg-3 group"
          >
            <span className="flex items-center gap-2 group-hover:text-amber-400 light:group-hover:text-amber-800 font-medium">
              <FileText size={14} className="text-amber-400 light:text-amber-800" />
              <span>{t('earlyRetirementTable')}</span>
            </span>
            <span className="text-[11px] font-mono text-fg-4">{t('earlyRetirementRef')}</span>
          </Link>
        </div>
      </div>

      {/* 3. Canlı Platform Verileri */}
      <div className="space-y-3 pb-6 border-b border-line">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-fg-3 font-heading">
          <span>{t('communityStatus')}</span>
          <span className="text-xs text-emerald-400 light:text-emerald-700 font-mono flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {t('live')}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 py-1">
          <div>
            <div className="text-xl font-mono font-bold text-fg-1 tabular-nums">
              {stats.topics.toLocaleString(intlLocale)}
            </div>
            <div className="text-[11px] uppercase font-bold text-fg-4 mt-0.5">{t('topics')}</div>
          </div>

          <div>
            <div className="text-xl font-mono font-bold text-fg-1 tabular-nums">
              {stats.comments.toLocaleString(intlLocale)}
            </div>
            <div className="text-[11px] uppercase font-bold text-fg-4 mt-0.5">{t('messages')}</div>
          </div>

          <div>
            <div className="text-xl font-mono font-bold text-fg-1 tabular-nums">
              {stats.users.toLocaleString(intlLocale)}
            </div>
            <div className="text-[11px] uppercase font-bold text-fg-4 mt-0.5">{t('members')}</div>
          </div>
        </div>

        {stats.latestUser && (
          <div className="flex items-center justify-between text-xs pt-1 text-fg-4">
            <span>{t('latestMember')}</span>
            <span className="font-mono font-semibold text-fg-2">
              @{stats.latestUser}
            </span>
          </div>
        )}
      </div>

      {/* 4. Aktif Uzmanlar ve Gönüllüler */}
      {realUsers.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-fg-3 font-heading">
            {t('expertsAndModerators')}
          </div>
          <div className="space-y-1">
            {realUsers.slice(0, 5).map((usr) => (
              <Link
                key={usr.id}
                href={`/profile/${usr.id}`}
                className="flex items-center justify-between p-1.5 rounded hover:bg-surface-raised transition-colors text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 light:bg-indigo-700" />
                  <span className="font-medium text-fg-3">@{usr.username}</span>
                </div>
                <span className="text-[11px] font-mono font-semibold text-indigo-400 light:text-indigo-700 uppercase">
                  {usr.role}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

    </aside>
  );
}
