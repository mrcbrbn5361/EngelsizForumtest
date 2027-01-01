import { notFound,redirect } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import {readCommunityMembership} from '@/lib/community-membership';
import { supabaseServer } from '@/lib/supabase-server';
import {getLocale} from 'next-intl/server';
import {pageMeta} from '@/lib/site-seo';
import { CommunityDetail,CommunityUnavailable } from '@/components/communities/community-detail';
import {readCategoryScope,selectedCategories,selectedCategorySlugs,publicFlag,validId,exactRelation} from '@/lib/public-discussion-discovery';

/** This route only displays public groups. The group's own optional category
 * is independent of group visibility, but cannot authorize private topics. */
async function readPublicCommunity(db:SupabaseClient,keyValue:string){
 try{
  if(!keyValue)return {kind:'missing' as const};
  const key=validId(keyValue)?'id':'slug';
  const {data,error}=await db.from('communities').select('id,slug,name,description,category_id,is_private')
   .eq(key,keyValue).or('is_private.eq.false,is_private.is.null').maybeSingle();
  if(error)return {kind:'unavailable' as const};
  if(data===null)return {kind:'missing' as const};
  if(!data||!validId(data.id)||!publicFlag(data.is_private)||typeof data.name!=='string'||typeof data.slug!=='string'||!data.slug||
   (key==='id'?data.id.toLowerCase()!==keyValue.toLowerCase():data.slug!==keyValue))return {kind:'unavailable' as const};
  return {kind:'public' as const,group:{id:data.id,slug:data.slug,name:data.name,
   description:typeof data.description==='string'?data.description:null,category_id:validId(data.category_id)?data.category_id:null}};
 }catch{return {kind:'unavailable' as const};}
}

export async function generateMetadata({params}:{params:Promise<{id:string}>}){
 const {id}=await params,locale=await getLocale(),en=locale==='en';
 const generic=()=>pageMeta(locale,en?'Community':'Topluluk',en?'Community detail.':'Topluluk ayrıntısı.','/communities/'+encodeURIComponent(id),{indexable:false});
 try{
  const client=await createClient(),result=await readPublicCommunity(client,id);
  if(result.kind!=='public')return generic();
  const group=result.group;
  return pageMeta(locale,group.name,group.description||group.name,'/communities/'+encodeURIComponent(group.slug));
 }catch{return generic()}
}

async function fallbackCategory(client:SupabaseClient,id:string){
 try{
  if(!id)return {slug:null,error:false};
  const scope=await readCategoryScope(client);
  const [categoryId]=selectedCategories(scope,id);
  const category=categoryId?scope.get(categoryId):null;
  if(!category||!category.slug||selectedCategorySlugs(scope,category.slug)[0]!==categoryId)return {slug:null,error:false};
  return {slug:category.slug,error:false};
 }catch{return {slug:null,error:true};}
}

export default async function CommunityPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 let client:SupabaseClient;
 try{client=await createClient();}catch{return <CommunityUnavailable/>;}
 const configured=Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
 const result=configured?await readPublicCommunity(supabaseServer,id):{kind:'missing' as const};
 if(result.kind==='unavailable')return <CommunityUnavailable/>;
 if(result.kind==='missing'){
  const fallback=await fallbackCategory(client,id);
  if(fallback.error)return <CommunityUnavailable/>;
  if(fallback.slug)redirect('/category/'+encodeURIComponent(fallback.slug));
  if(!configured)return <CommunityUnavailable/>;
  notFound();
 }
 const initialGroup=result.group;
 const user=await (async()=>{try{
  const {data,error}=await client.auth.getUser();
  return !error&&data.user&&typeof data.user.id==='string'&&data.user.id?data.user:null;
 }catch{return null;}})();
 const topicLookup=async()=>{
  try{
   const scope=await readCategoryScope(client);
   if(!scope.size)return {data:[],scope,error:false};
   const {data,error}=await client.from('topics')
    .select('id,title,comments_count,category_id,community_id,category:categories!inner(id,is_private)')
    .eq('community_id',initialGroup.id).in('category_id',[...scope.keys()])
    .or('is_private.eq.false,is_private.is.null',{referencedTable:'category'})
    .order('created_at',{ascending:false}).order('id',{ascending:false}).limit(50);
   if(error||!Array.isArray(data))return {data:[],scope,error:true};
   return {data,scope,error:false};
  }catch{return {data:[],scope:null,error:true};}
 };
 const countLookup=async()=>{
  try{
   const {count,error}=await supabaseServer.from('community_members').select('id',{count:'exact',head:true}).eq('community_id',initialGroup.id);
   return !error&&typeof count==='number'&&Number.isSafeInteger(count)&&count>=0?count:null;
  }catch{return null;}
 };
 const [topicsResult,memberCount,viewer]=await Promise.all([
  topicLookup(),countLookup(),user?readCommunityMembership(supabaseServer,initialGroup.id,user.id):Promise.resolve({known:true as const,row:null})
 ]);
 const [finalGroup,finalScope]=await Promise.all([readPublicCommunity(supabaseServer,id),readCategoryScope(client).catch(()=>null)]);
 if(finalGroup.kind==='missing')notFound();
 if(finalGroup.kind!=='public'||finalGroup.group.id!==initialGroup.id||finalGroup.group.slug!==initialGroup.slug)return <CommunityUnavailable/>;
 const group=finalGroup.group;
 const topicsFailed=topicsResult.error||!topicsResult.scope||!finalScope;
 const topics=[],seen=new Set<string>();
 if(!topicsFailed&&topicsResult.scope&&finalScope){
  for(const row of topicsResult.data as any[]){
   if(!validId(row.id)||seen.has(row.id)||row.community_id!==group.id||typeof row.title!=='string'||
    !topicsResult.scope.has(row.category_id)||!finalScope.has(row.category_id))continue;
   const category=exactRelation(row.category,row.category_id);
   if(!category||!publicFlag(category.is_private))continue;
   seen.add(row.id);
   topics.push({id:row.id,title:row.title,comments_count:row.comments_count});
  }
 }
 // Preserve a public group's identity and membership even if its optional
 // category is unavailable; only offer the composer link for a verified public category.
 const community={...group,category_id:group.category_id&&topicsResult.scope?.has(group.category_id)&&finalScope?.has(group.category_id)?group.category_id:null};
 return <CommunityDetail community={community} topics={topics} joined={viewer.known&&Boolean(viewer.row)} membershipAvailable={viewer.known} memberCount={memberCount} viewerId={user?.id||null} topicsFailed={topicsFailed} preview={process.env.VERCEL_ENV==='preview'}/>;
}
