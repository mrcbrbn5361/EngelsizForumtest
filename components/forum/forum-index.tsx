'use client';

import React,{useCallback,useEffect,useMemo,useState,useRef} from 'react';
import {ForumIndexClient,type DirectoryCategory,type ForumStats,type HomeTopic} from './forum-index-client';

const validCount=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
async function request(mode:string,signal:AbortSignal,extra:Record<string,string>={}){
 const response=await fetch('/api/forum-home?'+new URLSearchParams({mode,...extra}).toString(),{signal,cache:'no-store'});
 if(!response.ok)throw Error('Forum unavailable');
 return response.json();
}
export function ForumIndex(){
 const [topics,setTopics]=useState<HomeTopic[]>([]),[categories,setCategories]=useState<DirectoryCategory[]>([]);
 const [stats,setStats]=useState<ForumStats|null>(null),[counts,setCounts]=useState<Record<string,number>|null>(null);
 const [topicLoading,setTopicLoading]=useState(true),[categoryLoading,setCategoryLoading]=useState(true),[statsLoading,setStatsLoading]=useState(true);
 const [topicError,setTopicError]=useState(false),[categoryError,setCategoryError]=useState(false),[statsError,setStatsError]=useState(false);
 const [query,setQuery]=useState(''),[filterState,setFilterState]=useState<{key:string;topics:HomeTopic[];loading:boolean;error:boolean}>({key:'',topics:[],loading:false,error:false});
 const generation=useRef(0),controller=useRef<AbortController|null>(null),filterGeneration=useRef(0);
 const fetchData=useCallback(async()=>{
  controller.current?.abort();const pending=new AbortController();controller.current=pending;
  const id=++generation.current,active=()=>id===generation.current&&!pending.signal.aborted;
  setTopics([]);setCategories([]);setStats(null);setCounts(null);
  setTopicLoading(true);setCategoryLoading(true);setStatsLoading(true);setTopicError(false);setCategoryError(false);setStatsError(false);
  // Release each independent section as soon as its verified response arrives.
  const loadTopics=async()=>{try{
   const data=await request('topics',pending.signal);if(!Array.isArray(data.topics))throw Error();
   if(active())setTopics(data.topics);
  }catch{if(active())setTopicError(true);}finally{if(active())setTopicLoading(false);}};
  const loadCategories=async()=>{try{
   const data=await request('categories',pending.signal);if(!Array.isArray(data.categories))throw Error();
   if(active())setCategories(data.categories);
  }catch{if(active())setCategoryError(true);}finally{if(active())setCategoryLoading(false);}};
  const loadStats=async()=>{try{
   const data=await request('stats',pending.signal);if(!data.stats||typeof data.stats!=='object')throw Error();
   if(!active())return;
   const verified:ForumStats={totalTopics:validCount(data.stats.totalTopics)?data.stats.totalTopics:null,totalComments:validCount(data.stats.totalComments)?data.stats.totalComments:null,totalMembers:validCount(data.stats.totalMembers)?data.stats.totalMembers:null,onlineCount:validCount(data.stats.onlineCount)?data.stats.onlineCount:null};
   setStats(verified);setStatsError(Object.values(verified).some(value=>value===null));
   setCounts(data.categoryTopicCounts&&typeof data.categoryTopicCounts==='object'?data.categoryTopicCounts:null);
  }catch{if(active())setStatsError(true);}finally{if(active())setStatsLoading(false);}};
  await Promise.allSettled([loadTopics(),loadCategories(),loadStats()]);
 },[]);
 useEffect(()=>{void fetchData();return()=>{generation.current++;controller.current?.abort();};},[fetchData]);
 const ids=useMemo(()=>topics.map(topic=>topic.id).join(','),[topics]);
 const filterKey=JSON.stringify([query,ids]);
 useEffect(()=>{
  const id=++filterGeneration.current,pending=new AbortController(),active=()=>id===filterGeneration.current&&!pending.signal.aborted;
  if(!query.trim()||!ids||topicLoading){setFilterState({key:filterKey,topics:[],loading:false,error:false});return()=>pending.abort();}
  setFilterState({key:filterKey,topics:[],loading:true,error:false});
  const timeout=setTimeout(async()=>{try{
   const data=await request('topics',pending.signal,{q:query,ids});
   if(!Array.isArray(data.topics))throw Error();
   if(active())setFilterState({key:filterKey,topics:data.topics,loading:false,error:false});
  }catch{if(active())setFilterState({key:filterKey,topics:[],loading:false,error:true});}},200);
  return()=>{clearTimeout(timeout);pending.abort();};
 },[query,ids,topicLoading,filterKey]);
 const currentFilter=filterState.key===filterKey;
 const displayCategories=useMemo(()=>categories.map(c=>({...c,topic_count:counts&&Object.hasOwn(counts,c.id)&&validCount(counts[c.id])?counts[c.id]:null})),[categories,counts]);
 return <ForumIndexClient initialTopics={topics} initialCategories={displayCategories} stats={stats} topicLoading={topicLoading} categoryLoading={categoryLoading} statsLoading={statsLoading} topicError={topicError} categoryError={categoryError} statsError={statsError} onRetry={fetchData}
  recentQuery={query} onRecentQueryChange={setQuery} filteredTopics={currentFilter?filterState.topics:[]} recentFilterLoading={Boolean(query.trim()&&ids&&(filterState.loading||!currentFilter))} recentFilterError={currentFilter&&filterState.error}/>;
}
