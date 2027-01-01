import type {MetadataRoute} from 'next';
import {createClient} from '@supabase/supabase-js';
import {publicSitemap,type SitemapRow} from '@/lib/site-seo';
export const revalidate=3600;
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 if(process.env.VERCEL_ENV==='preview')return [];
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!anon)return publicSitemap([],[],[]);
 try{
  // Anonymous read-only client; explicit visibility constraints and fail-closed
  // checks in publicSitemap. No privileged key, profile data or writes.
  const db=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const [categories,communities,topics]=await Promise.all([
   db.from('categories').select('id,slug,parent_id,is_private,created_at').or('is_private.eq.false,is_private.is.null'),
   db.from('communities').select('id,slug,is_private,created_at').or('is_private.eq.false,is_private.is.null'),
   db.from('topics').select('id,category_id,community_id,created_at,updated_at,category:categories!inner(id,is_private)').or('is_private.eq.false,is_private.is.null',{referencedTable:'category'}).order('created_at',{ascending:false}).limit(1000)
  ]);
  return publicSitemap((categories.error?[]:categories.data||[]) as SitemapRow[],(communities.error?[]:communities.data||[]) as SitemapRow[],(topics.error?[]:topics.data||[]) as SitemapRow[]);
 }catch{return publicSitemap([],[],[]);}
}
