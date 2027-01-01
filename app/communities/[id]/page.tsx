import { notFound,redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {readCommunityMembership} from '@/lib/community-membership';
import { supabaseServer } from '@/lib/supabase-server';
import {getLocale} from 'next-intl/server';
import {pageMeta} from '@/lib/site-seo';
import { CommunityDetail,CommunityUnavailable } from '@/components/communities/community-detail';

export async function generateMetadata({params}:{params:Promise<{id:string}>}){
 const {id}=await params,locale=await getLocale(),en=locale==='en';
 const generic=()=>pageMeta(locale,en?'Community':'Topluluk',en?'Community detail.':'Topluluk ayrıntısı.','/communities/'+encodeURIComponent(id),{indexable:false});
 try{
  const client=await createClient(),key=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)?'id':'slug';
  const {data,error}=await client.from('communities').select('id,slug,name,description').eq(key,id).or('is_private.eq.false,is_private.is.null').maybeSingle();
  if(error||!data)return generic();
  return pageMeta(locale,data.name,data.description||data.name,'/communities/'+encodeURIComponent(data.slug||data.id));
 }catch{return generic()}
}
export default async function CommunityPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const key=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)?'id':'slug';
 const client=await createClient(),{data:{user:authUser},error:authError}=await client.auth.getUser();
 const user=authError?null:authUser;
 const configured=Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
 const result=await (async()=>{
  if(!configured)return {data:null,error:null};
  try{return await supabaseServer.from('communities').select('id,slug,name,description,category_id').eq(key,id).or('is_private.eq.false,is_private.is.null').maybeSingle()}catch{return {data:null,error:true}}
 })();
 if(result.error)return <CommunityUnavailable/>;
 const community=result.data;
 if(!community){
  const category=await (async()=>{try{return await client.from('categories').select('slug').eq(key,id).or('is_private.eq.false,is_private.is.null').maybeSingle()}catch{return {data:null,error:true}}})();
  if(category.error)return <CommunityUnavailable/>;
  if(category.data)redirect('/category/'+encodeURIComponent(category.data.slug));
  if(!configured)return <CommunityUnavailable/>;
  notFound();
 }
 const [topics,members,viewer]=await Promise.all([
  client.from('topics').select('id,title,comments_count').eq('community_id',community.id).order('created_at',{ascending:false}).limit(50),
  supabaseServer.from('community_members').select('id',{count:'exact',head:true}).eq('community_id',community.id),
  user?readCommunityMembership(supabaseServer,community.id,user.id):Promise.resolve({known:true as const,row:null})
 ]);
 return <CommunityDetail community={community} topics={topics.data||[]} joined={viewer.known&&Boolean(viewer.row)} membershipAvailable={viewer.known} memberCount={members.error?null:(members.count??null)} viewerId={user?.id||null} topicsFailed={Boolean(topics.error)} preview={process.env.VERCEL_ENV==='preview'}/>;
}
