import type { Metadata } from 'next';
import { supabaseServer } from '@/lib/supabase-server';
import { notFound } from 'next/navigation';
import DiscussionDetailClient from './DiscussionDetailClient';
import { getLocale, getTranslations } from 'next-intl/server';
import {pageMeta} from '@/lib/site-seo';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const t=await getTranslations('discussions.metadata.topic'),locale=await getLocale();
  if (!id) {
    return pageMeta(locale,t('defaultTitle'),t('defaultDescription'),'/discussions',{indexable:false});
  }

  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  let query = supabaseServer.from('topics').select('id,title,content,created_at,community_id,category:categories(name,is_private)');
  if (isUUID) {
    query = query.eq('id', id);
  } else {
    query = query.eq('slug', id);
  }

  const { data: topic } = await query.maybeSingle();

  const category=topic?(Array.isArray(topic.category)?topic.category[0]:topic.category):null;
  if(!topic||!category||category.is_private===true)return pageMeta(locale,t('notFoundTitle'),t('notFoundDescription'),'/discussions/'+encodeURIComponent(id),{indexable:false});

  if (topic.community_id) {
    const {data:group,error}=await supabaseServer.from('communities').select('id,is_private').eq('id',topic.community_id).maybeSingle();
    if(error||!group||group.is_private)return pageMeta(locale,t('notFoundTitle'),t('notFoundDescription'),'/discussions/'+encodeURIComponent(id),{indexable:false});
  }
  const rawDesc = (topic.content || '')
    .replace(/[#*`_~\[\]()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const description = rawDesc.length > 155 ? `${rawDesc.substring(0, 152)}...` : (rawDesc || t('descriptionFallback', { title: topic.title }));
  const meta=pageMeta(locale,topic.title,description,'/discussions/'+encodeURIComponent(topic.id));
  return {...meta,openGraph:{...meta.openGraph,type:'article',publishedTime:topic.created_at||undefined}};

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

    const topicCategory=topic?(Array.isArray(topic.category)?topic.category[0]:topic.category):null;
    if(topicError||!topic||!topicCategory||topicCategory.is_private===true){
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
