import type { Metadata } from 'next';
import { supabaseServer } from '@/lib/supabase-server';
import { notFound } from 'next/navigation';
import DiscussionDetailClient from './DiscussionDetailClient';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const t = await getTranslations('discussions.metadata.topic');
  if (!id) {
    return {
      title: t('defaultTitle'),
      description: t('defaultDescription'),
    };
  }

  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  let query = supabaseServer.from('topics').select('title, content, created_at, community_id, category:categories(name,is_private)');
  if (isUUID) {
    query = query.eq('id', id);
  } else {
    query = query.eq('slug', id);
  }

  const { data: topic } = await query.maybeSingle();

  if (!topic || (Array.isArray(topic.category)?topic.category[0]:topic.category)?.is_private) {
    return {
      title: t('notFoundTitle'),
      description: t('notFoundDescription'),
    };
  }

  if (topic.community_id) {
    const {data:group,error}=await supabaseServer.from('communities').select('id,is_private').eq('id',topic.community_id).maybeSingle();
    if(error||!group||group.is_private)return {title:t('notFoundTitle'),description:t('notFoundDescription')};
  }
  const rawDesc = (topic.content || '')
    .replace(/[#*`_~\[\]()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const description = rawDesc.length > 155 ? `${rawDesc.substring(0, 152)}...` : (rawDesc || t('descriptionFallback', { title: topic.title }));
  const title = `${topic.title} | Engelsiz Forum`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://engelsizforum.com/discussions/${id}`,
    },
    openGraph: {
      title,
      description,
      url: `https://engelsizforum.com/discussions/${id}`,
      type: 'article',
      publishedTime: topic.created_at,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function DiscussionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!id) {
    notFound();
  }

  // Validate if UUID or Slug
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  try {
    let query = supabaseServer
      .from('topics')
      .select(`
        *,
        author:profiles(id, username, avatar_url, role, level, xp, full_name, bio),
        category:categories(id, name, slug, is_private)
      `);

    if (isUUID) {
      query = query.eq('id', id);
    } else {
      query = query.eq('slug', id);
    }

    const { data: topic, error: topicError } = await query.maybeSingle();

    if (topicError || !topic || (Array.isArray(topic.category)?topic.category[0]:topic.category)?.is_private) {
      notFound();
    }

    if (topic.community_id) {
      const {data:group,error:groupError}=await supabaseServer.from('communities').select('id,is_private').eq('id',topic.community_id).maybeSingle();
      if(groupError||!group||group.is_private)notFound();
    }

    // Increment views count safely in background
    try {
      if (process.env.VERCEL_ENV !== 'preview') await supabaseServer
        .from('topics')
        .update({ views_count: (topic.views_count || 0) + 1 })
        .eq('id', topic.id);
    } catch {
      // Non-blocking view increment
    }

    // Fetch comments for this topic
    let comments: any[] = [];
    const { data: fetchedComments, error: commentError } = await supabaseServer
      .from('comments')
      .select(`
        *,
        author:profiles(id, username, avatar_url, role, level, xp, full_name, bio)
      `)
      .eq('topic_id', topic.id)
      .order('created_at', { ascending: true });

    if (!commentError && fetchedComments) {
      comments = fetchedComments;
    }

    return (
      <DiscussionDetailClient initialTopic={topic} initialComments={comments} />
    );
  } catch (err) {
    console.error('Database error in discussion detail page:', err);
    notFound();
  }
}
