'use client';

import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, Suspense } from 'react';
import { Search, Plus, MessageSquare, X, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import ClassicThreadRow, { type ForumThread } from '@/components/forum/classic-thread-row';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import { uniqueById } from '@/lib/forum-search';
import { useTranslations,useLocale } from 'next-intl';
import { categoryLabel } from '@/lib/category-labels';

const tabs=['all','unanswered','solved','pinned','popular'] as const;
type Filter=typeof tabs[number];
type Category={id:string;name:string;slug:string};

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
  const loadMoreRef=useRef<HTMLButtonElement>(null),listRef=useRef<HTMLUListElement>(null),resultHeadingRef=useRef<HTMLHeadingElement>(null);
  const topicsRef=useRef(topics);topicsRef.current=topics;
  const pendingPageFocus=useRef<{key:string;trigger:HTMLButtonElement;topicId:string|null}|null>(null);
  const activeRequest=useRef<AbortController|null>(null);
  const categoryGeneration=useRef(0),categoryController=useRef<AbortController|null>(null);
  const activeListKey=JSON.stringify([selectedCategory,activeTab,appliedSearch]);
  const [resultKey,setResultKey]=useState('');

  useEffect(()=>setSearchQuery(appliedSearch),[appliedSearch]);

  const loadCategories=useCallback(async()=>{
    categoryController.current?.abort();const request=new AbortController();categoryController.current=request;const id=++categoryGeneration.current;
    setCategoryLoading(true);setCategoryError(false);setCategories([]);
    try{
      const response=await fetch('/api/search?mode=categories',{signal:request.signal,cache:'no-store'});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(!Array.isArray(data.categories))throw Error();
      if(id===categoryGeneration.current&&!request.signal.aborted)setCategories(data.categories);
    }catch{if(id===categoryGeneration.current&&!request.signal.aborted)setCategoryError(true);}
    finally{if(id===categoryGeneration.current)setCategoryLoading(false);}
  },[]);
  useEffect(()=>{void loadCategories();return()=>{categoryGeneration.current++;categoryController.current?.abort();};},[loadCategories]);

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
    setResultKey(activeListKey);
    if(append){busyMore.current=true;setMoreLoading(true);setMoreError(false);}
    else{pendingPageFocus.current=null;busyMore.current=false;setTopics([]);setLoading(true);setMoreLoading(false);setMoreError(false);setLoadError(false);setHasMore(false);}
    try{
      const response=await fetch('/api/search?'+new URLSearchParams({mode:'discussions',category:selectedCategory,filter:activeTab,q:appliedSearch,page:String(nextPage)}).toString(),{signal:request.signal,cache:'no-store'});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(id!==generation.current||request.signal.aborted)return;
      if(!Array.isArray(data.results)||typeof data.hasMore!=='boolean')throw Error();
      const rows=data.results as ForumThread[];
      // Focus only follows a completed append if the user is still at the
      // pagination control. Never take focus back after they navigate away.
      const trigger=loadMoreRef.current;
      if(append&&trigger&&document.activeElement===trigger){
        const previousIds=new Set(topicsRef.current.map(row=>row.id));
        const firstNew=rows.find(row=>!previousIds.has(row.id));
        if(firstNew||!data.hasMore)pendingPageFocus.current={key:activeListKey,trigger,topicId:firstNew?.id??null};
      }
      setTopics(old=>append?uniqueById(old,rows):rows);setPage(nextPage);setHasMore(data.hasMore);
    }catch{
      if(id!==generation.current||request.signal.aborted)return;
      if(append)setMoreError(true);else{setTopics([]);setLoadError(true);}
    }finally{
      if(id===generation.current){setLoading(false);setMoreLoading(false);busyMore.current=false;}
    }
  },[selectedCategory,activeTab,appliedSearch,activeListKey]);

  useEffect(()=>{void fetchTopics(1,false);return()=>{generation.current++;activeRequest.current?.abort();busyMore.current=false;};},[fetchTopics]);
  const currentTopics=resultKey===activeListKey?topics:[];
  const currentLoading=loading||resultKey!==activeListKey;
  const currentError=resultKey===activeListKey&&loadError;
  const currentHasMore=resultKey===activeListKey&&hasMore;
  useLayoutEffect(()=>{
    const request=pendingPageFocus.current;
    if(!request)return;
    pendingPageFocus.current=null;
    if(request.key!==activeListKey||resultKey!==activeListKey)return;
    // The final-page button may have just unmounted, causing native focus to
    // fall to body. Otherwise require that the same control still owns focus.
    if(document.activeElement!==request.trigger&&(request.trigger.isConnected||document.activeElement!==document.body))return;
    const title=request.topicId?document.getElementById('thread-title-'+request.topicId):null;
    const link=title&&listRef.current?.contains(title)?title.querySelector<HTMLElement>('a.ef-topic-link'):null;
    (link||resultHeadingRef.current)?.focus();
  },[topics,hasMore,resultKey,activeListKey]);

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
      <section className="ef-panel" aria-label={t('resultsLabel')} aria-busy={currentLoading||moreLoading}>
        <div className="ef-panel-heading"><div><h2 ref={resultHeadingRef} tabIndex={-1}>{t('resultsLabel')}</h2><p role="status">{currentLoading?t('loading'):currentError?t('loadError'):t('loadedCount',{count:currentTopics.length})}</p></div></div>
        {currentLoading?<div role="status" className="ef-thread-skeleton" aria-label={t('loading')}>{[1,2,3].map(i=><div aria-hidden="true" key={i}><span/><span/><span/></div>)}</div>:currentError?<div className="ef-state" role="alert"><p>{t('loadError')}</p><button className="ef-secondary" onClick={()=>fetchTopics(1,false)}>{t('retry')}</button></div>:currentTopics.length?<><ul ref={listRef} className="ef-feed">{currentTopics.map(topic=><li key={topic.id}><ClassicThreadRow topic={topic}/></li>)}</ul>{currentHasMore&&<div className="ef-state">{moreError&&<p role="alert">{t('loadMoreError')}</p>}<button ref={loadMoreRef} type="button" className={`ef-secondary${moreLoading?' opacity-60 cursor-not-allowed':''}`} aria-disabled={moreLoading} onClick={()=>{if(!moreLoading&&!busyMore.current)void fetchTopics(page+1,true);}}>{moreLoading?t('loading'):t('loadMore')}</button></div>}</>:<div className="ef-state"><MessageSquare size={28} aria-hidden="true"/><strong>{t('empty')}</strong>{(appliedSearch||selectedCategory||activeTab!=='all')?<button className="ef-secondary" onClick={reset}>{t('resetFilters')}</button>:<Link className="ef-primary" href="/discussions/new">{t('newTopic')}</Link>}</div>}
      </section>
    </section><div className="min-w-0"><ClassicSidebar/></div></div>
  </div>;
}
function DiscussionsFallback(){const t=useTranslations('discussions.common');return <div className="ef-state" role="status">{t('loading')}</div>;}
export default function DiscussionsPage(){return <Suspense fallback={<DiscussionsFallback/>}><DiscussionsContent/></Suspense>;}
