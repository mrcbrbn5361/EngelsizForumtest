import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {canonicalUrl,CRAWLER_PRIVATE_PATHS,PUBLIC_STATIC_PATHS,SITE_ORIGIN,routeMeta} from '../../lib/site-seo';

const {createClient,from}=vi.hoisted(()=>({createClient:vi.fn(),from:vi.fn()}));
vi.mock('@supabase/supabase-js',()=>({createClient}));
import sitemap from '../sitemap';
import robots from '../robots';

beforeEach(()=>{
 vi.resetAllMocks();
 vi.stubEnv('VERCEL_ENV','production');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://synthetic.supabase.invalid');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','fixture-anonymous-not-a-real-key');
});
afterEach(()=>vi.unstubAllEnvs());

function list(value:string|string[]|undefined){return value===undefined?[]:Array.isArray(value)?value:[value];}
function rulesAllow(path:string,allow:string[],disallow:string[]){
 // For these literal path prefixes, this mirrors Google's most-specific matching.
 const matches=[...allow.map(rule=>({rule,allowed:true})),...disallow.map(rule=>({rule,allowed:false}))]
  .filter(({rule})=>path.startsWith(rule)).sort((a,b)=>b.rule.length-a.rule.length||Number(b.allowed)-Number(a.allowed));
 return matches[0]?.allowed??true;
}
describe('crawler and public sitemap boundaries',()=>{
 it('never calls the DB on preview; all paths are disallowed and sitemap is empty',async()=>{
  vi.stubEnv('VERCEL_ENV','preview');
  expect(await sitemap()).toEqual([]);
  expect(createClient).not.toHaveBeenCalled();
  expect(robots()).toEqual({rules:{userAgent:'*',disallow:'/'}});
 });
 it('static-only fallback covers every real public route, not private paths or legacy aliases',async()=>{
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','');
  const urls=(await sitemap()).map(entry=>entry.url);
  expect(createClient).not.toHaveBeenCalled();
  expect(urls).toEqual(PUBLIC_STATIC_PATHS.map(canonicalUrl));
  expect(new Set(urls).size).toBe(PUBLIC_STATIC_PATHS.length);
  expect(urls).toContain('https://engelsizforum.com/');
  for(const url of urls){
   expect(new URL(url).origin).toBe(SITE_ORIGIN);
   expect(CRAWLER_PRIVATE_PATHS.some(prefix=>new URL(url).pathname.startsWith(prefix))).toBe(false);
  }
  for(const alias of ['/hakkimizda','/yardim','/developer','/forum','/hesaplama/balthazard-hesaplama'])expect(urls).not.toContain(canonicalUrl(alias));
 });
 it('actual sitemap generator uses anonymous client, never includes synthetic private/unknown records, and deduplicates public rows',async()=>{
  const tables:Record<string,unknown[]> = {
   categories:[{id:'public-cat',slug:'public-category',is_private:false,parent_id:null},{id:'private-cat',slug:'private-category',is_private:true,parent_id:null},{id:'unknown-cat',slug:'unknown-category',parent_id:null}],
   communities:[{id:'public-community',slug:'community',is_private:false},{id:'private-community',slug:'private-community',is_private:true},{id:'unknown-community',slug:'unknown-community'}],
   topics:[
    {id:'public-topic',category_id:'public-cat',created_at:'2026-01-02T00:00:00Z',community_id:null,category:{id:'public-cat',is_private:false}},
    {id:'public-topic',category_id:'public-cat',community_id:null,category:{id:'public-cat',is_private:false}},
    {id:'private-topic',category_id:'private-cat',community_id:null,category:{id:'private-cat',is_private:true}},
    {id:'unknown-topic',category_id:'unknown-cat',community_id:null,category:{id:'unknown-cat'}},
    {id:'missing-topic',category_id:'missing-cat',community_id:null,category:{id:'missing-cat'}},
    {id:'public-group-topic',category_id:'public-cat',community_id:'public-community',category:{id:'public-cat',is_private:false}},
    {id:'private-group-topic',category_id:'public-cat',community_id:'private-community',category:{id:'public-cat',is_private:false}},
    {id:'unknown-group-topic',category_id:'public-cat',community_id:'unknown-community',category:{id:'public-cat',is_private:false}},
    {id:'missing-group-topic',category_id:'public-cat',community_id:'missing-community',category:{id:'public-cat',is_private:false}},
   ],
  };
  const query=(rows:unknown[])=>{
   const q={select:vi.fn(),or:vi.fn(),order:vi.fn(),limit:vi.fn(),then:(resolve:(v:unknown)=>void)=>Promise.resolve({data:rows,error:null}).then(resolve)};
   for(const key of ['select','or','order','limit'] as const)q[key].mockReturnValue(q);
   return q;
  };
  const builders=Object.fromEntries(Object.entries(tables).map(([name,rows])=>[name,query(rows)]));
  from.mockImplementation((table:string)=>builders[table]);createClient.mockReturnValue({from});
  const entries=await sitemap(),urls=entries.map(row=>row.url);
  expect(createClient).toHaveBeenCalledWith('https://synthetic.supabase.invalid','fixture-anonymous-not-a-real-key',{auth:{persistSession:false,autoRefreshToken:false}});
  expect(from.mock.calls.map(([table])=>table)).toEqual(['categories','communities','topics']);
  expect(builders.categories.or).toHaveBeenCalledWith('is_private.eq.false,is_private.is.null');
  expect(builders.communities.or).toHaveBeenCalledWith('is_private.eq.false,is_private.is.null');
  expect(builders.topics.or).toHaveBeenCalledWith('is_private.eq.false,is_private.is.null',{referencedTable:'category'});
  expect(builders.topics.limit).toHaveBeenCalledWith(1000);
  expect(urls).toEqual([...PUBLIC_STATIC_PATHS.map(canonicalUrl),...['/category/public-category','/communities/community','/discussions/public-topic','/discussions/public-group-topic'].map(canonicalUrl)]);
  expect(entries.find(row=>row.url===canonicalUrl('/discussions/public-topic'))?.lastModified).toEqual(new Date('2026-01-02T00:00:00Z'));
 });
 it('production rules allow only public framework render assets, maintain all other crawl exclusions',()=>{
  const result=robots(),rules=Array.isArray(result.rules)?result.rules[0]:result.rules;
  expect(result.sitemap).toBe('https://engelsizforum.com/sitemap.xml');
  const allowed=list(rules.allow),blocked=list(rules.disallow);
  expect(allowed).toEqual(['/','/_next/static/','/_next/image']);
  expect(blocked).toEqual([...CRAWLER_PRIVATE_PATHS]);
  for(const url of ['/_next/static/chunks/home.js','/_next/static/css/main.css','/_next/static/media/font.woff2','/_next/image?url=%2Ffavicon.png&w=128&q=75','/hesaplama/balthazard'])expect(rulesAllow(url,allowed,blocked)).toBe(true);
  for(const url of ['/_next/data/build/private.json','/admin/users','/api/oauth/token','/auth/callback','/messages','/profile/fixture','/oauth/authorize','/discussions/new','/tercihler','/search','/accessibility-settings'])expect(rulesAllow(url,allowed,blocked)).toBe(false);
 });
 it('account and other non-indexable routes retain noindex in both supported languages',()=>{
  for(const locale of ['tr','en'])for(const path of ['/admin','/admin/users','/admin/content','/admin/categories','/messages','/profile','/login','/register','/auth','/auth/callback','/auth/forgot-password','/auth/reset-password','/oauth/authorize','/discussions/new','/search','/tercihler','/accessibility-settings']){
   const metadata=routeMeta(path,locale,{indexable:false,preview:false});
   expect(metadata.robots).toEqual({index:false,follow:false});
   expect(metadata.alternates).toEqual({canonical:canonicalUrl(path)});
  }
 });
});
