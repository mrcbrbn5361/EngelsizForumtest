'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { Search, Plus, MessageSquare, X, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import ClassicThreadRow, { type ForumThread } from '@/components/forum/classic-thread-row';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import { forumSearchTerms,buildTopicSearchFilter,isCategoryId,isCategorySlug,uniqueById } from '@/lib/forum-search';
import { useTranslations,useLocale } from 'next-intl';
import { categoryLabel } from '@/lib/category-labels';

const tabs=['all','unanswered','solved','pinned','popular'] as const;
type Filter=typeof tabs[number];
type Category={id:string;name:string;slug:string};
const pageSize=20;

function DiscussionsContent() {
  const t=useTranslations('discussions.list'),locale=useLocale(),router=useRouter(),params=useSearchParams();
  const selectedCategory=params.get('kategori')||params.get('category')||'';
  const filter=params.get('filter')||'all';
  const activeTab:Filter=tabs.includes(filter as Filter)?filter as Filter:'all';
  const appliedSearch=(params.get('q')||'').slice(0,160);
  const [searchQuery,setSearchQuery]=useState(appliedSearch);
  const [topics,setTopics]=useState<ForumThread[]>([]),[categories,setCategories]=useState<Category[]>([]);
  const [loading,setLoading]=useState(true),[moreLoading,setMoreLoading]=useState(false);
  const [loadError,setLoadError]=useState(false),[moreError,setMoreError]=useState(false);
  const [categoryError,setCategoryError]=useState(false),[categoryLoading,setCategoryLoading]=useState(true);
  const [page,setPage]=useState(1),[hasMore,setHasMore]=useState(false);
  const generation=useRef(0),busyMore=useRef(false);
  const activeRequest=useRef<AbortController|null>(null);

  useEffect(()=>setSearchQuery(appliedSearch),[appliedSearch]);

  const loadCategories=useCallback(async()=>{
    setCategoryLoading(true);setCategoryError(false);
    if(!isSupabaseConfigured){setCategoryError(true);setCategoryLoading(false);return;}
    try{
      const {data,error}=await supabase.from('categories').select('id,name,slug')
        .or('is_private.eq.false,is_private.is.null').order('name',{ascending:true});
      if(error)throw error;setCategories(data||[]);
    }catch{setCategoryError(true);}finally{setCategoryLoading(false);}
  },[]);
  useEffect(()=>{void loadCategories();},[loadCategories]);

  const updateParams=(patch:Record<string,string>)=>{
    const next=new URLSearchParams(params.toString());
    next.delete('category');
    Object.entries(patch).forEach(([key,value])=>{if(value&&!(key==='filter'&&value==='all'))next.set(key,value);else next.delete(key);});
    router.replace('/discussions'+(next.size?'?'+next.toString():''),{scroll:false});
  };

  const fetchTopics=useCallback(async (nextPage:number,append:boolean)=>{
    if(append&&busyMore.current)return;
    activeRequest.current?.abort();
    const request=new AbortController();activeRequest.current=request;const id=++generation.current;
    if(append){busyMore.current=true;setMoreLoading(true);setMoreError(false);}
    else{busyMore.current=false;setLoading(true);setMoreLoading(false);setMoreError(false);setLoadError(false);setHasMore(false);}
    try{
      if(!isSupabaseConfigured)throw Error('Unconfigured');
      if(selectedCategory&&!isCategoryId(selectedCategory)&&!isCategorySlug(selectedCategory)){
        if(id===generation.current){setTopics([]);setPage(1);setHasMore(false);}return;
      }
      let query=supabase.from('topics').select(`
        id,title,content,author_id,category_id,is_pinned,is_locked,is_solved,views_count,comments_count,created_at,updated_at,slug,
        author:profiles(id,username,avatar_url,role,level),category:categories!inner(name,slug,id,is_private)
      `).or('is_private.eq.false,is_private.is.null',{referencedTable:'category'});
      if(selectedCategory)query=isCategoryId(selectedCategory)?query.eq('category_id',selectedCategory):query.eq('category.slug',selectedCategory);
      if(activeTab==='solved')query=query.eq('is_solved',true);
      else if(activeTab==='unanswered')query=query.or('comments_count.is.null,comments_count.eq.0');
      else if(activeTab==='pinned')query=query.eq('is_pinned',true);
      const terms=forumSearchTerms(appliedSearch);
      if(appliedSearch.trim()&&!terms.length){if(id===generation.current){setTopics([]);setPage(1);setHasMore(false);}return;}
      if(terms.length)query=query.or(buildTopicSearchFilter(terms));
      const from=(nextPage-1)*pageSize;
      query=activeTab==='popular'?query.order('views_count',{ascending:false,nullsFirst:false}):query.order('is_pinned',{ascending:false});
      const {data,error}=await query.order('created_at',{ascending:false}).order('id',{ascending:false})
        .range(from,from+pageSize).abortSignal(request.signal);
      if(id!==generation.current||request.signal.aborted)return;
      if(error)throw error;
      const rows=(data||[]).slice(0,pageSize).map(row=>({...row,author:Array.isArray(row.author)?row.author[0]:row.author,category:Array.isArray(row.category)?row.category[0]:row.category,replyCount:row.comments_count||0,viewCount:row.views_count||0})) as unknown as ForumThread[];
      setTopics(old=>append?uniqueById(old,rows):rows);setPage(nextPage);setHasMore((data||[]).length>pageSize);
    }catch{
      if(id!==generation.current||request.signal.aborted)return;
      if(append)setMoreError(true);else{setTopics([]);setLoadError(true);}
    }finally{
      if(id===generation.current){setLoading(false);setMoreLoading(false);busyMore.current=false;}
    }
  },[selectedCategory,activeTab,appliedSearch]);

  useEffect(()=>{void fetchTopics(1,false);return()=>{generation.current++;activeRequest.current?.abort();busyMore.current=false;};},[fetchTopics]);

  const selectValue=categories.find(c=>c.id===selectedCategory)?.slug||selectedCategory;
  const reset=()=>{setSearchQuery('');updateParams({q:'',kategori:'',filter:'all'});};
  const submit=(e:React.FormEvent)=>{e.preventDefault();updateParams({q:searchQuery.trim(),kategori:selectedCategory});};

  return <div className="ef-discussion-workspace space-y-6">
    <nav aria-label={t('breadcrumbLabel')} className="ef-breadcrumb"><Link href="/">{t('breadcrumbForum')}</Link><span aria-hidden="true">/</span><span aria-current="page">{t('breadcrumbDiscussions')}</span></nav>
    <div className="ef-forum-layout"><section className="min-w-0 space-y-5" aria-labelledby="discussion-heading">
      <header className="ef-panel"><div className="ef-panel-heading"><div><h1 id="discussion-heading" className="text-2xl sm:text-3xl font-bold text-fg font-heading">{t('title')}</h1><p>{t('subtitle')}</p></div><Link href="/discussions/new" className="ef-primary"><Plus size={18} aria-hidden="true"/>{t('newTopic')}</Link></div></header>
      <section className="ef-panel" aria-label={t('filtersLabel')}>
        <div className="ef-discussion-filters"><div className="ef-filters" role="group" aria-label={t('filtersLabel')}>{tabs.map(id=><button key={id} type="button" aria-pressed={activeTab===id} onClick={()=>updateParams({filter:id,kategori:selectedCategory})}>{t(`tabs.${id}`)}</button>)}</div>
        <form className="ef-discussion-search" role="search" aria-label={t('searchPlaceholder')} onSubmit={submit}><div className="ef-discussion-searchfield"><Search size={19} aria-hidden="true"/><input type="search" maxLength={160} value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')}/></div><button type="submit" className="ef-primary">{t('searchAction')}</button></form>
        <div className="ef-discussion-category"><label htmlFor="discussion-category">{t('categoryFilterAria')}</label><select id="discussion-category" className="ef-field" value={selectValue} disabled={categoryLoading} onChange={e=>updateParams({kategori:e.target.value})}><option value="">{t('allCategories')}</option>{selectValue&&!categories.some(c=>(c.slug||c.id)===selectValue)&&<option value={selectValue}>{selectValue}</option>}{categories.map(c=><option key={c.id} value={c.slug||c.id}>{categoryLabel(c,locale).name}</option>)}</select>{categoryError&&<button className="ef-secondary" type="button" onClick={loadCategories}><RefreshCw size={15}/>{t('retry')}</button>}</div>
        {(appliedSearch||selectedCategory||activeTab!=='all')&&<button type="button" className="ef-secondary" onClick={reset}><X size={15}/>{t('resetFilters')}</button>}</div>
      </section>
      <section className="ef-panel" aria-label={t('resultsLabel')} aria-busy={loading||moreLoading}>
        <div className="ef-panel-heading"><div><h2>{t('resultsLabel')}</h2><p role="status">{loading?t('loading'):loadError?t('loadError'):t('loadedCount',{count:topics.length})}</p></div></div>
        {loading?<div role="status" className="ef-thread-skeleton" aria-label={t('loading')}>{[1,2,3].map(i=><div aria-hidden="true" key={i}><span/><span/><span/></div>)}</div>:loadError?<div className="ef-state" role="alert"><p>{t('loadError')}</p><button className="ef-secondary" onClick={()=>fetchTopics(1,false)}>{t('retry')}</button></div>:topics.length?<><ul className="ef-feed">{topics.map(topic=><li key={topic.id}><ClassicThreadRow topic={topic}/></li>)}</ul>{hasMore&&<div className="ef-state">{moreError&&<p role="alert">{t('loadMoreError')}</p>}<button type="button" className="ef-secondary" disabled={moreLoading} onClick={()=>fetchTopics(page+1,true)}>{moreLoading?t('loading'):t('loadMore')}</button></div>}</>:<div className="ef-state"><MessageSquare size={28} aria-hidden="true"/><strong>{t('empty')}</strong>{(appliedSearch||selectedCategory||activeTab!=='all')?<button className="ef-secondary" onClick={reset}>{t('resetFilters')}</button>:<Link className="ef-primary" href="/discussions/new">{t('newTopic')}</Link>}</div>}
      </section>
    </section><aside className="min-w-0"><ClassicSidebar/></aside></div>
  </div>;
}
function DiscussionsFallback(){const t=useTranslations('discussions.common');return <div className="ef-state" role="status">{t('loading')}</div>;}
export default function DiscussionsPage(){return <Suspense fallback={<DiscussionsFallback/>}><DiscussionsContent/></Suspense>;}
