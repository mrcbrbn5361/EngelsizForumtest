'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { MessageSquare, Search, Pin, Lock, Unlock, Trash2, RefreshCw, Loader2 } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useUiText } from '@/hooks/use-ui-text';
import { deleteTopicAction } from '@/app/actions';

export function ContentModerationView({ readOnly = false }: { readOnly?: boolean }) {
  const tr = useUiText();
  const [stateFilter,setStateFilter]=useState<'all'|'pinned'|'locked'|'open'>('all');
  const [threads, setThreads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [threadSearch, setThreadSearch] = useState('');

  const fetchThreads = useCallback(async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured) {
        let { data, error } = await supabase
          .from('topics')
          .select(`
            id, title, content, is_pinned, is_locked, views_count, comments_count, created_at,
            author:profiles(username, full_name),
            category:categories(name)
          `)
          .order('created_at', { ascending: false })
          .limit(100);

        if (error) {
          const fallback = await supabase
            .from('threads')
            .select(`
              id, title, content, is_pinned, is_locked, views_count, replies_count, created_at,
              author:profiles(username, full_name),
              category:categories(name)
            `)
            .order('created_at', { ascending: false })
            .limit(100);
          data = fallback.data?.map(row => ({ ...row, comments_count: row.replies_count })) ?? null;
        }

        setThreads(data || []);
      } else {
        setThreads([]);
      }
    } catch (err) {
      console.error('Threads fetch error:', err);
      setThreads([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchThreads();
  }, [fetchThreads]);

  /**
   * Updates a topic flag and fails loudly when RLS silently blocks the write
   * (Supabase returns no error but zero rows in that case). Older databases that
   * still use a `threads` table are tried as a fallback.
   */
  const updateTopicFlag = async (threadId: string, patch: { is_pinned?: boolean; is_locked?: boolean }) => {
    if (readOnly || !isSupabaseConfigured) throw new Error(tr('Önizleme salt okunur.','Preview is read-only.'));
    const primary = await supabase.from('topics').update(patch).eq('id', threadId).select('id');
    if (!primary.error) {
      if (!primary.data || primary.data.length === 0) throw new Error('Yetkiniz yok veya konu bulunamadı.');
      return;
    }
    const fallback = await supabase.from('threads').update(patch).eq('id', threadId).select('id');
    if (fallback.error) throw fallback.error;
    if (!fallback.data || fallback.data.length === 0) throw new Error('Yetkiniz yok veya konu bulunamadı.');
  };

  const handleTogglePin = async (threadId: string, currentPinned: boolean) => {
    try {
      await updateTopicFlag(threadId, { is_pinned: !currentPinned });
      setThreads(prev => prev.map(t => t.id === threadId ? { ...t, is_pinned: !currentPinned } : t));
      toast.success(currentPinned ? 'Sabitleme kaldırıldı' : 'Konu en üste sabitlendi');
    } catch (err: any) {
      toast.error('İşlem başarısız: ' + (err?.message || 'Hata'));
    }
  };

  const handleToggleLock = async (threadId: string, currentLocked: boolean) => {
    try {
      await updateTopicFlag(threadId, { is_locked: !currentLocked });
      setThreads(prev => prev.map(t => t.id === threadId ? { ...t, is_locked: !currentLocked } : t));
      toast.success(currentLocked ? 'Konu kilidi açıldı' : 'Konu kilitlendi (Yorumlara kapatıldı)');
    } catch (err: any) {
      toast.error('İşlem başarısız: ' + (err?.message || 'Hata'));
    }
  };

  const handleDeleteThread = async (threadId: string) => {
    if (readOnly || !confirm(tr('Bu konuyu silmek istediğinize emin misiniz?','Delete this topic?'))) return;
    try {
      const result = await deleteTopicAction(threadId);
      if (!result.success) {
        toast.error(result.error || 'Konu silinemedi');
        return;
      }
      setThreads(prev => prev.filter(t => t.id !== threadId));
      toast.success('Konu başarıyla silindi');
    } catch (err) {
      toast.error('Konu silinemedi');
    }
  };

  const filteredThreads = threads.filter(t => {
    if (stateFilter === 'pinned' && !t.is_pinned) return false;
    if (stateFilter === 'locked' && !t.is_locked) return false;
    if (stateFilter === 'open' && t.is_locked) return false;
    if (!threadSearch.trim()) return true;
    const query = threadSearch.toLowerCase();
    return (
      (t.title || '').toLowerCase().includes(query) ||
      (t.author?.username || '').toLowerCase().includes(query) ||
      (t.category?.name || '').toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-surface-raised border border-line rounded-md shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-md bg-indigo-600/20 text-indigo-400 light:text-indigo-700 border border-indigo-500/30">
            <MessageSquare size={20} />
          </div>
          <div>
            <h1 className="text-base font-bold text-fg uppercase tracking-wider font-heading">{tr('İçerik & Tartışma Moderasyonu','Content & discussion moderation')}</h1>
            <p className="text-xs text-fg-4">{tr('Sabitleme, kitleme ve silme işlemleri','Pin, lock and remove discussions')}</p>
          </div>
        </div>

        <button
          onClick={() => fetchThreads()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-surface-hover hover:bg-line text-fg-2 border border-line text-xs font-bold transition-all cursor-pointer min-h-[38px] self-start sm:self-auto"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin text-indigo-400 light:text-indigo-700' : ''} />
          <span>{tr('Yenile','Refresh')}</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-surface-raised border border-line rounded-md">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-5" />
          <input
            type="text"
            value={threadSearch}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setThreadSearch(e.target.value)}
            aria-label={tr("Konu ara","Search topics")} placeholder={tr("Başlık, yazar veya kategoriye göre ara…","Search by title, author or category…")}
            className="w-full pl-10 pr-4 py-2.5 rounded-md border border-line bg-surface text-fg text-xs placeholder:text-fg-6 focus:outline-none focus:border-indigo-500 transition-all font-medium"
          />
        </div>
        <select className="ef-field" aria-label={tr("Konu durumu","Topic status")} value={stateFilter} onChange={e=>setStateFilter(e.target.value as typeof stateFilter)}><option value="all">{tr("Tümü","All")}</option><option value="pinned">{tr("Sabit","Pinned")}</option><option value="locked">{tr("Kilitli","Locked")}</option><option value="open">{tr("Açık","Open")}</option></select><div className="text-[11px] font-bold text-fg-4" aria-live="polite">
          {filteredThreads.length} / {threads.length} {tr("Konu","topics")}
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface-raised border border-line rounded-md overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-fg-4 space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
            <p className="text-xs font-bold uppercase tracking-widest">{tr('Konular Yükleniyor...','Loading topics…')}</p>
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="p-12 text-center text-fg-4 text-xs">
            Aramaya uygun konu bulunamadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-hover text-fg-4 font-bold uppercase text-[10px] tracking-widest border-b border-line">
                  <th className="px-5 py-4">{tr('Başlık & Kategori','Title & category')}</th>
                  <th className="px-5 py-4">{tr('Yazar','Author')}</th>
                  <th className="px-5 py-4">{tr('Durum','Status')}</th>
                  <th className="px-5 py-4 text-right">Aksiyonlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {filteredThreads.map(t => (
                  <tr key={t.id} className="hover:bg-surface-hover/40 transition-colors group">
                    <td className="px-5 py-4 max-w-md">
                      <div className="font-bold text-fg flex items-center gap-2 truncate">
                        {t.is_pinned && <Pin size={12} className="text-amber-400 light:text-amber-800 shrink-0" />}
                        {t.is_locked && <Lock size={12} className="text-rose-400 light:text-rose-700 shrink-0" />}
                        <Link
                          href={`/discussions/${t.id}`}
                          className="truncate hover:underline group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 rounded-sm"
                        >
                          {t.title}
                        </Link>
                      </div>
                      <div className="text-[10px] text-fg-5 mt-1 font-medium">
                        {t.category?.name || 'Genel'} &bull; {t.comments_count || 0} yanıt &bull; {t.views_count || 0} izlenme
                      </div>
                    </td>
                    <td className="px-5 py-4 font-bold text-fg-3">
                      @{t.author?.username || t.author?.full_name || 'Yazar'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        {t.is_pinned && (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-amber-950/40 light:bg-amber-50/40 text-amber-300 light:text-amber-800 border border-amber-800/40 font-bold uppercase">Sabit</span>
                        )}
                        {t.is_locked ? (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-rose-950/40 light:bg-rose-50/40 text-rose-300 light:text-rose-700 border border-rose-800/40 font-bold uppercase">Kilitli</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 font-bold uppercase tracking-tighter text-[9px]">Aktif</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() => handleTogglePin(t.id, !!t.is_pinned)}
                          aria-pressed={!!t.is_pinned}
                          aria-label={`${t.title} konusunu ${t.is_pinned ? 'sabitlemeyi kaldır' : 'sabitle'}`}
                          className={cn(
                            "p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md border transition-all cursor-pointer",
                            t.is_pinned ? "bg-amber-950/40 light:bg-amber-50/40 text-amber-400 light:text-amber-800 border-amber-800/60" : "bg-surface-hover border-line text-fg-4 hover:text-fg"
                          )}
                          title="Sabitle"
                        >
                          <Pin size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() => handleToggleLock(t.id, !!t.is_locked)}
                          aria-pressed={!!t.is_locked}
                          aria-label={`${t.title} konusunun kilidini ${t.is_locked ? 'aç' : 'kilitle'}`}
                          className={cn(
                            "p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md border transition-all cursor-pointer",
                            t.is_locked ? "bg-rose-950/40 light:bg-rose-50/40 text-rose-400 light:text-rose-700 border-rose-800/60" : "bg-surface-hover border-line text-fg-4 hover:text-fg"
                          )}
                          title="Kilitle"
                        >
                          {t.is_locked ? <Unlock size={14} aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() => handleDeleteThread(t.id)}
                          aria-label={`${t.title} konusunu sil`}
                          className="p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md bg-surface-hover border border-line text-fg-4 hover:bg-rose-950/40 light:hover:bg-rose-50/40 hover:text-rose-400 light:hover:text-rose-700 hover:border-rose-800/40 transition-all cursor-pointer"
                          title="Konuyu Sil"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
