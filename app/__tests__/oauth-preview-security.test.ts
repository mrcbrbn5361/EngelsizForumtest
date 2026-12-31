import { describe, expect, it, vi } from 'vitest';
import { isAllowedOAuthRedirect, OOB_REDIRECT_URI, oauthCallbackUri } from '@/lib/oauth/redirect';
import { getJwtSecret, generateAccessToken, verifyAccessToken } from '@/lib/oauth/crypto';

describe('OAuth redirect validation',()=>{
 it('accepts registered exact HTTPS and local callback addresses',()=>{
  expect(isAllowedOAuthRedirect(['https://example.com/callback'],'https://example.com/callback')).toBe(true);
  expect(isAllowedOAuthRedirect(['http://127.0.0.1:3000/callback'],'http://127.0.0.1:3000/callback')).toBe(true);
 });
 it('rejects unregistered, unsafe schemes, fragments and credentials',()=>{
  for(const uri of ['https://other.com/callback','javascript:alert(1)','http://other.com/callback','https://example.com/callback#done','https://user:pass@example.com/']){
   expect(isAllowedOAuthRedirect(['https://example.com/callback'],uri)).toBe(false);
  }
  for(const uri of ['javascript:alert(1)','http://other.com/callback','https://example.com/callback#done','https://user:pass@example.com/']){
   expect(isAllowedOAuthRedirect([uri],uri)).toBe(false);
  }
 });
 it('does not interpret a substring as an OOB redirect',()=>{
  expect(isAllowedOAuthRedirect([OOB_REDIRECT_URI],OOB_REDIRECT_URI)).toBe(true);
  expect(isAllowedOAuthRedirect([OOB_REDIRECT_URI],'https://example.com/?value='+OOB_REDIRECT_URI)).toBe(false);
 });
 it('preserves existing query and encodes state safely',()=>{
  const url=new URL(oauthCallbackUri('https://example.com/callback?source=app',{code:'abc',state:'value&extra=bad'}));
  expect(url.searchParams.get('source')).toBe('app');
  expect(url.searchParams.get('state')).toBe('value&extra=bad');
  expect(url.searchParams.has('extra')).toBe(false);
 });
});

describe('OAuth signing',()=>{
 it('fails closed without a configured signing key',()=>{
  vi.stubEnv('OAUTH_JWT_SECRET','');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','');vi.stubEnv('MASTODON_TOKEN_SECRET','');
  try{expect(()=>getJwtSecret()).toThrow('not configured');}finally{vi.unstubAllEnvs();}
 });
 it('verifies tokens with the configured key only',()=>{
  vi.stubEnv('OAUTH_JWT_SECRET','synthetic-test-secret-not-used-in-production');
  try{
   const token=generateAccessToken('synthetic-user','synthetic-client').access_token;
   expect(verifyAccessToken(token).valid).toBe(true);
   vi.stubEnv('OAUTH_JWT_SECRET','different-synthetic-test-secret');
   expect(verifyAccessToken(token).valid).toBe(false);
  }finally{vi.unstubAllEnvs();}
 });
});

import { isPreviewWrite, previewGuardedFetch } from '@/lib/preview-write-guard';
describe('Shared-data preview guard',()=>{
 it('blocks application writes but permits reads and session refresh',()=>{
  expect(isPreviewWrite('POST','/rest/v1/topics')).toBe(true);
  expect(isPreviewWrite('PATCH','/rest/v1/profiles')).toBe(true);
  expect(isPreviewWrite('DELETE','/storage/v1/object/avatars')).toBe(true);
  expect(isPreviewWrite('POST','/auth/v1/signup')).toBe(true);
  expect(isPreviewWrite('GET','/rest/v1/topics')).toBe(false);
  expect(isPreviewWrite('POST','/auth/v1/token')).toBe(false);
  expect(isPreviewWrite('POST','/storage/v1/object/sign/avatars/example.png')).toBe(false);
 });
 it('returns a safe error without transmitting blocked requests',async()=>{
  const fetchMock=vi.fn();
  vi.stubGlobal('fetch',fetchMock);
  try{
   const response=await previewGuardedFetch(()=>true)('https://synthetic.supabase.co/rest/v1/topics',{method:'POST'});
   expect(response.status).toBe(403);expect(fetchMock).not.toHaveBeenCalled();
  }finally{vi.unstubAllGlobals();}
 });
});
