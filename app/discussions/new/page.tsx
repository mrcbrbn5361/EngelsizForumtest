'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TopicEditor } from '@/components/forum/topic-editor';
import { Home, ArrowLeft, Save, Loader2, Tag, Pin, Lock, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { createTopicAction } from '@/app/actions';
import { categoryLabel } from '@/lib/category-labels';
import { useLocale } from 'next-intl';
import { useUiText } from '@/hooks/use-ui-text';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

const PRESET_TAG_IDS = ['otv2026', 'precedent', 'healthReport', 'ekpss2026', 'homeCare', 'sgkAppeal', 'medical'] as const;

function NewTopicForm() {
  const t = useTranslations('discussions.new');
  const ui=useUiText(),locale=useLocale();
  const tCommon = useTranslations('discussions.common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile } = useAuth();
  const communityId=searchParams?.get('community')||undefined;
  
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(searchParams?.get('category_id') || searchParams?.get('kategori') || '');
  const [content, setContent] = useState('');
  const [selectedTagId, setSelectedTagId] = useState<string>('');
  const [isPinned, setIsPinned] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const isStaff = profile?.role === 'admin' || profile?.role === 'moderator';

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const fetchCategories = async () => {
      try {
        const { data, error } = await supabase.from('categories').select('id,name,slug').or('is_private.eq.false,is_private.is.null').order('name');
        if (data && data.length > 0) {
          setCategories(data);
          const selected=data.find(c=>c.id===categoryId||c.slug===categoryId);
          if(!selected && data[0])setCategoryId(data[0].id);
          else if(selected && selected.id!==categoryId)setCategoryId(selected.id);
        }
      } catch (err) {
        console.error('Error in category fetch:', err);
      }
    };
    fetchCategories();
  }, [categoryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast.error(t('toasts.loginFirst'));
      return;
    }

    if (!title.trim()) {
      toast.error(t('toasts.titleRequired'));
      return;
    }

    if (!categoryId) {
      toast.error(t('toasts.categoryRequired'));
      return;
    }

    if (!content.trim()) {
      toast.error(t('toasts.contentRequired'));
      return;
    }

    setLoading(true);
    try {
      const selectedTag=selectedTagId?t(`tags.${selectedTagId}`):'';
      const finalTitle=selectedTag?`${selectedTag} ${title.trim()}`:title.trim();
      const result=await createTopicAction({title:finalTitle,content:content.trim(),categoryId,communityId,isPinned,isLocked});
      if(!result.success||!result.topicId)throw new Error(result.error||ui('Konu kaydedilemedi.','Could not save the topic.'));
      toast.success(t('toasts.published'));
      router.push(`/discussions/${result.topicId}`);
    } catch (err: any) {
      console.error('Topic creation error:', err);
      toast.error(t('toasts.publishError', { message: err.message || tCommon('unknownError') }));
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-surface-raised border border-line rounded-lg p-10 text-center max-w-lg mx-auto my-8 space-y-3">
        <h1 className="text-base font-bold text-fg uppercase tracking-wide font-heading">{t('loginRequired.title')}</h1>
        <p className="text-xs text-fg-4 leading-relaxed font-normal">
                  {t('loginRequired.description')}
        </p>
        <Link 
          href="/login" 
          className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors"
        >
          {t('loginRequired.button')}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto w-full">
      {/* Breadcrumbs */}
      <div className="bg-surface-raised px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs text-fg-4 border border-line rounded-lg font-mono">
        <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 flex items-center gap-1 font-medium transition-colors">
          <Home size={13} />
          <span className="font-sans">{t('breadcrumb.home')}</span>
        </Link>
        <span className="text-fg-6">/</span>
                  <Link href="/discussions" className="hover:text-indigo-400 light:hover:text-indigo-700 font-sans transition-colors">{t('breadcrumb.discussions')}</Link>
        <span className="text-fg-6">/</span>
                  <span className="font-semibold text-fg-2 font-sans">{t('breadcrumb.current')}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Form Column */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-surface-raised border border-line rounded-lg overflow-hidden">
            {/* Header */}
            <div className="bg-surface-hover text-fg py-3.5 px-6 flex items-center justify-between border-b border-line">
              <h1 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 font-heading">
                <MessageSquare size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('header')}</span>
              </h1>
                              <span className="text-[11px] text-fg-4 font-normal">{t('headerHint')}</span>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
              {/* Category Select */}
              <div className="space-y-1.5">
                <label htmlFor="category" className="block text-xs font-semibold text-fg-3 uppercase tracking-wider">
                  {t('category.label')} <span className="text-rose-400 light:text-rose-700">*</span>
                </label>
                <select
                  id="category"
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full h-10 bg-surface-hover border border-line rounded-md px-3.5 text-xs font-medium text-fg-2 outline-none focus:border-indigo-400 light:focus:border-indigo-700 cursor-pointer"
                >
                  <option value="" disabled>{t('category.placeholder')}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{categoryLabel(cat,locale).name}</option>
                  ))}
                </select>
              </div>

              {/* Preset Tags */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-fg-4 uppercase tracking-wider flex items-center gap-1">
                  <Tag size={12} className="text-indigo-400 light:text-indigo-700" /> {t('prefix.label')}
                </label>
                <div className="flex flex-wrap gap-1.5">
                                   {PRESET_TAG_IDS.map((tagId) => (
                    <button
                                       key={tagId}
                      type="button"
                                       onClick={() => setSelectedTagId(selectedTagId === tagId ? '' : tagId)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono font-medium transition-all border cursor-pointer ${
                                         selectedTagId === tagId 
                          ? 'bg-indigo-600 text-white border-indigo-500' 
                          : 'bg-surface-hover text-fg-3 border-line hover:bg-line hover:text-fg'
                      }`}
                    >
                                       {t(`tags.${tagId}`)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div className="space-y-1.5">
                <label htmlFor="title" className="block text-xs font-semibold text-fg-3 uppercase tracking-wider">
                  {t('titleField.label')} <span className="text-rose-400 light:text-rose-700">*</span>
                </label>
                <input 
                  id="title"
                  type="text" 
                  required 
                  disabled={loading}
                  placeholder={t('titleField.placeholder')} 
                  value={title} 
                  onChange={e => setTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-md border border-line bg-surface-hover text-fg text-xs sm:text-sm font-medium focus:border-indigo-400 light:focus:border-indigo-700 outline-none placeholder-fg-5"
                />
              </div>

              {/* Topic Content / Editor */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-fg-3 uppercase tracking-wider">
                  {t('content.label')} <span className="text-rose-400 light:text-rose-700">*</span>
                </label>
                <TopicEditor 
                  value={content}
                  onChange={setContent}
                  placeholder={t('content.placeholder')}
                />
              </div>

              {/* Staff Moderation Options */}
              {isStaff && (
                <div className="p-3.5 bg-surface-hover/60 border border-line rounded-md flex flex-wrap items-center gap-6 text-xs text-fg-3 font-medium">
                  <span className="text-[11px] font-mono font-semibold uppercase text-amber-400 light:text-amber-800 tracking-wider">{t('staff.label')}</span>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={isPinned} 
                      onChange={e => setIsPinned(e.target.checked)}
                      className="rounded border-line text-indigo-600 focus:ring-indigo-500 bg-surface-raised"
                    />
                    <Pin size={13} className="text-emerald-400 light:text-emerald-700" />
                    <span>{t('staff.pin')}</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={isLocked} 
                      onChange={e => setIsLocked(e.target.checked)}
                      className="rounded border-line text-indigo-600 focus:ring-indigo-500 bg-surface-raised"
                    />
                    <Lock size={13} className="text-amber-400 light:text-amber-800" />
                    <span>{t('staff.lock')}</span>
                  </label>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-line">
                <button 
                  type="button" 
                  onClick={() => router.back()}
                  className="px-4 py-2 rounded-md bg-surface-hover hover:bg-line text-fg-3 text-xs font-medium border border-line transition-colors cursor-pointer"
                >
                  {t('cancel')}
                </button>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>{t('publishing')}</span>
                    </>
                  ) : (
                    <>
                      <Save size={14} />
                      <span>{t('publish')}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-4">
          <ClassicSidebar />
        </div>
      </div>
    </div>
  );
}

function NewTopicFallback() {
  const t = useTranslations('discussions.common');
  return (
    <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
      <Loader2 size={24} className="animate-spin text-indigo-400 light:text-indigo-700" />
      <span className="text-xs text-fg-4 font-mono">{t('loading')}</span>
    </div>
  );
}

export default function NewTopicPage() {
  return (
    <Suspense fallback={<NewTopicFallback />}>
      <NewTopicForm />
    </Suspense>
  );
}
