import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const f=vi.hoisted(()=>({user:'other-account',updates:[] as Record<string,unknown>[],result:{id:'other-account',bio:'Changed'} as Record<string,unknown>|null}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>({})}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:async()=>({data:{user:{id:f.user}},error:null})},from:()=>({update:(patch:Record<string,unknown>)=>{f.updates.push(patch);return {eq:()=>({select:()=>({maybeSingle:async()=>({data:f.result,error:null})})})};}})})}));
const {updateProfileServerAction}=await import('@/app/actions');
const save=updateProfileServerAction as unknown as (patch:unknown,expected:string)=>Promise<{success:boolean}>;
describe('profile editor account/field boundary regression',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');f.user='other-account';f.updates=[];f.result={id:'other-account',bio:'Changed'};});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale UI account before any profile update',async()=>{expect((await save({bio:'Changed'},'original-account')).success).toBe(false);expect(f.updates).toHaveLength(0);});
 it('does not accept a legacy unsanitized notification preference patch',async()=>{expect((await save({notificationPrefs:{messages:true}},'other-account')).success).toBe(false);expect(f.updates).toHaveLength(0);});
 it('does not acknowledge an update returning a different row or different value',async()=>{f.result={id:'wrong-account',bio:'Changed'};expect((await save({bio:'Changed'},'other-account')).success).toBe(false);f.result={id:'other-account',bio:'Not changed'};expect((await save({bio:'Changed'},'other-account')).success).toBe(false);});
 it.each([null, [], {}, {username:null}, {bio:5}, {fullName:false}, {bio:undefined}, {avatarUrl:null}, {accessibilityPrefs:{}}, {role:'admin'}, {bio:'Changed',extra:true}])('rejects invalid or non-editor payload %j before update',async(patch)=>{expect((await save(patch,'other-account')).success).toBe(false);expect(f.updates).toHaveLength(0);});
 it('requires a nonempty expected account id',async()=>{expect((await save({bio:'Changed'},'')).success).toBe(false);expect(f.updates).toHaveLength(0);});
 it('allows explicit clearing and normalized submitted fields, without unrelated fields',async()=>{f.result={id:'other-account',username:'new_name',full_name:null,bio:'Edited'};expect((await save({username:' new_name ',fullName:' ',bio:' Edited '},'other-account')).success).toBe(true);expect(f.updates[0]).toEqual({username:'new_name',full_name:null,bio:'Edited',updated_at:expect.any(String)});});
 it('does not require or rewrite unchanged legacy username when only biography changes',async()=>{f.result={id:'other-account',username:'Legacy.Name',bio:'Changed'};expect((await save({bio:'Changed'},'other-account')).success).toBe(true);expect(f.updates[0]).not.toHaveProperty('username');});
});
