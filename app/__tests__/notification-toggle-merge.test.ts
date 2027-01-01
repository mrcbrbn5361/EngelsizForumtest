import {beforeEach,afterEach,describe,expect,test,vi} from 'vitest';
import {createNotificationFixture,ACTOR,OTHER} from '@/scripts/fixtures/notification-toggle-db';
import {PostgrestClient} from '@supabase/postgrest-js';
import {samePreferenceJson} from '@/lib/notification-toggle';
const f=vi.hoisted(()=>({db:null as any}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>f.db}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{throw Error('Unexpected privileged client')}}));
import * as actions from '@/app/actions';
let fx:ReturnType<typeof createNotificationFixture>;
const req=()=>({type:'comment',observed:true,value:false});
// Before repair, exercise exact existing UI whole-object save to reproduce stale overwrite.
const toggle=async(input:any=req(),actor=ACTOR)=>{
 const action=(actions as any).updateNotificationPreferenceAction;
 if(typeof action==='function')return action(input,actor);
 return actions.updatePreferencesAction({notifications:{types:{comment:true,like:true,follow:true,message:true,[input.type]:input.value}}},actor);
};
beforeEach(()=>{vi.resetAllMocks();fx=createNotificationFixture();f.db=fx.db;vi.stubEnv('VERCEL_ENV','production');});
afterEach(()=>vi.unstubAllEnvs());
describe('notification toggle current JSONB merge',()=>{
 test('remote disabled sibling preserved and canonical settings returned',async()=>{
  fx.state.row.notification_prefs.types.message=false;const r=await toggle();expect(r).toMatchObject({success:true,notifications:{types:{comment:false,like:true,follow:true,message:false}}});
  expect(fx.state.row.notification_prefs.types.message).toBe(false);expect(fx.state.writes).toHaveLength(1);
  expect(JSON.parse(fx.state.attempts[0].filters.notification_prefs).types.message).toBe(false);expect(fx.state.row.privacy_prefs).toEqual({profileVisibility:'members'});
 });
 test('all unknown top-level and nested keys survive existing object',async()=>{
  const raw={ui:{note:'Synthetic, (legacy) "value" \\ café'},types:{comment:true,message:false,custom:false},other:[1,{keep:true}]};fx.state.row.notification_prefs=raw;
  expect((await toggle()).success).toBe(true);expect(fx.state.row.notification_prefs).toEqual({...raw,types:{...raw.types,comment:false}});expect(JSON.parse(fx.state.attempts[0].filters.notification_prefs)).toEqual(raw);
 });
 test('raw SQL null and missing types do not fabricate sibling flags',async()=>{
  fx.state.row.notification_prefs=null;expect((await toggle()).success).toBe(true);expect(fx.state.attempts[0].nullFilter).toEqual(['notification_prefs']);expect(fx.state.row.notification_prefs).toEqual({types:{comment:false}});
  fx.reset();fx.state.row.notification_prefs={unknown:'Synthetic'};expect((await toggle()).success).toBe(true);expect(fx.state.row.notification_prefs).toEqual({unknown:'Synthetic',types:{comment:false}});
 });
 test('current desired value already set remotely returns canonical no-change, no writes',async()=>{
  fx.state.row.notification_prefs.types.comment=false;fx.state.row.notification_prefs.types.message=false;
  expect(await toggle()).toMatchObject({success:true,notifications:{types:{comment:false,message:false}}});expect(fx.state.attempts).toEqual([]);
 });
 test('concurrent sibling update between read and conditional mutation preserves sibling and yields conflict',async()=>{
  fx.state.mode='race';expect(await toggle()).toEqual({success:false,error:'PREFERENCES_CHANGED'});expect(fx.state.row.notification_prefs.types).toMatchObject({comment:true,follow:false});expect(fx.state.writes).toEqual([]);
 });
 test.each(['read-error','wrong-owner'])('unknown lookup %s no mutation',async mode=>{fx.state.mode=mode;expect((await toggle()).success).toBe(false);expect(fx.state.attempts).toEqual([]);});
 test.each([["bad"],"bad", {types:["bad"]},{types:"bad"}])('malformed legacy shape %j is not overwritten',async raw=>{fx.state.row.notification_prefs=raw;expect((await toggle()).success).toBe(false);expect(fx.state.attempts).toEqual([]);});
 test('raw receipt losing unknown key fails even if known toggle matches',async()=>{fx.state.row.notification_prefs={types:{comment:true,message:false},legacy:{keep:true}};fx.state.mode='missing-unknown-receipt';expect((await toggle()).success).toBe(false);expect(fx.state.row.notification_prefs.legacy).toEqual({keep:true});});
 test('JSONB semantic object order equality retains array order and unknown values',()=>{expect(samePreferenceJson({b:[1,2],a:{x:true,y:null}},{a:{y:null,x:true},b:[1,2]})).toBe(true);expect(samePreferenceJson({b:[1,2]},{b:[2,1]})).toBe(false);expect(samePreferenceJson({a:null},{})).toBe(false);});
 test('wrong returned raw receipt failure',async()=>{fx.state.mode='wrong-receipt';expect((await toggle()).success).toBe(false);});
 test('malformed input and stale account, Preview no mutation',async()=>{
  for(const bad of [{type:'unknown',observed:true,value:false},{type:'comment',observed:'yes',value:false},{type:'comment',observed:true,value:true},{...req(),extra:true}])expect((await toggle(bad)).success).toBe(false);
  expect((await toggle(req(),OTHER)).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await toggle()).success).toBe(false);expect(fx.state.attempts).toEqual([]);
 });
 test('installed PostgREST client encodes entire JSON object as one equality operand (synthetic Fetch only)',async()=>{
  const raw={types:{comment:true,message:false},unknown:'Synthetic, ("quotes") \\ café'};const fakeFetch=vi.fn(async(url:URL|RequestInfo)=>{const u=new URL(String(url));expect(u.origin).toBe('https://synthetic.invalid');expect(u.searchParams.get('id')).toBe('eq.'+ACTOR);expect(u.searchParams.get('notification_prefs')).toBe('eq.'+JSON.stringify(raw));return new Response('[]',{status:200,headers:{'content-type':'application/json'}});});
  const client=new PostgrestClient('https://synthetic.invalid',{fetch:fakeFetch as typeof fetch});await client.from('profiles').update({notification_prefs:{...raw,types:{...raw.types,comment:false}}}).eq('id',ACTOR).eq('notification_prefs',JSON.stringify(raw)).select('id');expect(fakeFetch).toHaveBeenCalledOnce();
 });
});
