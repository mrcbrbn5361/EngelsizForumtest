'use client';

import React,{useCallback,useEffect,useState,useRef} from 'react';
import {supabase,isSupabaseConfigured} from '@/lib/supabase';
import {ForumIndexClient,type DirectoryCategory,type ForumStats} from './forum-index-client';
import {Topic} from '@/types/database';

export function ForumIndex(){
 const [topics,setTopics]=useState<Topic[]>([]),[categories,setCategories]=useState<DirectoryCategory[]>([]);
 const [stats,setStats]=useState<ForumStats|null>(null),[topicLoading,setTopicLoading]=useState(true),[categoryLoading,setCategoryLoading]=useState(true),[statsLoading,setStatsLoading]=useState(true);
 const [topicError,setTopicError]=useState(false),[categoryError,setCategoryError]=useState(false),[statsError,setStatsError]=useState(false);
 const generation=useRef(0);
 const fetchData=useCallback(async()=>{
  const id=++generation.current;
  setTopicLoading(true);setCategoryLoading(true);setStatsLoading(true);setTopicError(false);setCategoryError(false);setStatsError(false);
  if(!isSupabaseConfigured){setTopicError(true);setCategoryError(true);setStatsError(true);setTopicLoading(false);setCategoryLoading(false);setStatsLoading(false);return;}
  // Release each interface section independently; counts must not delay the feed.
  const loadTopics=async()=>{try{
   const {data,error}=await supabase.from('topics').select('id,category_id,author_id,title,content,comments_count,views_count,likes_count,is_pinned,is_locked,is_solved,created_at,updated_at,author:profiles(id,username,avatar_url,full_name),category:categories!inner(id,name,slug,is_private)').or('is_private.eq.false,is_private.is.null',{referencedTable:'category'}).order('is_pinned',{ascending:false}).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(50);
   if(id!==generation.current)return;if(error)throw error;
   setTopics((data||[]).map(t=>({...t,author:Array.isArray(t.author)?t.author[0]:t.author,category:Array.isArray(t.category)?t.category[0]:t.category})) as unknown as Topic[]);
  }catch{if(id===generation.current)setTopicError(true);}finally{if(id===generation.current)setTopicLoading(false);}};
  const loadCategories=async()=>{try{
   const {data,error}=await supabase.from('categories').select('id,name,slug,description,icon,parent_id,topic_count,is_private,sort_order').or('is_private.is.null,is_private.eq.false').order('sort_order',{ascending:true});
   if(id!==generation.current)return;if(error)throw error;setCategories((data||[]) as DirectoryCategory[]);
  }catch{if(id===generation.current)setCategoryError(true);}finally{if(id===generation.current)setCategoryLoading(false);}};
  const loadStats=async()=>{try{
   const onlineSince=new Date(Date.now()-5*60*1000).toISOString();
   const [topics,comments,members,online]=await Promise.all([
    supabase.from('topics').select('id,category:categories!inner(is_private)',{count:'exact',head:true}).or('is_private.eq.false,is_private.is.null',{referencedTable:'category'}),
    supabase.from('comments').select('id',{count:'exact',head:true}),
    supabase.from('profiles').select('id',{count:'exact',head:true}),
    supabase.from('profiles').select('id',{count:'exact',head:true}).gte('last_seen_at',onlineSince)
   ]);
   if(id!==generation.current)return;
   setStats({totalTopics:topics.error?null:topics.count,totalComments:comments.error?null:comments.count,totalMembers:members.error?null:members.count,onlineCount:online.error?null:online.count});
   if(topics.error||comments.error||members.error||online.error)setStatsError(true);
  }catch{if(id===generation.current)setStatsError(true);}finally{if(id===generation.current)setStatsLoading(false);}};
  await Promise.allSettled([loadTopics(),loadCategories(),loadStats()]);
 },[]);
 useEffect(()=>{void fetchData();return()=>{generation.current++;};},[fetchData]);
 return <ForumIndexClient initialTopics={topics} initialCategories={categories} stats={stats} topicLoading={topicLoading} categoryLoading={categoryLoading} statsLoading={statsLoading} topicError={topicError} categoryError={categoryError} statsError={statsError} onRetry={fetchData}/>;
}
