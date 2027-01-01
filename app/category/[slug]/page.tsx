import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { categoryLabel } from '@/lib/category-labels';
import {pageMeta} from '@/lib/site-seo';
import {readCategoryScope,readGroups,selectedCategorySlugs,publicCommunityFilter,publicFlag,validId,exactRelation,type PublicCategoryScopeRow} from '@/lib/public-discussion-discovery';
import ClassicThreadRow from '@/components/forum/classic-thread-row';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import Link from 'next/link';
import { ArrowRight, FolderOpen, Plus, MessageSquare } from 'lucide-react';

function uniquePublicId(scope:Map<string,PublicCategoryScopeRow>,slug:string){
  if(!slug)return null;
  try{return selectedCategorySlugs(scope,slug)[0]||null;}catch{return null;}
}
function exactCategoryRow(row:any,id:string,slug:string,scope:Map<string,PublicCategoryScopeRow>){
  const verified=scope.get(id);
  return Boolean(row&&verified&&row.id===id&&row.slug===slug&&verified.slug===slug&&
    row.parent_id===verified.parent_id&&publicFlag(row.is_private)&&typeof row.name==='string');
}
async function publicCategory(slug:string){
  try{
    if(!slug)return null;
    const db=await createClient();
    const initial=await readCategoryScope(db);
    const id=uniquePublicId(initial,slug);
    if(!id)return null;
    const {data,error}=await db.from('categories').select('id,name,slug,description,parent_id,is_private')
      .eq('id',id).eq('slug',slug).or('is_private.eq.false,is_private.is.null').maybeSingle();
    if(error||!exactCategoryRow(data,id,slug,initial))return null;
    const scope=await readCategoryScope(db);
    if(uniquePublicId(scope,slug)!==id||!exactCategoryRow(data,id,slug,scope))return null;
    return {db,scope,category:{id,name:data!.name,slug,description:data!.description,parent_id:data!.parent_id,is_private:data!.is_private}};
  }catch{return null;}
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [{slug},locale] = await Promise.all([params,getLocale()]);
  const resolved = await publicCategory(slug);
  if(!resolved)return pageMeta(locale,locale==='en'?'Category not found':'Kategori bulunamadı',locale==='en'?'This category is unavailable.':'Bu kategori görüntülenemiyor.','/category/'+encodeURIComponent(slug),{indexable:false});
  const label=categoryLabel(resolved.category,locale);
  return pageMeta(locale,label.name,label.description||label.name,'/category/'+encodeURIComponent(resolved.category.slug));
}

export default async function CategoryPage({params}:{params:Promise<{slug:string}>}) {
  const [{slug},locale]=await Promise.all([params,getLocale()]);
  const t=(tr:string,en:string)=>locale==='en'?en:tr;
  const resolved=await publicCategory(slug);
  if(!resolved)notFound();
  const {db,category,scope}=resolved;
  const label=categoryLabel(category,locale);
  const topicLookup=async()=>{
    try{
      const groups=await readGroups(db);
      const {data,error}=await db.from('topics')
        .select('id,title,author_id,category_id,community_id,created_at,is_pinned,is_locked,is_solved,comments_count,views_count,author:profiles(id,username,avatar_url),category:categories!inner(id,is_private)')
        .eq('category_id',category.id).or('is_private.eq.false,is_private.is.null',{referencedTable:'category'}).or(publicCommunityFilter(groups))
        .order('is_pinned',{ascending:false}).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(100);
      if(error||!Array.isArray(data))throw Error();
      return {data,groups,error:false};
    }catch{return {data:[],groups:new Set<string>(),error:true};}
  };
  const childLookup=async()=>{
    try{
      const {data,error}=await db.from('categories').select('id,name,slug,description,parent_id,is_private')
        .eq('parent_id',category.id).or('is_private.eq.false,is_private.is.null').order('sort_order',{ascending:true});
      if(error||!Array.isArray(data))throw Error();
      return {data,error:false};
    }catch{return {data:[],error:true};}
  };
  const [topicResult,childResult]=await Promise.all([topicLookup(),childLookup()]);
  const [finalScope,finalGroups]=await Promise.all([
    readCategoryScope(db).catch(()=>null),topicResult.error?Promise.resolve(null):readGroups(db).catch(()=>null)
  ]);
  // Never serialize even the category heading if public eligibility changed
  // while loading the child/topic sections.
  if(!finalScope||uniquePublicId(finalScope,slug)!==category.id||!exactCategoryRow(category,category.id,slug,finalScope))notFound();
  const topics=[],seenTopics=new Set<string>();
  if(finalGroups&&!topicResult.error){
    for(const row of topicResult.data as any[]){
      if(!validId(row.id)||seenTopics.has(row.id)||row.category_id!==category.id||typeof row.title!=='string')continue;
      const relation=exactRelation(row.category,category.id);
      if(!relation||!publicFlag(relation.is_private)||(
        row.community_id!==null&&(!validId(row.community_id)||!topicResult.groups.has(row.community_id)||!finalGroups.has(row.community_id))))continue;
      const author=validId(row.author_id)?exactRelation(row.author,row.author_id):null;
      seenTopics.add(row.id);
      topics.push({id:row.id,title:row.title,created_at:row.created_at,is_pinned:row.is_pinned,is_locked:row.is_locked,is_solved:row.is_solved,
        author:author?{id:author.id,username:author.username,avatar_url:author.avatar_url}:null,replyCount:row.comments_count??0,viewCount:row.views_count??0});
    }
  }
  const children=[],seenChildren=new Set<string>();
  if(!childResult.error){
    for(const row of childResult.data as any[]){
      if(!validId(row.id)||seenChildren.has(row.id)||row.id===category.id||row.parent_id!==category.id||
        uniquePublicId(scope,row.slug)!==row.id||uniquePublicId(finalScope,row.slug)!==row.id||!exactCategoryRow(row,row.id,row.slug,scope)||!exactCategoryRow(row,row.id,row.slug,finalScope))continue;
      seenChildren.add(row.id);
      children.push({id:row.id,name:row.name,slug:row.slug,description:row.description});
    }
  }
  return <div className="space-y-6">
    <nav aria-label={t('Sayfa yolu','Breadcrumb')} className="flex flex-wrap items-center gap-2 text-sm text-fg-4"><Link href="/" className="ef-text-link">Forum</Link><span aria-hidden="true">/</span><span aria-current="page">{label.name}</span></nav>
    <div className="ef-forum-layout"><section className="space-y-5 min-w-0" aria-label={label.name}>
      <div className="ef-panel"><div className="ef-panel-heading"><div><h1 className="text-2xl sm:text-3xl font-bold font-heading text-fg">{label.name}</h1>{label.description&&<p>{label.description}</p>}</div><Link href={`/discussions/new?kategori=${encodeURIComponent(category.slug)}`} className="ef-primary"><Plus size={18} aria-hidden="true"/>{t('Bu bölümde konu aç','Start a topic here')}</Link></div></div>
      {childResult.error&&<p role="status" className="ef-resource-notice">{t('Alt kategoriler şu anda yüklenemedi.','Subcategories are currently unavailable.')}</p>}
      {children.length ? <section className="ef-panel" aria-label={t('Alt kategoriler','Subcategories')}><div className="ef-panel-heading"><h2>{t('Alt kategoriler','Subcategories')}</h2></div>{children.map(c=>{const child=categoryLabel(c,locale);return <Link key={c.id} href={`/category/${c.slug}`} className="ef-category-row"><FolderOpen size={19} aria-hidden="true"/><span className="flex-1"><strong>{child.name}</strong>{child.description&&<span>{child.description}</span>}</span><ArrowRight size={17} aria-hidden="true"/></Link>;})}</section>:null}
      <section className="ef-panel" aria-label={t('Konular','Topics')}><div className="ef-panel-heading"><h2>{t('Konular','Topics')}</h2><span className="text-sm text-fg-4">{topics.length}</span></div>
      {(topicResult.error||!finalGroups)?<div role="alert" className="ef-state"><p>{t('Konular yüklenemedi.','Topics could not be loaded.')}</p><Link href={`/discussions?kategori=${encodeURIComponent(category.slug)}`} className="ef-secondary">{t('Tartışmalarda tekrar dene','Try again in discussions')}</Link></div>:topics.length?<ul className="ef-feed">{topics.map(topic=><li key={topic.id}><ClassicThreadRow topic={topic}/></li>)}</ul>:<div className="ef-state"><MessageSquare size={27} aria-hidden="true"/>{t('Bu kategoride henüz konu yok. İlk konuyu sen başlatabilirsin.','There are no discussions here yet. Start the first one.')}</div>}</section>
    </section><div className="min-w-0"><ClassicSidebar/></div></div>
  </div>;
}
