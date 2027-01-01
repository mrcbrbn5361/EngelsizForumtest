import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase';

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

  try {
    if (isSupabaseConfigured) {
      const supabase = await createClient();
      let query = supabase
        .from('topics')
        .select(`
          id, title, content, is_pinned, is_locked, is_solved,
          views_count, comments_count, created_at, updated_at, slug,
          author:profiles(id, username, role, avatar_url),
          category:categories(name, slug)
        `, { count: 'exact' });

      if (category) {
        query = query.eq('category.slug', category);
      }

      if (search) {
        query = query.ilike('title', `%${search}%`);
      }

      const { data, count, error } = await query
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error || !data) return jsonError('Tartışmalar getirilemedi', 500);
      if (data.length > 0) {
        return NextResponse.json({
          status: 'success',
          meta: {
            page,
            limit,
            total: count || data.length,
            has_more: (count ? to < count - 1 : false),
          },
          discussions: data.map(item => ({
            id: item.id,
            title: item.title,
            excerpt: item.content ? item.content.slice(0, 200).replace(/<[^>]*>/g, '') : '',
            slug: item.slug,
            views_count: item.views_count || 0,
            replies_count: item.comments_count || 0,
            is_pinned: !!item.is_pinned,
            is_solved: !!item.is_solved,
            author: item.author || { id: null, username: 'Silinmiş kullanıcı', role: 'deleted', avatar_url: null, is_deleted: true },
            category: item.category || { name: 'Genel', slug: 'genel' },
            created_at: item.created_at,
            url: `https://www.engelsizforum.com/discussions/${item.id}`,
          }))
        }, {
          headers: responseHeaders
        });
      }
    }

    return NextResponse.json({
      status: 'success',
      meta: {
        page,
        limit,
        total: 0,
        has_more: false,
      },
      discussions: []
    }, {
      headers: responseHeaders
    });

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
