import { type NextRequest, NextResponse } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();

  // Canonical domain redirect
  if (url.hostname === 'engelsizforum.miracdeveloper.com.tr') {
    url.hostname = 'engelsizforum.com';
    return NextResponse.redirect(url, 301);
  }

  if (process.env.VERCEL_ENV === 'preview' && (
    url.pathname === '/api/mcp-sync' ||
    (!['GET','HEAD','OPTIONS'].includes(request.method) && (
      url.pathname.startsWith('/api/v1/statuses') || url.pathname === '/api/v1/apps' ||
      url.pathname === '/api/bluesky/post' || url.pathname === '/api/ai/mention' ||
      url.pathname === '/api/visitor-stats'
    ))
  )) return NextResponse.json({error:'preview_read_only'},{status:403});

  // Bypass session middleware for API and MCP manifest routes to keep JSON/SSE responses clean
  if (
    url.pathname.startsWith('/api') ||
    url.pathname === '/webmcp/mcp.json' ||
    url.pathname === '/.well-known/mcp.json'
  ) {
    return NextResponse.next();
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets like .svg, .png, .jpg, .ico, .webm, .html
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|webm|mp3|wav|html)$).*)',
  ],
};

