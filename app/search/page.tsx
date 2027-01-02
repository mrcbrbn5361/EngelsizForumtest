'use client';

import React,{useState,useEffect,useLayoutEffect,useCallback,useRef,Suspense,useMemo} from 'react';
import {Search,Mic,MicOff,X,MessageSquare,Calculator,ArrowRight,RefreshCw} from 'lucide-react';
import Link from 'next/link';
import {useSearchParams,useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {searchWithTypoTolerance} from '@/lib/seo-keyword-matrix';
import {categoryLabel} from '@/lib/category-labels';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import ClassicThreadRow,{type ForumThread} from '@/components/forum/classic-thread-row';
import {useTranslations,useLocale} from 'next-intl';
import {useIntlLocale} from '@/hooks/use-locale-format';

type SearchTopic=ForumThread & {snippet?:string};
type Category={id:string;name:string;slug:string};
type SearchNavigationIntent={key:string;queryRevision:number;categoryRevision:number;superseded:Set<string>};
function SearchContent(){
 const t=useTranslations('discussions.search'),locale=useLocale(),intlLocale=useIntlLocale(),params=useSearchParams(),router=useRouter();
 const initialQ=(params.get('q')||params.get('query')||'').slice(0,160),initialCat=params.get('category')||params.get('kategori')||'';
 const [query,setQuery]=useState(initialQ),[categoryId,setCategoryId]=useState(initialCat);
 const [categories,setCategories]=useState<Category[]>([]),[categoryError,setCategoryError]=useState(false),[categoryLoading,setCategoryLoading]=useState(true);
 const [results,setResults]=useState<SearchTopic[]>([]),[loading,setLoading]=useState(false),[failure,setFailure]=useState(false),[truncated,setTruncated]=useState(false);
 const [listening,setListening]=useState(false),[voiceSupported,setVoiceSupported]=useState(false);
 const queryInputRef=useRef<HTMLInputElement>(null);
 const draftRevision=useRef({query:0,category:0});
 const pendingNavigation=useRef<SearchNavigationIntent|null>(null);
 const generation=useRef(0),controller=useRef<AbortController|null>(null),recognition=useRef<any>(null);
 const categoryGeneration=useRef(0),categoryController=useRef<AbortController|null>(null);
 const activeSearchKey=JSON.stringify([initialQ,initialCat]);
 const [resultKey,setResultKey]=useState('');
 const searched=Boolean(initialQ.trim()||initialCat);
 const suggestions=useMemo(()=>initialQ.trim()?searchWithTypoTolerance(initialQ).slice(0,2):[],[initialQ]);
 // URL commits still control results. Only synchronize fields that have not
 // been deliberately edited since our own navigation was requested.
 useLayoutEffect(()=>{
  const intent=pendingNavigation.current;
  if(intent?.key===activeSearchKey){
   pendingNavigation.current=null;
   if(intent.queryRevision===draftRevision.current.query)setQuery(initialQ);
   if(intent.categoryRevision===draftRevision.current.category)setCategoryId(initialCat);
   return;
  }
  if(intent?.superseded.has(activeSearchKey))return;
  pendingNavigation.current=null;
  setQuery(initialQ);setCategoryId(initialCat);
 },[activeSearchKey,initialQ,initialCat]);
 useEffect(()=>{
  const historyNavigation=()=>{pendingNavigation.current=null;};
  window.addEventListener('popstate',historyNavigation);
  return()=>window.removeEventListener('popstate',historyNavigation);
 },[]);
 useEffect(()=>{setVoiceSupported('webkitSpeechRecognition' in window||'SpeechRecognition' in window);return()=>{recognition.current?.abort();recognition.current=null;}},[]);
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

 const runSearch=useCallback(async()=>{
  controller.current?.abort();const request=new AbortController();controller.current=request;const id=++generation.current;
  setResultKey(activeSearchKey);setFailure(false);setTruncated(false);setResults([]);
  if(!searched){setLoading(false);return;}
  setLoading(true);
  try{
   const response=await fetch('/api/search?'+new URLSearchParams({q:initialQ,category:initialCat}).toString(),{signal:request.signal,cache:'no-store'});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(id!==generation.current||request.signal.aborted)return;
   if(!Array.isArray(data.results)||typeof data.truncated!=='boolean')throw Error();
   setTruncated(data.truncated);setResults(data.results);
  }catch{if(id===generation.current&&!request.signal.aborted)setFailure(true);}
  finally{if(id===generation.current)setLoading(false);}
 },[initialCat,initialQ,searched,activeSearchKey]);
 useEffect(()=>{void runSearch();return()=>{generation.current++;controller.current?.abort();};},[runSearch]);
 const currentResults=resultKey===activeSearchKey?results:[];
 const currentLoading=searched&&(loading||resultKey!==activeSearchKey);
 const currentFailure=resultKey===activeSearchKey&&failure;
 const currentTruncated=resultKey===activeSearchKey&&truncated;

 const updateUrl=(q:string,cat:string)=>{
  const normalized=q.trim(),next=new URLSearchParams();
  if(normalized)next.set('q',normalized);if(cat)next.set('category',cat);
  const newPath='/search'+(next.size?'?'+next.toString():'');
  const key=JSON.stringify([normalized,cat]),previous=pendingNavigation.current;
  if(key===activeSearchKey&&(!previous||previous.key===key)){void runSearch();return;}
  const superseded=new Set(previous?.superseded);
  if(previous&&previous.key!==key)superseded.add(previous.key);
  // A clear to the current URL must still supersede an older pending search.
  pendingNavigation.current={key,queryRevision:draftRevision.current.query,categoryRevision:draftRevision.current.category,superseded};
  router.replace(newPath,{scroll:false});
 };
 const submit=(e:React.FormEvent)=>{e.preventDefault();updateUrl(query,categoryId);};
 // Clear buttons disappear when the query is emptied. Return keyboard focus
 // to the persistent query field before that render, including from empty results.
 const clear=()=>{queryInputRef.current?.focus();draftRevision.current.query++;draftRevision.current.category++;setQuery('');setCategoryId('');updateUrl('','');};
 const startVoice=()=>{
  if(listening){recognition.current?.stop();return;}
  if(!voiceSupported){toast.info(t('toasts.voiceUnsupported'));return;}
  const API=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  try{
   const r=new API();recognition.current=r;r.lang=intlLocale;r.interimResults=false;r.maxAlternatives=1;
   r.onstart=()=>setListening(true);
   r.onend=()=>{setListening(false);recognition.current=null;};
   r.onerror=()=>{setListening(false);toast.error(t('voiceError'));};
   r.onresult=(event:any)=>{const transcript=String(event.results?.[0]?.[0]?.transcript||'').trim().slice(0,160);if(transcript){draftRevision.current.query++;setQuery(transcript);updateUrl(transcript,categoryId);}};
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
     <div className="ef-discussion-search"><div className="ef-discussion-searchfield"><Search size={19} aria-hidden="true"/><input ref={queryInputRef} id="forum-search-query" type="search" maxLength={160} value={query} onChange={e=>{draftRevision.current.query++;setQuery(e.target.value);}} placeholder={t('placeholder')}/></div><button type="submit" className="ef-primary"><Search size={18} aria-hidden="true"/>{t('submit')}</button></div>
     <div className="ef-discussion-category"><label htmlFor="forum-search-category">{t('categoryAria')}</label><select id="forum-search-category" className="ef-field" value={selectedValue} disabled={categoryLoading} onChange={e=>{draftRevision.current.category++;setCategoryId(e.target.value);}}><option value="">{t('allForums')}</option>{selectedValue&&!categories.some(c=>c.slug===selectedValue)&&<option value={selectedValue}>{selectedValue}</option>}{categories.map(c=><option key={c.id} value={c.slug||c.id}>{categoryLabel(c,locale).name}</option>)}</select>{categoryError&&<button className="ef-secondary" type="button" onClick={loadCategories}><RefreshCw size={15}/>{t('retry')}</button>}</div>
     <div className="flex flex-wrap gap-2">{voiceSupported&&<button type="button" className="ef-secondary" aria-pressed={listening} onClick={startVoice}>{listening?<MicOff size={18}/>:<Mic size={18}/>} {listening?t('stopVoice'):t('voiceTitle')}</button>}{(query||categoryId||searched)&&<button className="ef-secondary" type="button" onClick={clear}><X size={17}/>{t('clearAria')}</button>}</div>
     {listening&&<p role="status" className="ef-subtle">{t('toasts.listening')}</p>}
    </form>
   </header>
   {suggestions.length>0&&<section className="ef-panel" aria-label={t('relatedTools')}><div className="ef-panel-heading"><h2>{t('relatedTools')}</h2></div><div className="ef-related-tools">{suggestions.map(item=><Link key={item.id} className="ef-path" href={item.targetUrl}><span className="ef-path-icon"><Calculator size={20}/></span><span><strong>{item.primaryTerm}</strong><span>{t('openTarget')}</span></span><ArrowRight size={17}/></Link>)}</div></section>}
   <section className="ef-panel" aria-label={t('resultsLabel')} aria-busy={currentLoading}><div className="ef-panel-heading"><div><h2>{t('resultsLabel')}</h2><p role="status">{currentLoading?t('scanning'):currentFailure?t('failure'):searched?t('resultsHeading',{count:currentResults.length}):t('startPrompt')}</p></div></div>
    {currentLoading?<div className="ef-thread-skeleton" role="status" aria-label={t('scanning')}>{[1,2,3].map(i=><div key={i} aria-hidden="true"><span/><span/><span/></div>)}</div>:currentFailure?<div className="ef-state" role="alert"><p>{t('failure')}</p><button className="ef-secondary" onClick={runSearch}>{t('retry')}</button></div>:!searched?<div className="ef-state"><Search size={28} aria-hidden="true"/><p>{t('startPrompt')}</p><Link className="ef-secondary" href="/discussions">{t('browseTopics')}</Link></div>:currentResults.length?<><ul className="ef-feed">{currentResults.map(topic=><li key={topic.id}><ClassicThreadRow topic={topic}/>{topic.snippet&&<p className="ef-search-snippet">{topic.snippet}</p>}</li>)}</ul>{currentTruncated&&<div className="ef-state"><p>{t('limitNotice')}</p><Link className="ef-secondary" href={'/discussions?'+new URLSearchParams({q:initialQ,kategori:initialCat}).toString()}>{t('browseTopics')}</Link></div>}</>:<div className="ef-state"><MessageSquare size={28} aria-hidden="true"/><p>{t('noResults',{query:initialQ||categoryLabel(categories.find(c=>c.slug===initialCat)||{name:initialCat},locale).name||initialCat})}</p><button className="ef-secondary" onClick={clear}>{t('clearAria')}</button></div>}
   </section>
  </section><div className="min-w-0"><ClassicSidebar/></div></div>
 </div>;
}
function SearchFallback(){const t=useTranslations('discussions.common');return <div className="ef-state" role="status">{t('loading')}</div>;}
export default function SearchPage(){return <Suspense fallback={<SearchFallback/>}><SearchContent/></Suspense>;}
