import { NextRequest } from 'next/server';
import {
  GET as handleManifestGet,
  OPTIONS as handleManifestOptions,
} from '../../api/well-known/mcp.json/route';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Serves the MCP manifest JSON at /webmcp/mcp.json using the existing
 * well-known manifest handler so both URLs stay in sync.
 */
export async function GET(req: NextRequest) {
  return handleManifestGet(req);
}

/**
 * Handles CORS preflight requests for /webmcp/mcp.json.
 */
export async function OPTIONS() {
  return handleManifestOptions();
}
