import { beforeEach, afterEach, describe, expect, test, vi } from 'vitest';
import { NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { generateAccessToken } from '@/lib/oauth/crypto';
import { GET as accountGET } from '../api/v1/accounts/verify_credentials/route';
import { GET as homeGET } from '../api/v1/timelines/home/route';
import { POST as statusPOST } from '../api/v1/statuses/route';
const mocks = vi.hoisted(() => ({from:vi.fn(), lookupToken:vi.fn(),lookupProfile:vi.fn(),feed:vi.fn(),privilegedMutation:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:mocks.from,rpc:mocks.privilegedMutation}}));
vi.mock('@/lib/mastodon-public-feed',()=>({createPublicMastodonClient:()=>({}),getPublicMastodonTopics:mocks.feed,PUBLIC_PROFILE_FIELDS:'id'}));
const legacyKey='fixture-only-legacy-signing',oauthKey='fixture-only-current-signing',user='fixture-user',client='fixture-client';
const record=(patch:object={})=>({revoked:false,user_id:user,client_id:client,scope:'read',expires_at:new Date(Date.now()+60000).toISOString(),...patch});
const legacy=(scope:string='read',patch:object={})=>{
 const body=Buffer.from(JSON.stringify({userId:user,clientId:client,createdAt:Date.now()-1000,expiresAt:Date.now()+60000,scope,...patch})).toString('base64url');
 return 'ef_token_'+body+'.'+crypto.createHmac('sha256',legacyKey).update(body).digest('base64url');
};
const jwt=(patch:object={},hdr:object={})=>{
 const now=Math.floor(Date.now()/1000);
 const p={sub:user,client_id:client,scope:'read',iat:now,exp:now+3600,iss:'https://www.engelsizforum.com',...patch};
 const a=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT',...hdr})).toString('base64url'),b=Buffer.from(JSON.stringify(p)).toString('base64url');
 return a+'.'+b+'.'+crypto.createHmac('sha256',oauthKey).update(a+'.'+b).digest('base64url');
};
const get=(token:string,kind:'home'|'account'='account')=>{
 const req=new NextRequest('https://example.invalid/api/v1/'+kind,{headers:{authorization:'Bearer '+token}});
 return kind==='home'?homeGET(req):accountGET(req);
};
const post=(token:string,body:object={})=>statusPOST(new NextRequest('https://example.invalid/api/v1/statuses',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)}));
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('MASTODON_TOKEN_SECRET',legacyKey);vi.stubEnv('OAUTH_JWT_SECRET',oauthKey);
 mocks.lookupToken.mockResolvedValue({data:null,error:null});mocks.lookupProfile.mockResolvedValue({data:{id:user,username:'fixture',account_status:'active'},error:null});mocks.feed.mockResolvedValue({data:[],error:null});
 mocks.from.mockImplementation(table=>{
  const read=table==='oauth_tokens'?mocks.lookupToken:table==='profiles'?mocks.lookupProfile:null;
  if(!read)throw Error('Unexpected privileged table/mutation');
  return {select:(projection:string)=>({eq:(field:string,value:string)=>({maybeSingle:()=>read(projection,field,value),single:()=>read(projection,field,value)})}),insert:mocks.privilegedMutation,update:mocks.privilegedMutation,delete:mocks.privilegedMutation};
 });
});
afterEach(()=>{expect(mocks.privilegedMutation).not.toHaveBeenCalled();vi.unstubAllEnvs();});
describe('actual Mastodon handlers, synthetic tokens and data only',()=>{
 test('current issuer access token authenticates both read endpoints with exact persisted row; no write grant',async()=>{
  const token=generateAccessToken(user,client,'read',3600).access_token;
  mocks.lookupToken.mockResolvedValue({data:record(),error:null});
  expect((await get(token)).status).toBe(200);expect((await get(token,'home')).status).toBe(200);
  expect(mocks.lookupToken).toHaveBeenCalledTimes(2);
  expect(mocks.lookupToken.mock.calls.every(([projection,field,value]) => projection==='revoked,client_id,user_id,scope,expires_at' && field==='access_token' && value===token)).toBe(true);
  expect(mocks.lookupProfile).toHaveBeenCalledTimes(2);expect(mocks.feed).toHaveBeenCalledOnce();
  expect((await post(token,{status:'fixture must not mutate'})).status).toBe(401);
  expect(mocks.lookupToken).toHaveBeenCalledTimes(2);
 });
 test.each(['read','read write','read write follow','read follow'])('legacy %s read remains valid without row',async scope=>{
  const token=legacy(scope); expect((await get(token)).status).toBe(200); expect((await get(token,'home')).status).toBe(200);
 });
 test.each(['write','read write','read write follow','write follow'])('legacy %s retains existing write gate, empty body 422, no mutation',async scope=>{
  expect((await post(legacy(scope))).status).toBe(422);
 });
 test.each(['read','read follow','follow','notread','read  write','read:all',''])('legacy insufficient/unknown scope %s cannot post',async scope=>{
  expect((await post(legacy(scope),{status:'blocked fixture'})).status).toBe(401);expect(mocks.from).not.toHaveBeenCalled();
 });
 test.each(['write','follow','write follow','bread',''])('legacy %s cannot read',async scope=>{
  expect((await get(legacy(scope))).status).toBe(401);expect(mocks.from).not.toHaveBeenCalled();
 });
 test.each(['write','read write','follow','read:all',''])('modern %s cannot read or post',async scope=>{
  const token=jwt({scope});expect((await get(token)).status).toBe(401);expect((await post(token,{status:'blocked fixture'})).status).toBe(401);expect(mocks.from).not.toHaveBeenCalled();
 });
 test.each([
  {revoked:true},{revoked:null},{user_id:'different'},{client_id:'different'},{scope:'write'},
  {expires_at:'invalid'},{expires_at:'2000-01-01T00:00:00Z'},
 ])('mismatched/revoked/invalid stored token denied for both token formats %#',async patch=>{
  mocks.lookupToken.mockResolvedValue({data:record(patch),error:null});
  expect((await get(jwt())).status).toBe(401);expect((await get(legacy())).status).toBe(401);expect(mocks.lookupProfile).not.toHaveBeenCalled();
 });
 test('known revoked legacy write token is denied before profile or mutation',async()=>{
  mocks.lookupToken.mockResolvedValue({data:record({revoked:true,scope:'write'}),error:null});
  expect((await post(legacy('write'),{status:'blocked fixture'})).status).toBe(401);
  expect(mocks.lookupProfile).not.toHaveBeenCalled();
 });
 test('legacy matched active record reads; modern missing row denies; DB read error denies both',async()=>{
  expect((await get(jwt())).status).toBe(401);expect(mocks.lookupProfile).not.toHaveBeenCalled();
  mocks.lookupToken.mockResolvedValue({data:record(),error:null});expect((await get(legacy())).status).toBe(200);
  mocks.lookupToken.mockResolvedValue({data:null,error:{message:'fixture outage'}});
  expect((await get(legacy())).status).toBe(401);expect((await get(jwt())).status).toBe(401);
 });
 test('modern claims validation rejects wrong issuer, header, missing/expired/future/nonfinite timestamps, prefixed or tampered signature',async()=>{
  const now=Math.floor(Date.now()/1000);
  for(const token of [
   jwt({iss:'https://other.invalid'}),jwt({}, {alg:'none'}),jwt({}, {typ:'other'}),jwt({sub:''}),jwt({client_id:''}),
   jwt({exp:undefined}),jwt({exp:'9999999999'}),jwt({exp:now}),jwt({iat:now+5}),jwt({iat:undefined}),jwt({iat:now,exp:now-1}),
   'ef_token_'+jwt(),jwt()+'x',
   legacy('read',{userId:3}),legacy('read',{expiresAt:Date.now()}),legacy('read',{createdAt:Date.now()+99999}),
  ])expect((await get(token)).status).toBe(401);
  expect(mocks.from).not.toHaveBeenCalled();
 });
 test('inactive profile denied on both formats, null legacy status preserved',async()=>{
  mocks.lookupToken.mockResolvedValue({data:record(),error:null});
  mocks.lookupProfile.mockResolvedValue({data:{id:user,account_status:'suspended'},error:null});
  expect((await get(jwt())).status).toBe(401);expect((await get(legacy())).status).toBe(401);
  mocks.lookupProfile.mockResolvedValue({data:{id:user,username:'fixture',account_status:null},error:null});
  expect((await get(legacy())).status).toBe(200);
 });
});
