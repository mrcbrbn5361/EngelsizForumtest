'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { ForumIndexClient, type DirectoryCategory, type ForumStats } from './forum-index-client';
import { Topic } from '@/types/database';

export function ForumIndex() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [categories, setCategories] = useState<DirectoryCategory[]>([]);
  const [stats, setStats] = useState<ForumStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(true);
      return;
    }
    try {
      const onlineSince = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const [categoryResult, topicResult, totalTopics, totalComments, totalMembers, online] = await Promise.all([
        supabase.from('categories').select('id,name,slug,description,icon,parent_id,topic_count,is_private,sort_order').or('is_private.is.null,is_private.eq.false').order('sort_order', { ascending: true }),
        supabase.from('topics').select('id,category_id,author_id,title,content,comments_count,views_count,likes_count,is_pinned,is_locked,is_solved,created_at,updated_at,author:profiles(id,username,avatar_url,full_name),category:categories(id,name,slug,is_private)').order('is_pinned', { ascending: false }).order('created_at', { ascending: false }).limit(50),
        supabase.from('topics').select('id', { count: 'exact', head: true }),
        supabase.from('comments').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).gte('last_seen_at', onlineSince),
      ]);
      if (categoryResult.error || topicResult.error) setError(true);
      if (categoryResult.data) setCategories(categoryResult.data as DirectoryCategory[]);
      if (topicResult.data) {
        const publicTopics = topicResult.data.filter((topic) => {
          const relation = topic.category as unknown as { is_private?: boolean } | null;
          return !relation?.is_private;
        });
        setTopics(publicTopics as unknown as Topic[]);
      }
      setStats({
        totalTopics: totalTopics.error ? null : totalTopics.count,
        totalComments: totalComments.error ? null : totalComments.count,
        totalMembers: totalMembers.error ? null : totalMembers.count,
        onlineCount: online.error ? null : online.count,
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(); }, [fetchData]);

  return <ForumIndexClient initialTopics={topics} initialCategories={categories} stats={stats} loading={loading} error={error} onRetry={fetchData} />;
}
