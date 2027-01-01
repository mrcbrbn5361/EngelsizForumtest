import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const fake=vi.hoisted(()=>({user:{id:'fixture-user'} as {id:string}|null,result:{data:{id:'fixture-user',bio:'Edited'} as {id:string;bio:string}|null,error:null as {message:string}|null},updates:[] as Record<string,unknown>[],ids:[] as string[]}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>({})}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getUser:async()=>({data:{user:fake.user},error:fake.user?null:{message:'no user'}})},from:()=>({update:(patch:Record<string,unknown>)=>{fake.updates.push(patch);return {eq:(_col:string,id:string)=>{fake.ids.push(id);return {select:()=>({maybeSingle:async()=>fake.result})};}};}})})}));
const {updateProfileServerAction}=await import('@/app/actions');
describe('profile updates are bounded and verified',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');fake.user={id:'fixture-user'};fake.result={data:{id:'fixture-user',bio:'Edited'},error:null};fake.updates=[];fake.ids=[];});
 afterEach(()=>vi.unstubAllEnvs());
 it('uses only submitted fields and checks the authenticated row',async()=>{expect((await updateProfileServerAction({bio:' Edited '},'fixture-user')).success).toBe(true);expect(fake.ids).toEqual(['fixture-user']);expect(fake.updates[0].bio).toBe('Edited');expect(fake.updates[0]).not.toHaveProperty('accessibility_prefs');expect(fake.updates[0]).not.toHaveProperty('username');});
 it('does not report success for a silently filtered zero-row update',async()=>{fake.result={data:null,error:null};expect((await updateProfileServerAction({bio:'Edited'},'fixture-user')).success).toBe(false);});
 it('rejects invalid new names and excessive profile fields before update',async()=>{expect((await updateProfileServerAction({username:'bad.name'},'fixture-user')).success).toBe(false);expect((await updateProfileServerAction({fullName:'x'.repeat(71)},'fixture-user')).success).toBe(false);expect((await updateProfileServerAction({bio:'x'.repeat(301)},'fixture-user')).success).toBe(false);expect(fake.updates).toHaveLength(0);});
 it('requires an authenticated account',async()=>{fake.user=null;expect((await updateProfileServerAction({bio:'Edited'},'fixture-user')).success).toBe(false);expect(fake.updates).toHaveLength(0);});
 it('prevents writes in preview before database access',async()=>{vi.stubEnv('VERCEL_ENV','preview');expect((await updateProfileServerAction({bio:'Edited'},'fixture-user')).success).toBe(false);expect(fake.updates).toHaveLength(0);});
});
