import { describe, expect, it } from 'vitest';
import { authorizationTemplate, consentPreviewHref, developerButtonDesign, developerButtonSnippet, validDeveloperRedirect, type ButtonOptions } from '@/lib/developer-button-snippet';

const options:ButtonOptions={theme:'dark',size:'lg',layout:'badge',locale:'en',clientId:'fictional id&value',redirectUri:'https://example.invalid/callback?kind=one&part=two'};

describe('developer login button output',()=>{
 it('encodes registered values, and labels the per-request state placeholder',()=>{
  const u=new URL(authorizationTemplate(options.clientId,options.redirectUri));
  expect(u.searchParams.get('client_id')).toBe(options.clientId);
  expect(u.searchParams.get('redirect_uri')).toBe(options.redirectUri);
  expect(u.searchParams.get('state')).toBe('PER_REQUEST_STATE');
 });
 it.each(['https://example.invalid/callback','http://localhost:3000/callback'])('accepts an HTTP(S) callback: %s',uri=>expect(validDeveloperRedirect(uri)).toBe(true));
 it.each(['https://example.invalid/callback#token','javascript:alert(1)','//example.invalid','https://user:pass@example.invalid/callback',''])('rejects unsuitable URI %s',uri=>expect(validDeveloperRedirect(uri)).toBe(false));
 it('only forms the explicit local consent link for complete inputs',()=>{
  expect(consentPreviewHref('',options.redirectUri,'fixture-state')).toBeNull();
  expect(consentPreviewHref(options.clientId,'javascript:bad','fixture-state')).toBeNull();
  expect(consentPreviewHref(options.clientId,options.redirectUri,'')).toBeNull();
  const link=consentPreviewHref(options.clientId,options.redirectUri,'fresh-test-state')!;
  const url=new URL(link,'https://example.invalid');
  expect(url.pathname).toBe('/oauth/authorize');
  expect(url.searchParams.get('redirect_uri')).toBe(options.redirectUri);
  expect(url.searchParams.get('state')).toBe('fresh-test-state');
 });
 it('keeps shared style, size and logo choice in both actual code forms',()=>{
  const design=developerButtonDesign(options);
  expect(design.button.minHeight).toBe('52px');
  expect(design.asset).toBe('/brand/engelsizforum-logo.svg');
  const html=developerButtonSnippet('html',options),react=developerButtonSnippet('react',options);
  expect(html).toContain('min-height:52px');
  expect(html).toContain('background-color:#0f172a');
  expect(html).toContain('href="{{AUTHORIZATION_URL}}"');
  expect(react).toContain('"minHeight": "52px"');
  expect(react).toContain('href={authorizationUrl}');
  for(const code of [html,react]){expect(code).toContain('PER_REQUEST_STATE');expect(code).toContain('Verify that state');expect(code).toContain('Sign in with EngelsizForum');expect(code).not.toContain('state=xyz');}
 });
 it('keeps compact target size and correctly localizes the accessible name',()=>{
  const d=developerButtonDesign({...options,layout:'split',size:'sm',locale:'tr'});
  expect(d.asset).toBe('/favicon.png');
  expect(d.button.minHeight).toBe('44px');
  expect(d.accessibleLabel).toBe('EngelsizForum ile giriş yap');
 });
 it('keeps the fixed hosted asset and original logo modes clearly distinct',()=>{
  const hosted=developerButtonSnippet('svg',options),logo=developerButtonSnippet('logo',options);
  expect(hosted).toContain('fixed 250×44 layout');
  expect(hosted).toContain('theme=dark&amp;text=full');
  expect(logo).toContain('<svg');
  expect(logo).not.toContain('AUTHORIZATION_URL');
 });
});
