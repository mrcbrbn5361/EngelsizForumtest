import {beforeEach,afterEach,describe,expect,test,vi} from 'vitest';
import {createPrivacyFixture,ACTOR,OTHER} from '@/scripts/fixtures/privacy-visibility-db';
const f=vi.hoisted(()=>({db:null as any}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>f.db}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{throw Error('Unexpected privileged client')}}));
import * as actions from '@/app/actions';
let fx:ReturnType<typeof createPrivacyFixture>;
const req=()=>({observed:'members',value:'everyone'});
const change=async(input:any=req(),actor=ACTOR)=>{
 const action=(actions as any).updateProfileVisibilityAction;
 if(typeof action==='function')return action(input,actor);
 return actions.updatePreferencesAction({privacy:{profileVisibility:input.value}},actor);
};
beforeEach(()=>{vi.resetAllMocks();fx=createPrivacyFixture();f.db=fx.db;vi.stubEnv('VERCEL_ENV','production');});
afterEach(()=>vi.unstubAllEnvs());
describe('truthful owner visibility and exact privacy merge',()=>{
 test.each(['unknown',null,12,{}])('explicit invalid visibility %j never displayed as public',async value=>{
  fx.state.row.privacy_prefs={profileVisibility:value,legacy:{keep:true}};expect(await actions.getPreferencesAction(ACTOR)).toMatchObject({success:true,privacy:null,privacyEditable:true});
 });
 test.each(['everyone',[],42])('malformed raw root %j not displayed or overwritten',async raw=>{
  fx.state.row.privacy_prefs=raw;expect(await actions.getPreferencesAction(ACTOR)).toMatchObject({success:true,privacy:null,privacyEditable:false});
  expect((await change({observed:'unknown',value:'everyone'})).success).toBe(false);expect(fx.state.attempts).toEqual([]);expect(fx.state.row.privacy_prefs).toEqual(raw);
 });
 test.each([null,{}])('legacy null/missing setting %j retains documented Everyone',async raw=>{
  fx.state.row.privacy_prefs=raw;expect(await actions.getPreferencesAction(ACTOR)).toMatchObject({success:true,privacy:{profileVisibility:'everyone'}});
  expect(await change({observed:'everyone',value:'members'})).toMatchObject({success:true,privacy:{profileVisibility:'members'}});
  expect(fx.state.row.privacy_prefs).toEqual({profileVisibility:'members'});
  if(raw===null)expect(fx.state.attempts[0].nullFilter).toEqual(['privacy_prefs']);
  else expect(JSON.parse(fx.state.attempts[0].filters.privacy_prefs)).toEqual({});
 });
 test('explicit unknown object recovery preserves siblings and only selected visibility',async()=>{
  const raw={profileVisibility:'unknown',legacy:{note:'Synthetic unknown, \"quoted\"',keep:true}};fx.state.row.privacy_prefs=raw;
  expect(await change({observed:'unknown',value:'everyone'})).toMatchObject({success:true,privacy:{profileVisibility:'everyone'}});
  expect(fx.state.row.privacy_prefs).toEqual({...raw,profileVisibility:'everyone'});expect(JSON.parse(fx.state.attempts[0].filters.privacy_prefs)).toEqual(raw);expect(fx.state.row.notification_prefs.types.message).toBe(false);
 });
 test('unknown observed now members cannot silently widen to everyone, explicit reload needed',async()=>{
  fx.state.row.privacy_prefs={profileVisibility:'members',legacy:true};expect(await change({observed:'unknown',value:'everyone'})).toEqual({success:false,error:'PREFERENCES_CHANGED'});expect(fx.state.writes).toEqual([]);expect(fx.state.attempts).toEqual([]);
 });
 test('concurrent raw change to unknown blocks widening and preserves remote keys',async()=>{
  fx.state.mode='race';expect(await change()).toEqual({success:false,error:'PREFERENCES_CHANGED'});expect(fx.state.row.privacy_prefs).toEqual({profileVisibility:'unknown',legacy:{keep:'Synthetic remote'}});expect(fx.state.writes).toEqual([]);
 });
 test('current desired remotely already set, return canonical no mutation',async()=>{
  fx.state.row.privacy_prefs={profileVisibility:'everyone',legacy:true};expect(await change()).toMatchObject({success:true,privacy:{profileVisibility:'everyone'}});expect(fx.state.attempts).toEqual([]);
 });
 test('wrong raw receipt missing unknown sibling not success',async()=>{fx.state.row.privacy_prefs={profileVisibility:'members',legacy:true};fx.state.mode='wrong-receipt';expect((await change()).success).toBe(false);expect(fx.state.row.privacy_prefs.legacy).toBe(true);});
 test.each(['read-error','wrong-owner'])('invalid read %s no mutation',async mode=>{fx.state.mode=mode;expect((await change()).success).toBe(false);expect(fx.state.attempts).toEqual([]);});
 test('invalid input, stale account, Preview blocked; legacy aggregate privacy still supported',async()=>{
  for(const bad of [{observed:'members',value:'members'},{observed:'invalid',value:'everyone'},{observed:'members',value:'invalid'},{...req(),extra:true}])expect((await change(bad)).success).toBe(false);
  expect((await change(req(),OTHER)).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await change()).success).toBe(false);expect(fx.state.attempts).toEqual([]);
  vi.stubEnv('VERCEL_ENV','production');expect((await actions.updatePreferencesAction({privacy:{profileVisibility:'everyone'}},ACTOR)).success).toBe(true);
 });
});
