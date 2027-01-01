import { NextRequest } from 'next/server';
import { supabaseServer } from './supabase-server';
import crypto from 'crypto';
import { verifyAccessToken } from './oauth/crypto';

export interface TokenPayload {
  userId: string;
  clientId: string;
  createdAt: number;
  expiresAt: number;
  scope: string;
}

const getSecret = () => {
  const secret = process.env.MASTODON_TOKEN_SECRET;
  if (!secret) {
    throw new Error('MASTODON_TOKEN_SECRET environment variable is required (fail-closed)');
  }
  return secret;
};

/**
 * Extracts and cryptographically verifies the stateless Mastodon access token from the Authorization header.
 */
export function getPayloadFromRequest(req: NextRequest): TokenPayload | null {
  const authHeader = req.headers.get('Authorization') || req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7).trim();
  if (!token.startsWith('ef_token_')) {
    return null;
  }

  try {
    const raw = token.substring(9); // strip 'ef_token_'
    const parts = raw.split('.');
    if (parts.length !== 2) {
      // Reject old unsigned tokens
      return null;
    }

    const [payloadB64, signatureB64] = parts;
    if (!payloadB64 || !signatureB64) {
      return null;
    }

    const secret = getSecret();
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payloadB64)
      .digest('base64url');

    const sigBuffer = Buffer.from(signatureB64);
    const expBuffer = Buffer.from(expectedSignature);
    if (sigBuffer.length !== expBuffer.length || !crypto.timingSafeEqual(sigBuffer, expBuffer)) {
      return null;
    }

    const jsonStr = Buffer.from(payloadB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const payload = JSON.parse(jsonStr) as TokenPayload;

    if (!payload || typeof payload.userId !== 'string' || !payload.userId || !Number.isFinite(payload.createdAt) || !Number.isFinite(payload.expiresAt)) {
      return null;
    }

    // Mandatory expiration check
    if (Date.now() >= payload.expiresAt || payload.expiresAt <= payload.createdAt) {
      return null;
    }

    // createdAt cannot be in the future
    if (payload.createdAt > Date.now()) {
      return null;
    }

    // expiresAt - createdAt max 30 days
    const maxDuration = 30 * 24 * 60 * 60 * 1000;
    if (payload.expiresAt - payload.createdAt > maxDuration) {
      return null;
    }

    // Validate clientId and scope (strict allowlist, no includes)
    if (!payload.clientId || typeof payload.clientId !== 'string') {
      return null;
    }

    const validScopes = ['read', 'write', 'follow', 'read write', 'read write follow', 'write follow', 'read follow'];
    if (!payload.scope || typeof payload.scope !== 'string' || !validScopes.includes(payload.scope)) {
      return null;
    }

    return payload;
  } catch (e) {
    // Never log token or secret
    return null;
  }
}

/**
 * Verifies the request and returns the corresponding user profile from Supabase.
 */
type RequiredScope = 'read' | 'write';

/** Existing stateless legacy tokens may have no row. A row, when present, must agree with the signed claim. A read error fails closed. */
async function legacyTokenAllowed(req: NextRequest, payload: TokenPayload): Promise<boolean> {
  const token = (req.headers.get('authorization') || '').substring(7).trim();
  try {
    const { data: stored, error } = await supabaseServer.from('oauth_tokens')
      .select('revoked,client_id,user_id,scope,expires_at')
      .eq('access_token', token).maybeSingle();
    if (error) return false;
    if (!stored) return true;
    return stored.revoked === false && stored.user_id === payload.userId &&
      stored.client_id === payload.clientId && stored.scope === payload.scope &&
      typeof stored.expires_at === 'string' && Number.isFinite(Date.parse(stored.expires_at)) &&
      Date.parse(stored.expires_at) > Date.now();
  } catch { return false; }
}

/** The existing OAuth issuer produces unprefixed JWTs with exactly the read grant.
 * The read bridge requires an active matching persisted token, not just its signature.
 * This branch deliberately cannot authorize writes, including unusual historic JWT scopes.
 */
async function getCurrentOAuthReadSubject(req: NextRequest): Promise<string | null> {
  const header = req.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.substring(7).trim();
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) return null;
    const claimsHeader = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (claimsHeader?.alg !== 'HS256' || claimsHeader?.typ !== 'JWT') return null;
    const verified = verifyAccessToken(token);
    const claims = verified.payload;
    const now = Math.floor(Date.now() / 1000);
    if (!verified.valid || !claims || claims.iss !== 'https://www.engelsizforum.com' ||
        typeof claims.sub !== 'string' || !claims.sub ||
        typeof claims.client_id !== 'string' || !claims.client_id ||
        claims.scope !== 'read' || !Number.isSafeInteger(claims.iat) ||
        !Number.isSafeInteger(claims.exp) || claims.iat > now || claims.exp <= now ||
        claims.exp <= claims.iat) return null;
    const { data: stored, error } = await supabaseServer.from('oauth_tokens')
      .select('revoked,client_id,user_id,scope,expires_at')
      .eq('access_token', token).maybeSingle();
    if (error || !stored || stored.revoked !== false || stored.user_id !== claims.sub ||
        stored.client_id !== claims.client_id || stored.scope !== claims.scope ||
        typeof stored.expires_at !== 'string' || !Number.isFinite(Date.parse(stored.expires_at)) ||
        Date.parse(stored.expires_at) <= Date.now()) return null;
    return claims.sub;
  } catch {
    return null;
  }
}

export async function verifyMastodonRequest(req: NextRequest, requiredScope: RequiredScope) {
  // Legacy two-part signed tokens retain their established scope grammar and
  // read compatibility. They are stateless; this does not establish revocation.
  const payload = getPayloadFromRequest(req);
  let userId: string | null = null;
  if (payload) {
    if (!payload.scope.split(' ').includes(requiredScope) || !(await legacyTokenAllowed(req, payload))) return null;
    userId = payload.userId;
  } else if (requiredScope === 'read') {
    userId = await getCurrentOAuthReadSubject(req);
  }
  if (!userId) return null;

  try {
    const { data: profile, error } = await supabaseServer
      .from('profiles')
      .select('id, username, full_name, avatar_url, role, account_status')
      .eq('id', userId)
      .single();

    if (error || !profile || (profile.account_status && profile.account_status !== 'active')) {
      return null;
    }

    return profile;
  } catch (err) {
    return null;
  }
}

