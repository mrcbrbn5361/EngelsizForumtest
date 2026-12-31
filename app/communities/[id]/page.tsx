import { notFound,redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { supabaseServer } from '@/lib/supabase-server';
import {getLocale} from 'next-intl/server';
import {pageMeta} from '@/lib/site-seo';
import { CommunityDetail } from '@/components/communities/community-detail';

export async function generateMetadata({params}:{params:Promise<{id:string}>}){
 const {id}=await params,locale=await getLocale(),en=locale==='en';
 const client=await createClient(),key=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)?'id':'slug';
 const {data}=await client.from('communities').select('id,slug,name,description').eq(key,id).or('is_private.eq.false,is_private.is.null').maybeSingle();
 if(!data)return pageMeta(locale,en?'Community':'Topluluk',en?'Community detail.':'Topluluk ayrıntısı.','/communities/'+encodeURIComponent(id),{indexable:false});
 return pageMeta(locale,data.name,data.description||data.name,'/communities/'+encodeURIComponent(data.slug||data.id));
}
export default async function CommunityPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const client=await createClient(),{data:{user}}=await client.auth.getUser();
 const key=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)?'id':'slug';
 const {data:community}=process.env.SUPABASE_SERVICE_ROLE_KEY?await supabaseServer.from('communities').select('id,slug,name,description,category_id').eq(key,id).or('is_private.eq.false,is_private.is.null').maybeSingle():{data:null};
 if(!community){
  const {data:category}=await client.from('categories').select('slug').eq(key,id).or('is_private.eq.false,is_private.is.null').maybeSingle();
  if(category)redirect('/category/'+category.slug);
  notFound();
 }
 const [topics,members,viewer]=await Promise.all([
  client.from('topics').select('id,title,comments_count').eq('community_id',community.id).order('created_at',{ascending:false}).limit(50),
  supabaseServer.from('community_members').select('id',{count:'exact',head:true}).eq('community_id',community.id),
  user?supabaseServer.from('community_members').select('id').eq('community_id',community.id).eq('user_id',user.id).maybeSingle():Promise.resolve({data:null})
 ]);
 return <CommunityDetail community={community} topics={topics.data||[]} joined={Boolean(viewer.data)} memberCount={members.count||0} preview={process.env.VERCEL_ENV==='preview'}/>;
}
