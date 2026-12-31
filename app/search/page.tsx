'use client';

import React,{useState,useEffect,useCallback,useRef,Suspense,useMemo} from 'react';
import {Search,Mic,MicOff,X,MessageSquare,Calculator,ArrowRight,RefreshCw} from 'lucide-react';
import Link from 'next/link';
import {useSearchParams,useRouter} from 'next/navigation';
import {supabase,isSupabaseConfigured} from '@/lib/supabase';
import {toast} from 'sonner';
import {forumSearchTerms,buildTopicSearchFilter,isCategoryId,isCategorySlug} from '@/lib/forum-search';
import {searchWithTypoTolerance} from '@/lib/seo-keyword-matrix';
import {categoryLabel} from '@/lib/category-labels';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import ClassicThreadRow,{type ForumThread} from '@/components/forum/classic-thread-row';
import {useTranslations,useLocale} from 'next-intl';
import {useIntlLocale} from '@/hooks/use-locale-format';

type SearchTopic=ForumThread & {content?:string};
type Category={id:string;name:string;slug:string};
function SearchContent(){
 const t=useTranslations('discussions.search'),locale=useLocale(),intlLocale=useIntlLocale(),params=useSearchParams(),router=useRouter();
 const initialQ=(params.get('q')||params.get('query')||'').slice(0,160),initialCat=params.get('category')||params.get('kategori')||'';
 const [query,setQuery]=useState(initialQ),[categoryId,setCategoryId]=useState(initialCat);
 const [categories,setCategories]=useState<Category[]>([]),[categoryError,setCategoryError]=useState(false),[categoryLoading,setCategoryLoading]=useState(true);
 const [results,setResults]=useState<SearchTopic[]>([]),[loading,setLoading]=useState(false),[failure,setFailure]=useState(false),[truncated,setTruncated]=useState(false);
 const [listening,setListening]=useState(false),[voiceSupported,setVoiceSupported]=useState(false);
 const generation=useRef(0),controller=useRef<AbortController|null>(null),recognition=useRef<any>(null);
 const searched=Boolean(initialQ.trim()||initialCat);
 const terms=useMemo(()=>forumSearchTerms(initialQ),[initialQ]);
 const suggestions=useMemo(()=>initialQ.trim()?searchWithTypoTolerance(initialQ).slice(0,2):[],[initialQ]);
 useEffect(()=>{setQuery(initialQ);setCategoryId(initialCat);},[initialQ,initialCat]);
 useEffect(()=>{setVoiceSupported('webkitSpeechRecognition' in window||'SpeechRecognition' in window);return()=>{recognition.current?.abort();recognition.current=null;}},[]);
 const loadCategories=useCallback(async()=>{
  setCategoryLoading(true);setCategoryError(false);
  try{if(!isSupabaseConfigured)throw Error();const {data,error}=await supabase.from('categories').select('id,name,slug').or('is_private.eq.false,is_private.is.null').order('name');if(error)throw error;setCategories(data||[]);}
  catch{setCategoryError(true);}finally{setCategoryLoading(false);}
 },[]);
 useEffect(()=>{void loadCategories();},[loadCategories]);

 const runSearch=useCallback(async()=>{
  controller.current?.abort();const request=new AbortController();controller.current=request;const id=++generation.current;
  setFailure(false);setTruncated(false);setResults([]);
  if(!searched){setLoading(false);return;}
  setLoading(true);
  try{
   if(!isSupabaseConfigured)throw Error();
   if((initialCat&&!isCategoryId(initialCat)&&!isCategorySlug(initialCat))||(initialQ.trim()&&!terms.length))return;
   let builder=supabase.from('topics').select(`id,title,content,author_id,category_id,views_count,comments_count,created_at,is_pinned,is_locked,is_solved,category:categories!inner(id,name,slug,is_private),author:profiles(id,username,avatar_url)`).or('is_private.eq.false,is_private.is.null',{referencedTable:'category'});
   if(terms.length)builder=builder.or(buildTopicSearchFilter(terms));
   if(initialCat)builder=isCategoryId(initialCat)?builder.eq('category_id',initialCat):builder.eq('category.slug',initialCat);
   const {data,error}=await builder.order('created_at',{ascending:false}).order('id',{ascending:false}).limit(51).abortSignal(request.signal);
   if(id!==generation.current||request.signal.aborted)return;
   if(error)throw error;
   setTruncated((data||[]).length>50);
   setResults((data||[]).slice(0,50).map(row=>({...row,category:Array.isArray(row.category)?row.category[0]:row.category,author:Array.isArray(row.author)?row.author[0]:row.author,replyCount:row.comments_count||0,viewCount:row.views_count||0})) as unknown as SearchTopic[]);
  }catch{if(id===generation.current&&!request.signal.aborted)setFailure(true);}
  finally{if(id===generation.current)setLoading(false);}
 },[initialCat,initialQ,searched,terms]);
 useEffect(()=>{void runSearch();return()=>{generation.current++;controller.current?.abort();};},[runSearch]);

 const updateUrl=(q:string,cat:string)=>{
  const next=new URLSearchParams();if(q.trim())next.set('q',q.trim());if(cat)next.set('category',cat);
  const newPath='/search'+(next.size?'?'+next.toString():'');
  if(q.trim()===initialQ&&cat===initialCat){void runSearch();return;}
  router.replace(newPath,{scroll:false});
 };
 const submit=(e:React.FormEvent)=>{e.preventDefault();updateUrl(query,categoryId);};
 const clear=()=>{setQuery('');setCategoryId('');updateUrl('','');};
 const startVoice=()=>{
  if(listening){recognition.current?.stop();return;}
  if(!voiceSupported){toast.info(t('toasts.voiceUnsupported'));return;}
  const API=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  try{
   const r=new API();recognition.current=r;r.lang=intlLocale;r.interimResults=false;r.maxAlternatives=1;
   r.onstart=()=>setListening(true);
   r.onend=()=>{setListening(false);recognition.current=null;};
   r.onerror=()=>{setListening(false);toast.error(t('voiceError'));};
   r.onresult=(event:any)=>{const transcript=String(event.results?.[0]?.[0]?.transcript||'').trim().slice(0,160);if(transcript){setQuery(transcript);updateUrl(transcript,categoryId);}};
   r.start();
  }catch{setListening(false);toast.error(t('voiceError'));}
 };
 const selectedValue=categories.find(c=>c.id===categoryId)?.slug||categoryId;
 return <div className="ef-discussion-workspace space-y-6">
  <nav className="ef-breadcrumb" aria-label={t('breadcrumbLabel')}><Link href="/">{t('breadcrumb.home')}</Link><span aria-hidden="true">/</span><Link href="/discussions">{t('breadcrumb.forums')}</Link><span aria-hidden="true">/</span><span aria-current="page">{t('breadcrumb.current')}</span></nav>
  <div className="ef-forum-layout"><section className="min-w-0 space-y-5" aria-labelledby="search-heading">
   <header className="ef-panel"><div className="ef-panel-heading"><div><h1 id="search-heading" className="text-2xl sm:text-3xl font-bold font-heading text-fg">{t('heading')}</h1><p>{t('description')}</p></div></div>
    <form role="search" aria-label={t('queryLabel')} className="ef-discussion-filters" onSubmit={submit}>
     <label htmlFor="forum-search-query" className="font-semibold text-fg-2">{t('queryLabel')}</label>
     <div className="ef-discussion-search"><div className="ef-discussion-searchfield"><Search size={19} aria-hidden="true"/><input id="forum-search-query" type="search" maxLength={160} value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('placeholder')}/></div><button type="submit" className="ef-primary"><Search size={18} aria-hidden="true"/>{t('submit')}</button></div>
     <div className="ef-discussion-category"><label htmlFor="forum-search-category">{t('categoryAria')}</label><select id="forum-search-category" className="ef-field" value={selectedValue} disabled={categoryLoading} onChange={e=>setCategoryId(e.target.value)}><option value="">{t('allForums')}</option>{selectedValue&&!categories.some(c=>c.slug===selectedValue)&&<option value={selectedValue}>{selectedValue}</option>}{categories.map(c=><option key={c.id} value={c.slug||c.id}>{categoryLabel(c,locale).name}</option>)}</select>{categoryError&&<button className="ef-secondary" type="button" onClick={loadCategories}><RefreshCw size={15}/>{t('retry')}</button>}</div>
     <div className="flex flex-wrap gap-2">{voiceSupported&&<button type="button" className="ef-secondary" aria-pressed={listening} onClick={startVoice}>{listening?<MicOff size={18}/>:<Mic size={18}/>} {listening?t('stopVoice'):t('voiceTitle')}</button>}{(query||categoryId||searched)&&<button className="ef-secondary" type="button" onClick={clear}><X size={17}/>{t('clearAria')}</button>}</div>
     {listening&&<p role="status" className="ef-subtle">{t('toasts.listening')}</p>}
    </form>
   </header>
   {suggestions.length>0&&<section className="ef-panel" aria-label={t('relatedTools')}><div className="ef-panel-heading"><h2>{t('relatedTools')}</h2></div><div className="ef-related-tools">{suggestions.map(item=><Link key={item.id} className="ef-path" href={item.targetUrl}><span className="ef-path-icon"><Calculator size={20}/></span><span><strong>{item.primaryTerm}</strong><span>{t('openTarget')}</span></span><ArrowRight size={17}/></Link>)}</div></section>}
   <section className="ef-panel" aria-label={t('resultsLabel')} aria-busy={loading}><div className="ef-panel-heading"><div><h2>{t('resultsLabel')}</h2><p role="status">{loading?t('scanning'):failure?t('failure'):searched?t('resultsHeading',{count:results.length}):t('startPrompt')}</p></div></div>
    {loading?<div className="ef-thread-skeleton" role="status" aria-label={t('scanning')}>{[1,2,3].map(i=><div key={i} aria-hidden="true"><span/><span/><span/></div>)}</div>:failure?<div className="ef-state" role="alert"><p>{t('failure')}</p><button className="ef-secondary" onClick={runSearch}>{t('retry')}</button></div>:!searched?<div className="ef-state"><Search size={28} aria-hidden="true"/><p>{t('startPrompt')}</p><Link className="ef-secondary" href="/discussions">{t('browseTopics')}</Link></div>:results.length?<><ul className="ef-feed">{results.map(topic=><li key={topic.id}><ClassicThreadRow topic={topic}/>{topic.content&&<p className="ef-search-snippet">{topic.content.replace(/[#*`_\[\]]/g,'')}</p>}</li>)}</ul>{truncated&&<div className="ef-state"><p>{t('limitNotice')}</p><Link className="ef-secondary" href={'/discussions?'+new URLSearchParams({q:initialQ,kategori:initialCat}).toString()}>{t('browseTopics')}</Link></div>}</>:<div className="ef-state"><MessageSquare size={28} aria-hidden="true"/><p>{t('noResults',{query:initialQ||categoryLabel(categories.find(c=>c.slug===initialCat)||{name:initialCat},locale).name||initialCat})}</p><button className="ef-secondary" onClick={clear}>{t('clearAria')}</button></div>}
   </section>
  </section><aside className="min-w-0"><ClassicSidebar/></aside></div>
 </div>;
}
function SearchFallback(){const t=useTranslations('discussions.common');return <div className="ef-state" role="status">{t('loading')}</div>;}
export default function SearchPage(){return <Suspense fallback={<SearchFallback/>}><SearchContent/></Suspense>;}
