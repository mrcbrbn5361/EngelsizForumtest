'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { MessageSquare, Search, Pin, Lock, Unlock, Trash2, RefreshCw, Loader2 } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useConfirmAction } from '@/components/layout/confirm-action';
import { useUiText } from '@/hooks/use-ui-text';
import { deleteTopicAction } from '@/app/actions';
import { updateTopicModerationAction } from '@/app/admin/actions';

export function ContentModerationView({ readOnly = false }: { readOnly?: boolean }) {
  const tr = useUiText();
  const { confirmAction, confirmationDialog } = useConfirmAction();
  const [loadFailed,setLoadFailed]=useState(false);
  const [busyId,setBusyId]=useState<string|null>(null);
  const [stateFilter,setStateFilter]=useState<'all'|'pinned'|'locked'|'open'>('all');
  const [threads, setThreads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [threadSearch, setThreadSearch] = useState('');

  const fetchThreads = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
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
          if (fallback.error) throw fallback.error;
          data = fallback.data?.map(row => ({ ...row, comments_count: row.replies_count })) ?? null;
        }

        setThreads(data || []);
      } else {
        throw new Error('Database not configured');
      }
    } catch (err) {
      console.error('Threads fetch error:', err);
      setThreads([]);
      setLoadFailed(true);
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
    const result=await updateTopicModerationAction(threadId,patch);
    if(!result.ok)throw new Error(tr('İşlem tamamlanamadı.','Could not complete the moderation action.'));
  };

  const handleTogglePin = async (threadId: string, currentPinned: boolean) => {
    if (readOnly || busyId) return;
    setBusyId(threadId);
    try {
      await updateTopicFlag(threadId, { is_pinned: !currentPinned });
      setThreads(prev => prev.map(t => t.id === threadId ? { ...t, is_pinned: !currentPinned } : t));
      toast.success(currentPinned ? tr('Sabitleme kaldırıldı','Topic unpinned') : tr('Konu en üste sabitlendi','Topic pinned'));
    } catch (err: any) {
      toast.error(tr('İşlem tamamlanamadı.','Could not complete the action.'));
    } finally { setBusyId(null); }
  };

  const handleToggleLock = async (threadId: string, currentLocked: boolean) => {
    if (readOnly || busyId) return;
    setBusyId(threadId);
    try {
      await updateTopicFlag(threadId, { is_locked: !currentLocked });
      setThreads(prev => prev.map(t => t.id === threadId ? { ...t, is_locked: !currentLocked } : t));
      toast.success(currentLocked ? tr('Konu kilidi açıldı','Topic unlocked') : tr('Konu kilitlendi','Topic locked'));
    } catch (err: any) {
      toast.error(tr('İşlem tamamlanamadı.','Could not complete the action.'));
    } finally { setBusyId(null); }
  };

  const handleDeleteThread = async (threadId: string) => {
    if (readOnly || busyId) return;
    const title=threads.find(t=>t.id===threadId)?.title || '';
    if (!await confirmAction({title:tr('Konuyu sil','Delete topic'), description:tr(`“${title}” kaldırılacak. Bu işlem geri alınamaz.`,`“${title}” will be removed. This cannot be undone.`), actionLabel:tr('Konuyu sil','Delete topic'), destructive:true})) return;
    setBusyId(threadId);
    try {
      const result = await deleteTopicAction(threadId);
      if (!result.success) {
        toast.error(tr('Konu silinemedi','Could not delete the topic'));
        return;
      }
      setThreads(prev => prev.filter(t => t.id !== threadId));
      toast.success(tr('Konu silindi','Topic deleted'));
    } catch (err) {
      toast.error(tr('Konu silinemedi','Could not delete the topic'));
    } finally { setBusyId(null); }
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
          <div role="status" className="p-12 text-center text-fg-4 space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
            <p className="text-xs font-bold uppercase tracking-widest">{tr('Konular Yükleniyor...','Loading topics…')}</p>
          </div>
        ) : loadFailed ? (
          <div role="alert" className="ef-state space-y-3 text-center">
            <p>{tr('Konular yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.','Topics could not be loaded. Check your connection and retry.')}</p>
            <button type="button" className="ef-secondary" onClick={fetchThreads}>{tr('Tekrar dene','Try again')}</button>
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="p-12 text-center text-fg-4 text-xs">
            {tr("Aramaya uygun konu bulunamadı.","No topics match your search.")}
          </div>
        ) : (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={tr("Moderasyon tablosu","Moderation table")}>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-hover text-fg-4 font-bold uppercase text-[10px] tracking-widest border-b border-line">
                  <th className="px-5 py-4">{tr('Başlık & Kategori','Title & category')}</th>
                  <th className="px-5 py-4">{tr('Yazar','Author')}</th>
                  <th className="px-5 py-4">{tr('Durum','Status')}</th>
                  <th className="px-5 py-4 text-right">{tr("İşlemler","Actions")}</th>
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
                        {t.category?.name || tr('Genel','General')} &bull; {t.comments_count || 0} {tr("yanıt","replies")} &bull; {t.views_count || 0} {tr("izlenme","views")}
                      </div>
                    </td>
                    <td className="px-5 py-4 font-bold text-fg-3">
                      @{t.author?.username || t.author?.full_name || tr('Yazar','Author')}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        {t.is_pinned && (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-amber-950/40 light:bg-amber-50/40 text-amber-300 light:text-amber-800 border border-amber-800/40 font-bold uppercase">{tr("Sabit","Pinned")}</span>
                        )}
                        {t.is_locked ? (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-rose-950/40 light:bg-rose-50/40 text-rose-300 light:text-rose-700 border border-rose-800/40 font-bold uppercase">{tr("Kilitli","Locked")}</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 font-bold uppercase tracking-tighter text-[9px]">{tr("Açık","Open")}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={readOnly || Boolean(busyId)}
                          onClick={() => handleTogglePin(t.id, !!t.is_pinned)}
                          aria-pressed={!!t.is_pinned}
                          aria-label={tr("Sabitleme durumunu değiştir","Change pinned status")+" "+t.title}
                          className={cn(
                            "p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border transition-all cursor-pointer",
                            t.is_pinned ? "bg-amber-950/40 light:bg-amber-50/40 text-amber-400 light:text-amber-800 border-amber-800/60" : "bg-surface-hover border-line text-fg-4 hover:text-fg"
                          )}
                          title={tr("Sabitle","Pin")}
                        >
                          <Pin size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={readOnly || Boolean(busyId)}
                          onClick={() => handleToggleLock(t.id, !!t.is_locked)}
                          aria-pressed={!!t.is_locked}
                          aria-label={tr("Kilit durumunu değiştir","Change locked status")+" "+t.title}
                          className={cn(
                            "p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border transition-all cursor-pointer",
                            t.is_locked ? "bg-rose-950/40 light:bg-rose-50/40 text-rose-400 light:text-rose-700 border-rose-800/60" : "bg-surface-hover border-line text-fg-4 hover:text-fg"
                          )}
                          title={tr("Kilitle","Lock")}
                        >
                          {t.is_locked ? <Unlock size={14} aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          disabled={readOnly || Boolean(busyId)}
                          onClick={() => handleDeleteThread(t.id)}
                          aria-label={tr("Konuyu sil","Delete topic")+": "+t.title}
                          className="p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md bg-surface-hover border border-line text-fg-4 hover:bg-rose-950/40 light:hover:bg-rose-50/40 hover:text-rose-400 light:hover:text-rose-700 hover:border-rose-800/40 transition-all cursor-pointer"
                          title={tr("Konuyu sil","Delete topic")}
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
      {confirmationDialog}
    </div>
  );
}
