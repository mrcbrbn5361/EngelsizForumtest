'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { 
  Search, Plus, MessageSquare,
  Home, CheckCircle2, Pin
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import ClassicThreadRow from '@/components/forum/classic-thread-row';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import { expandSearchQuery, matchQueryWithText } from '@/lib/search-dictionary';
import { useTranslations,useLocale } from 'next-intl';
import { categoryLabel } from '@/lib/category-labels';

function DiscussionsContent() {
  const t = useTranslations('discussions.list');
  const locale=useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [topics, setTopics] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError,setLoadError]=useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(searchParams?.get('kategori') || '');
  const [activeTab, setActiveTab] = useState<'all' | 'solved' | 'popular' | 'pinned' | 'unanswered'>('all');
  
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [hasMore, setHasMore] = useState(true);

  // Fetch categories
  useEffect(() => {
    async function loadCategories() {
      if (!isSupabaseConfigured) return;
      try {
        const { data, error } = await supabase
          .from('categories')
          .select('id, name, slug').or('is_private.eq.false,is_private.is.null')
          .order('name', { ascending: true });
        if (!error && data) {
          setCategories(data);
        }
      } catch (err) {
        console.error('Error loading categories:', err);
      }
    }
    loadCategories();
  }, []);

  // Fetch topics
  const fetchTopics = useCallback(async (isLoadMore = false) => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      setLoadError(false);
      if (!isLoadMore) setLoading(true);

      const currentPage = isLoadMore ? page + 1 : 1;
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase
        .from('topics')
        .select(`
          id, title, content, author_id, category_id, is_pinned, is_locked, is_solved,
          views_count, comments_count, created_at, updated_at, slug,
          author:profiles(id, username, avatar_url, role, level),
          category:categories!inner(name, slug, id, is_private)
        `).or('is_private.eq.false,is_private.is.null',{referencedTable:'category'});

      if (selectedCategory) {
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedCategory);
        if (isUUID) {
          query = query.eq('category_id', selectedCategory);
        } else {
          const { data: matched } = await supabase.from('categories').select('id').eq('slug',selectedCategory).maybeSingle();
          if (!matched) { setTopics([]); setHasMore(false); return; }
          query = query.eq('category_id', matched.id);
        }
      }

      if (activeTab === 'solved') {
        query = query.eq('is_solved', true);
      } else if (activeTab === 'unanswered') {
        query = query.or('comments_count.is.null,comments_count.eq.0');
      } else if (activeTab === 'pinned') {
        query = query.eq('is_pinned', true);
      }

      const sorted = query.order('is_pinned', {ascending:false});
      if(activeTab === 'popular') sorted.order('views_count',{ascending:false});
      const { data, error } = await sorted
        .order('created_at', { ascending: false })
        .order('id',{ascending:false})
        .range(from, to);

      if (error) throw error;

      if (data) {
        const mapped = data.map(item => ({
          ...item,
          replyCount: item.comments_count || 0,
          viewCount: item.views_count || 0,
        }));

        if (isLoadMore) {
          setTopics(prev => [...prev, ...mapped]);
          setPage(currentPage);
        } else {
          setTopics(mapped);
          setPage(1);
        }

        setHasMore(data.length === pageSize);
      }
    } catch (err: any) {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, activeTab, page]);

  useEffect(() => {
    fetchTopics(false);
  }, [selectedCategory, activeTab]);

  const filteredTopics = topics.filter(topic => {
    if (!searchQuery.trim()) return true;
    const terms = expandSearchQuery(searchQuery);
    return matchQueryWithText(topic.title, terms) || matchQueryWithText(topic.content, terms);
  });

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-fg-4 font-mono">
        <Link href="/" className="hover:text-fg transition-colors">
          {t('breadcrumbForum')}
        </Link>
        <span>/</span>
        <span className="text-fg font-semibold">{t('breadcrumbDiscussions')}</span>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Feed Column */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-fg font-heading">
                {t('title')}
              </h1>
              <p className="text-sm text-fg-3 mt-1 font-normal">
                {t('subtitle')}
              </p>
            </div>
            <Link 
              href="/discussions/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold self-start sm:self-auto transition-colors"
            >
              <Plus size={15} className="stroke-[2.5]" />
              <span>{t('newTopic')}</span>
            </Link>
          </div>

          {/* Filter Toolbar */}
          <div className="ef-filter-bar bg-surface-raised border border-line rounded-lg">
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              {(['all','unanswered','solved','pinned','popular'] as const).map((id) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)} aria-pressed={activeTab===id}
                  className={`px-3 py-2 min-h-[44px] rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === id
                      ? 'bg-indigo-600 text-white'
                      : 'text-fg-3 hover:text-fg hover:bg-surface-hover bg-surface-raised border border-line'
                  }`}
                >
                  {t(`tabs.${id}`)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="min-h-[44px] bg-surface-raised border border-line rounded-md px-2.5 text-xs font-medium text-fg-2 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 cursor-pointer"
                aria-label={t('categoryFilterAria')}
              >
                <option value="">{t('allCategories')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug || c.id}>{categoryLabel(c,locale).name}</option>
                ))}
              </select>

              <div className="relative flex-1 sm:w-48">
                <Search size={14} className="absolute left-2.5 top-2.5 text-fg-4 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')}
                  className="w-full min-h-[44px] pl-8 pr-2.5 text-xs bg-surface-raised border border-line rounded-md text-fg-1 placeholder-fg-4 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700"
                />
              </div>
            </div>
          </div>

          {/* Topics List */}
          {loading ? (
            <div className="py-12 text-center text-sm font-medium text-fg-4">
              {t('loading')}
            </div>
          ) : loadError ? (
            <div role="alert" className="ef-state"><p>{t('loadError')}</p><button className="ef-secondary" onClick={()=>fetchTopics(false)}>{t('retry')}</button></div>
          ) : filteredTopics.length > 0 ? (
            <div className="ef-panel p-3 sm:p-4 space-y-1">
              {filteredTopics.map((topic) => (
                <ClassicThreadRow key={topic.id} topic={topic} />
              ))}

              {hasMore && (
                <div className="pt-6 text-center">
                  <button
                    onClick={() => fetchTopics(true)}
                    className="px-4 py-2 rounded-md bg-surface-raised border border-line hover:bg-surface-hover text-xs font-semibold text-fg-2 transition-colors cursor-pointer"
                  >
                    {t('loadMore')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-16 text-center text-fg-4 space-y-2">
              <MessageSquare size={28} className="mx-auto text-fg-5" />
              <div className="text-sm font-medium">{t('empty')}</div>
            </div>
          )}

        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4">
          <ClassicSidebar />
        </div>
      </div>
    </div>
  );
}

function DiscussionsFallback() {
  const t = useTranslations('discussions.common');
  return <div className="py-12 text-center text-sm text-fg-3 font-bold">{t('loading')}</div>;
}

export default function DiscussionsPage() {
  return (
    <Suspense fallback={<DiscussionsFallback />}>
      <DiscussionsContent />
    </Suspense>
  );
}
