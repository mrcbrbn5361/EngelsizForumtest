import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { categoryLabel } from '@/lib/category-labels';
import {pageMeta} from '@/lib/site-seo';
import ClassicThreadRow from '@/components/forum/classic-thread-row';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import Link from 'next/link';
import { ArrowRight, FolderOpen, Plus, MessageSquare } from 'lucide-react';

async function publicCategory(slug: string) {
  const db = await createClient();
  const { data } = await db.from('categories').select('id,name,slug,description,parent_id').eq('slug',slug).or('is_private.eq.false,is_private.is.null').maybeSingle();
  return {db, category:data};
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [{slug},locale] = await Promise.all([params,getLocale()]);
  const {category} = await publicCategory(slug);
  if(!category)return pageMeta(locale,locale==='en'?'Category not found':'Kategori bulunamadı',locale==='en'?'This category is unavailable.':'Bu kategori görüntülenemiyor.','/category/'+encodeURIComponent(slug),{indexable:false});
  const label=categoryLabel(category,locale);
  return pageMeta(locale,label.name,label.description||label.name,'/category/'+encodeURIComponent(category.slug));
}

export default async function CategoryPage({params}:{params:Promise<{slug:string}>}) {
  const [{slug},locale]=await Promise.all([params,getLocale()]);
  const t=(tr:string,en:string)=>locale==='en'?en:tr;
  const {db,category}=await publicCategory(slug);
  if(!category)notFound();
  const label=categoryLabel(category,locale);
  const [topicResult,childResult]=await Promise.all([
    db.from('topics').select('id,title,author_id,created_at,is_pinned,is_locked,is_solved,comments_count,views_count,author:profiles(id,username,avatar_url)').eq('category_id',category.id).order('is_pinned',{ascending:false}).order('created_at',{ascending:false}).limit(100),
    db.from('categories').select('id,name,slug,description').eq('parent_id',category.id).or('is_private.eq.false,is_private.is.null').order('sort_order',{ascending:true})
  ]);
  const topics=(topicResult.data??[]).map(item=>({...item,author:Array.isArray(item.author)?item.author[0]:item.author,replyCount:item.comments_count??0,viewCount:item.views_count??0}));
  return <div className="space-y-6">
    <nav aria-label={t('Sayfa yolu','Breadcrumb')} className="flex flex-wrap items-center gap-2 text-sm text-fg-4"><Link href="/" className="ef-text-link">Forum</Link><span aria-hidden="true">/</span><span aria-current="page">{label.name}</span></nav>
    <div className="ef-forum-layout"><section className="space-y-5 min-w-0" aria-label={label.name}>
      <div className="ef-panel"><div className="ef-panel-heading"><div><h1 className="text-2xl sm:text-3xl font-bold font-heading text-fg">{label.name}</h1>{label.description&&<p>{label.description}</p>}</div><Link href={`/discussions/new?kategori=${encodeURIComponent(category.slug)}`} className="ef-primary"><Plus size={18} aria-hidden="true"/>{t('Bu bölümde konu aç','Start a topic here')}</Link></div></div>
      {childResult.error&&<p role="status" className="ef-resource-notice">{t('Alt kategoriler şu anda yüklenemedi.','Subcategories are currently unavailable.')}</p>}
      {childResult.data?.length ? <section className="ef-panel" aria-label={t('Alt kategoriler','Subcategories')}><div className="ef-panel-heading"><h2>{t('Alt kategoriler','Subcategories')}</h2></div>{childResult.data.map(c=>{const child=categoryLabel(c,locale);return <Link key={c.id} href={`/category/${c.slug}`} className="ef-category-row"><FolderOpen size={19} aria-hidden="true"/><span className="flex-1"><strong>{child.name}</strong>{child.description&&<span>{child.description}</span>}</span><ArrowRight size={17} aria-hidden="true"/></Link>;})}</section>:null}
      <section className="ef-panel" aria-label={t('Konular','Topics')}><div className="ef-panel-heading"><h2>{t('Konular','Topics')}</h2><span className="text-sm text-fg-4">{topics.length}</span></div>
      {topicResult.error?<div role="alert" className="ef-state"><p>{t('Konular yüklenemedi.','Topics could not be loaded.')}</p><Link href={`/discussions?kategori=${encodeURIComponent(category.slug)}`} className="ef-secondary">{t('Tartışmalarda tekrar dene','Try again in discussions')}</Link></div>:topics.length?<ul className="ef-feed">{topics.map(topic=><li key={topic.id}><ClassicThreadRow topic={topic}/></li>)}</ul>:<div className="ef-state"><MessageSquare size={27} aria-hidden="true"/>{t('Bu kategoride henüz konu yok. İlk konuyu sen başlatabilirsin.','There are no discussions here yet. Start the first one.')}</div>}</section>
    </section><div className="min-w-0"><ClassicSidebar/></div></div>
  </div>;
}
