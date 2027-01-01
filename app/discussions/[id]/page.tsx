import type { Metadata } from 'next';
import { supabaseServer } from '@/lib/supabase-server';
import { notFound } from 'next/navigation';
import DiscussionDetailClient from './DiscussionDetailClient';
import { getLocale, getTranslations } from 'next-intl/server';
import { pageMeta } from '@/lib/site-seo';
import { publicCategoryIds } from '@/lib/public-category-boundary';
import {getMentionConfig} from '@/lib/ai-mention-config';
import {isExternalSummaryEnabled} from '@/lib/ai-summary-config';
import {isExternalTtsEnabled} from '@/lib/ai-tts-config';

const AUTHOR_FIELDS = 'id,username,avatar_url,role,level,xp,full_name';
const TOPIC_FIELDS = `id,slug,community_id,category_id,author_id,title,content,likes_count,comments_count,views_count,is_pinned,is_locked,is_solved,solution_comment_id,created_at,author:profiles(${AUTHOR_FIELDS}),category:categories(id,name,slug,is_private)`;
const COMMENT_FIELDS = `id,topic_id,author_id,content,is_solution,created_at,likes_count,visibility,author:profiles(${AUTHOR_FIELDS})`;
const isPublicFlag = (flag:unknown) => flag === false || flag === null;
const isPublicComment = (flag:unknown) => flag === 'public' || flag === null;
const exactRelation = (value:any,id:string) => {
  const row = Array.isArray(value) && value.length === 1 ? value[0] : value;
  return row && !Array.isArray(row) && typeof row === 'object' && row.id === id ? row : null;
};
function authorForDisplay(value:any,id:string) {
  const row=exactRelation(value,id);
  if (!row) return undefined;
  return {id:row.id,username:row.username,avatar_url:row.avatar_url,role:row.role,level:row.level,xp:row.xp,full_name:row.full_name};
}

/** This route (including SEO) only serves public discussions; no staff,
 * membership or private-content exception is inferred from the service client. */
async function readPublicTopic(id:string) {
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const {data:row,error}=await supabaseServer.from('topics').select(TOPIC_FIELDS)
    .eq(isUUID?'id':'slug',id).maybeSingle();
  if(error||!row||typeof row.id!=='string'||!row.id||typeof row.category_id!=='string'||!row.category_id||
    (isUUID?row.id.toLowerCase()!==id.toLowerCase():row.slug!==id)) return null;
  const category=exactRelation(row.category,row.category_id);
  if(!category||!isPublicFlag(category.is_private))return null;
  const {data:categories,error:categoryError}=await supabaseServer.from('categories').select('id,parent_id,is_private');
  if(categoryError||!Array.isArray(categories)||!publicCategoryIds(categories.map(c=>({...c,is_private:c.is_private===null?false:c.is_private}))).has(row.category_id))return null;
  if(row.community_id!==null){
    if(typeof row.community_id!=='string'||!row.community_id)return null;
    const {data:group,error:groupError}=await supabaseServer.from('communities').select('id,is_private').eq('id',row.community_id).maybeSingle();
    if(groupError||!group||group.id!==row.community_id||!isPublicFlag(group.is_private))return null;
  }
  return {id:row.id,community_id:row.community_id,category_id:row.category_id,author_id:row.author_id,title:row.title,content:row.content,
    likes_count:row.likes_count,comments_count:row.comments_count,views_count:row.views_count,is_pinned:row.is_pinned,is_locked:row.is_locked,
    is_solved:row.is_solved,solution_comment_id:row.solution_comment_id,created_at:row.created_at,author:authorForDisplay(row.author,row.author_id),
    category:{id:category.id,name:category.name,slug:category.slug,is_private:category.is_private}};
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const {id}=await params;
  const t=await getTranslations('discussions.metadata.topic'),locale=await getLocale();
  if(!id)return pageMeta(locale,t('defaultTitle'),t('defaultDescription'),'/discussions',{indexable:false});
  const missing=()=>pageMeta(locale,t('notFoundTitle'),t('notFoundDescription'),'/discussions/'+encodeURIComponent(id),{indexable:false});
  try {
    const topic=await readPublicTopic(id);
    if(!topic)return missing();
    const rawDesc=(topic.content||'').replace(/[#*`_~\[\]()]/g,'').replace(/\s+/g,' ').trim();
    const description=rawDesc.length>155?`${rawDesc.substring(0,152)}...`:(rawDesc||t('descriptionFallback',{title:topic.title}));
    const meta=pageMeta(locale,topic.title,description,'/discussions/'+encodeURIComponent(topic.id));
    return {...meta,openGraph:{...meta.openGraph,type:'article',publishedTime:topic.created_at||undefined}};
  }catch{return missing()}
}

export default async function DiscussionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const {id}=await params;
  if(!id)notFound();
  const topic=await readPublicTopic(id).catch(()=>null);
  if(!topic)notFound();

  // No view write or replies query before exact public topic authorization.
  try {
    if(process.env.VERCEL_ENV!=='preview')await supabaseServer.from('topics')
      .update({views_count:(topic.views_count||0)+1}).eq('id',topic.id);
  }catch{/* Non-blocking view increment. */}

  let comments:any[]=[];
  try {
    const {data,error}=await supabaseServer.from('comments').select(COMMENT_FIELDS)
      .eq('topic_id',topic.id).or('visibility.eq.public,visibility.is.null').order('created_at',{ascending:true});
    if(!error&&Array.isArray(data)){
      comments=data.filter(row=>row&&typeof row.id==='string'&&row.id&&row.topic_id===topic.id&&isPublicComment(row.visibility))
        .map(row=>({id:row.id,topic_id:row.topic_id,author_id:row.author_id,content:row.content,is_solution:row.is_solution,
          created_at:row.created_at,likes_count:row.likes_count,author:authorForDisplay(row.author,row.author_id)}));
    }
  }catch{/* Retain existing public topic when reply read is unavailable. */}
  // Do not serialize the identifier of a nonpublic/unavailable solution reply.
  const visibleTopic={...topic,solution_comment_id:comments.some(c=>c.id===topic.solution_comment_id)?topic.solution_comment_id:null};
  return <DiscussionDetailClient initialTopic={visibleTopic} initialComments={comments} aiMentionEnabled={Boolean(getMentionConfig())} aiSummaryEnabled={isExternalSummaryEnabled()} aiTtsEnabled={isExternalTtsEnabled()}/>;
}
