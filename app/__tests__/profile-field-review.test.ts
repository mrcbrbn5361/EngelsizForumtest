import {beforeEach,afterEach,describe,expect,test,vi} from 'vitest';
import {createProfileFieldFixture,ACTOR,OTHER} from '@/scripts/fixtures/profile-field-db';
const f=vi.hoisted(()=>({db:null as any}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>f.db}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{throw Error('Unexpected privileged client')}}));
import {updateProfileServerAction} from '@/app/actions';
import {mergeProfileReview,readProfileReview} from '@/lib/profile-draft';
let fx:ReturnType<typeof createProfileFieldFixture>;
const save=updateProfileServerAction as unknown as (patch:unknown,actor:string,review?:unknown)=>Promise<{success:boolean;error?:string}>;
beforeEach(()=>{vi.resetAllMocks();fx=createProfileFieldFixture();f.db=fx.db;vi.stubEnv('VERCEL_ENV','production');});
afterEach(()=>vi.unstubAllEnvs());
describe('profile changed-field conditional save',()=>{
 test('unrelated newer field preserved, exact reviewed dirty-field predicate',async()=>{fx.state.rows[0].full_name='Remote name';expect((await save({bio:'New bio'},ACTOR,{bio:'Original synthetic bio'})).success).toBe(true);expect(fx.state.rows[0].full_name).toBe('Remote name');expect(fx.state.attempts[0].filters).toEqual({id:ACTOR,bio:'Original synthetic bio'});expect(fx.state.writes[0].patch).not.toHaveProperty('full_name');});
 test('same-field stale review rejects without overwriting latest value',async()=>{fx.state.rows[0].bio='Newer remote bio';expect(await save({bio:'New bio'},ACTOR,{bio:'Original synthetic bio'})).toEqual({success:false,error:'PROFILE_STATE_CHANGED'});expect(fx.state.rows[0].bio).toBe('Newer remote bio');expect(fx.state.writes).toEqual([]);});
 test('concurrent same-field change between query and update fails conditional save',async()=>{fx.state.mode='race';expect(await save({bio:'New bio'},ACTOR,{bio:'Original synthetic bio'})).toEqual({success:false,error:'PROFILE_STATE_CHANGED'});expect(fx.state.rows[0].bio).toBe('Newer between query and update');expect(fx.state.writes).toEqual([]);});
 test('multiple changed fields all match or none update',async()=>{fx.state.rows[0].full_name='Remote name';expect((await save({bio:'New bio',fullName:'My name'},ACTOR,{bio:'Original synthetic bio',fullName:'Synthetic member'})).success).toBe(false);expect(fx.state.rows[0].bio).toBe('Original synthetic bio');expect(fx.state.writes).toEqual([]);});
 test.each([null,''])('raw optional legacy value %j is exact',async previous=>{fx.state.rows[0].bio=previous;expect((await save({bio:'New bio'},ACTOR,{bio:previous})).success).toBe(true);expect(fx.state.attempts[0].filters.bio).toBe(previous);});
 test('legacy null username valid observed value for explicit valid new username',async()=>{fx.state.rows[0].username=null;expect((await save({username:'new_name'},ACTOR,{username:null})).success).toBe(true);expect(fx.state.attempts[0].filters.username).toBeNull();});
 test.each([null,{}, {bio:5},{bio:'Original synthetic bio',fullName:'Synthetic member'},{fullName:'Synthetic member'}])('invalid review %j rejects before update',async observed=>{expect((await save({bio:'New bio'},ACTOR,observed)).success).toBe(false);expect(fx.state.attempts).toEqual([]);});
 test('wrong receipt remains failure',async()=>{fx.state.mode='wrong-receipt';expect((await save({bio:'New bio'},ACTOR,{bio:'Original synthetic bio'})).success).toBe(false);});
 test('stale account, invalid patch, Preview fail before write; legacy caller works',async()=>{expect((await save({bio:'New bio'},OTHER,{bio:'Original synthetic bio'})).success).toBe(false);expect((await save({role:'admin'},ACTOR,{role:'user'})).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await save({bio:'New bio'},ACTOR,{bio:'Original synthetic bio'})).success).toBe(false);expect(fx.state.attempts).toEqual([]);vi.stubEnv('VERCEL_ENV','production');expect((await save({bio:'New bio'},ACTOR)).success).toBe(true);});
});

describe('field-wise draft merge',()=>{
 const prior={username:'synthetic_user',fullName:'Original name',bio:'Original bio'};
 test('dirty bio never turns an unrelated remote name update into an edit',()=>{const incoming={...prior,fullName:'Remote name'};expect(mergeProfileReview({...prior,bio:'My draft'},prior,incoming,[])).toEqual({draft:{...incoming,bio:'My draft'},baseline:incoming,conflicts:[]});});
 test('dirty field conflict survives identical refresh until acknowledged, clears if draft equals latest',()=>{const incoming={...prior,bio:'Remote bio'};const draft={...prior,bio:'My draft'};expect(mergeProfileReview(draft,prior,incoming,[]).conflicts).toEqual(['bio']);expect(mergeProfileReview(draft,incoming,incoming,['bio']).conflicts).toEqual(['bio']);expect(mergeProfileReview(incoming,incoming,incoming,['bio']).conflicts).toEqual([]);});
 test('null and empty are distinct observed values, unknown fields fail closed',()=>{expect(readProfileReview({username:null,full_name:'',bio:null})).toEqual({username:null,fullName:'',bio:null});expect(readProfileReview({username:'synthetic_user',full_name:null})).toBeNull();});
});
