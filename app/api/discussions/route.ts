import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase';
import {readCategories,readGroups,selectedCategorySlugs,publicCommunityFilter,sameScope,validId,exactRelation,publicFlag} from '@/lib/public-discussion-discovery';

// This cookie-scoped read must never be reused across different viewers.
export const dynamic = 'force-dynamic';
const responseHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'private, no-store',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'Vary': 'Cookie, Authorization',
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ status: 'error', message }, { status, headers: responseHeaders });
}

function integerParameter(value: string | null, fallback: number): number | null {
  if (value === null || value === '') return fallback;
  if (!/^-?\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function publicExcerpt(content:unknown){
  if(typeof content!=='string')return '';
  // Preserve the legacy plain HTML-stripped excerpt while removing recorded
  // audio markup or data URLs before applying the public 200-character bound.
  return content.replace(/\[AUDIO\][\s\S]*?(?:\[\/AUDIO\]|$)/gi,'')
    .replace(/<audio\b[^>]*>[\s\S]*?(?:<\/audio>|$)/gi,'')
    .replace(/data:audio\/[^\s\]"']+/gi,'').replace(/<[^>]*>/g,'').slice(0,200);
}

/**
 * Public REST API: GET /api/discussions
 * EngelsizForum Açık Topluluk Tartışmaları Beslemesi
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawPage = integerParameter(searchParams.get('page'), 1);
  const rawLimit = integerParameter(searchParams.get('limit'), 20);
  if (rawPage === null || rawLimit === null) return jsonError('Geçersiz sayfa veya limit', 400);
  const page = Math.max(1, rawPage);
  const limit = Math.min(50, Math.max(1, rawLimit));
  const category = searchParams.get('category');
  const search = searchParams.get('q');

  const from = (page - 1) * limit;
  const to = from + (limit - 1);
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to)) return jsonError('Geçersiz sayfa veya limit', 400);

  const success=(discussions:unknown[],total:number)=>NextResponse.json({
    status:'success',meta:{page,limit,total,has_more:to<total-1},discussions
  },{headers:responseHeaders});
  try {
    // Keep the existing unconfigured fixture/SSR behavior. Configured reads
    // must prove the actual public count; they never substitute page length.
    if(!isSupabaseConfigured)return success([],0);
    const supabase=await createClient();
    const initialCategories=await readCategories(supabase,true);
    const initialAllowed=new Set(selectedCategorySlugs(initialCategories,category));
    if(!initialAllowed.size)return success([],0);
    const initialGroups=await readGroups(supabase,true);
    const projection:string='id,title,content,slug,author_id,category_id,community_id,is_pinned,is_solved,views_count,comments_count,created_at,author:profiles(id,username,role,avatar_url),category:categories!inner(id,is_private,name,slug)';
    let query=supabase.from('topics').select(projection,{count:'exact'})
      .in('category_id',[...initialAllowed])
      .or('is_private.eq.false,is_private.is.null',{referencedTable:'category'})
      .or(publicCommunityFilter(initialGroups));
    if(category)query=query.eq('category.slug',category);
    if(search)query=query.ilike('title',`%${search}%`);
    const {data,count,error}=await query.order('is_pinned',{ascending:false}).order('created_at',{ascending:false})
      .order('id',{ascending:false}).range(from,to);
    if(error||!Array.isArray(data)||typeof count!=='number'||!Number.isSafeInteger(count)||count<0||
      data.length!==Math.min(limit,Math.max(0,count-from)))return jsonError('Tartışmalar getirilemedi',500);
    const [finalCategories,finalGroups]=await Promise.all([readCategories(supabase,true),readGroups(supabase,true)]);
    const finalAllowed=new Set(selectedCategorySlugs(finalCategories,category));
    // A changed allowlist invalidates the earlier count even if the fetched
    // page appears public. Never publish a fabricated or ambiguous total.
    if(!sameScope(initialAllowed,finalAllowed)||!sameScope(initialGroups,finalGroups))return jsonError('Tartışmalar getirilemedi',500);
    const discussions=[],seen=new Set<string>();
    for(const row of data as any[]){
      if(!validId(row.id)||seen.has(row.id)||!finalAllowed.has(row.category_id)||typeof row.title!=='string')return jsonError('Tartışmalar getirilemedi',500);
      const relation=exactRelation(row.category,row.category_id);
      const publicCategory=finalCategories.get(row.category_id);
      if(!relation||!publicFlag(relation.is_private)||!publicCategory||
        (category&&(publicCategory.slug!==category||relation.slug!==category))||
        (row.community_id!==null&&(!validId(row.community_id)||!finalGroups.has(row.community_id))))return jsonError('Tartışmalar getirilemedi',500);
      const author=validId(row.author_id)?exactRelation(row.author,row.author_id):null;
      seen.add(row.id);
      discussions.push({
        id:row.id,title:row.title,excerpt:publicExcerpt(row.content),
        slug:row.slug,views_count:row.views_count||0,replies_count:row.comments_count||0,is_pinned:!!row.is_pinned,is_solved:!!row.is_solved,
        author:author?{id:author.id,username:author.username,role:author.role,avatar_url:author.avatar_url}:{id:null,username:'Silinmiş kullanıcı',role:'deleted',avatar_url:null,is_deleted:true},
        category:{name:publicCategory.name,slug:publicCategory.slug},created_at:row.created_at,url:`https://www.engelsizforum.com/discussions/${row.id}`
      });
    }
    return success(discussions,count);

  } catch {
    return jsonError('Tartışmalar getirilemedi', 500);
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      ...responseHeaders,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  });
}
