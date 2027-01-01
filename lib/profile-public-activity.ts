import type {SupabaseClient} from '@supabase/supabase-js';
import {readCategoryScope,readGroups,publicCommunityFilter,publicFlag,validId,exactRelation,sameScope,type PublicCategoryScopeRow} from './public-discussion-discovery';

type Scope={categories:Map<string,PublicCategoryScopeRow>;groups:Set<string>;exact:boolean};
const validCount=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
const TOTAL_SCOPE_LIMIT=1000,RECENT_LIMIT=10;
async function loadScope(db:SupabaseClient):Promise<Scope|null>{
 try{
  const [categories,groups]=await Promise.all([readCategoryScope(db,true),readGroups(db,true)]);
  return {categories,groups,exact:true};
 }catch{
  // Missing exact proof must not fabricate counts. A verified partial public
  // ancestry snapshot can still safely show individual recent topics.
  try{
   const [categories,groups]=await Promise.all([readCategoryScope(db),readGroups(db)]);
   return {categories,groups,exact:false};
  }catch{return null;}
 }
}
function publicTopic(row:any,scope:Scope){
 const relation=exactRelation(row.category,row.category_id);
 return validId(row.id)&&scope.categories.has(row.category_id)&&relation&&publicFlag(relation.is_private)&&
  (row.community_id===null||(validId(row.community_id)&&scope.groups.has(row.community_id)));
}
function scopedTopics(db:SupabaseClient,scope:Scope,projection:string){
 return db.from('topics').select(projection,{count:'exact'}).in('category_id',[...scope.categories.keys()])
  .or('is_private.eq.false,is_private.is_null',{referencedTable:'category'}).or(publicCommunityFilter(scope.groups));
}
async function readRecent(db:SupabaseClient,scope:Scope,authorId:string){
 try{
  if(!scope.categories.size)return {data:[],count:0,error:false};
  const {data,count,error}=await scopedTopics(db,scope,'id,title,author_id,category_id,community_id,created_at,comments_count,views_count,category:categories!inner(id,is_private)')
   .eq('author_id',authorId).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(RECENT_LIMIT);
  if(error||!Array.isArray(data))return {data:[],count:null,error:true};
  return {data,count,error:false};
 }catch{return {data:[],count:null,error:true};}
}
async function readPublicReplyCount(db:SupabaseClient,scope:Scope,authorId:string){
 try{
  if(!scope.exact)return null;
  if(!scope.categories.size)return 0;
  // A member can reply to any public topic, not only topics they authored.
  // Enumerate only a bounded complete verified public topic ID set.
  const read=()=>scopedTopics(db,scope,'id,category_id,community_id,category:categories!inner(id,is_private)').order('id',{ascending:true}).limit(TOTAL_SCOPE_LIMIT);
  const first=await read();
  if(first.error||!Array.isArray(first.data)||!validCount(first.count)||first.count!==first.data.length||first.count>TOTAL_SCOPE_LIMIT)return null;
  const identities=new Map<string,string>();
  for(const row of first.data as any[]){
   if(!publicTopic(row,scope)||identities.has(row.id))return null;
   identities.set(row.id,row.category_id+':'+row.community_id);
  }
  let count:number|null=0;
  if(identities.size){
   const result=await db.from('comments').select('id',{count:'exact',head:true}).eq('author_id',authorId)
    .in('topic_id',[...identities.keys()]).or('visibility.eq.public,visibility.is.null');
   count=!result.error&&validCount(result.count)?result.count:null;
  }
  if(count===null)return null;
  const verified=await read();
  if(verified.error||verified.count!==first.count||!Array.isArray(verified.data)||verified.data.length!==identities.size)return null;
  const seen=new Set<string>();
  for(const row of verified.data as any[]){
   if(!publicTopic(row,scope)||seen.has(row.id)||identities.get(row.id)!==row.category_id+':'+row.community_id)return null;
   seen.add(row.id);
  }
  return sameScope(new Set(identities.keys()),seen)?count:null;
 }catch{return null;}
}

export async function readProfilePublicActivity(db:SupabaseClient,authorId:string){
 const unavailable={stats:{topicCount:null,commentCount:null},recentTopics:[],recentTopicsUnavailable:true};
 const initial=await loadScope(db);
 if(!initial)return unavailable;
 const [recent,replyCount]=await Promise.all([readRecent(db,initial,authorId),readPublicReplyCount(db,initial,authorId)]);
 const final=await loadScope(db);
 if(!final)return unavailable;
 const recentTopics=[],seen=new Set<string>();
 if(!recent.error){
  for(const row of recent.data as any[]){
   if(!publicTopic(row,initial)||!publicTopic(row,final)||row.author_id!==authorId||typeof row.title!=='string'||seen.has(row.id))continue;
   seen.add(row.id);
   recentTopics.push({id:row.id,title:row.title,created_at:row.created_at,comments_count:row.comments_count??0,views_count:row.views_count??0});
  }
 }
 const scopeStable=initial.exact&&final.exact&&sameScope(new Set(initial.categories.keys()),new Set(final.categories.keys()))&&sameScope(initial.groups,final.groups);
 const topicCount=scopeStable&&!recent.error&&validCount(recent.count)&&recent.data.length===Math.min(recent.count,RECENT_LIMIT)&&recentTopics.length===recent.data.length?recent.count:null;
 return {stats:{topicCount,commentCount:scopeStable?replyCount:null},recentTopics,recentTopicsUnavailable:recent.error};
}
