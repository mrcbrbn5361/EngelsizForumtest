import {beforeEach,afterEach,describe,expect,test,vi} from 'vitest';
import {createTopicFixture,ACTOR,OTHER,CATEGORY,REQUEST} from '@/scripts/fixtures/topic-publication-db';
const f=vi.hoisted(()=>({db:null as any}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>f.db}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],get:()=>undefined,set:()=>{}})}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{},getSupabaseServer:()=>{throw Error('Unexpected privileged client')}}));
import {createTopicAction} from '@/app/actions';
let fx:ReturnType<typeof createTopicFixture>;
const request=()=>({expectedUserId:ACTOR,categoryId:CATEGORY,title:'Synthetic topic retry',content:'Synthetic discussion text',requestId:REQUEST});
const publish=createTopicAction as unknown as (input:Record<string,unknown>)=>Promise<{success:boolean;topicId?:string;slug?:string}>;
beforeEach(()=>{vi.resetAllMocks();fx=createTopicFixture();f.db=fx.db;vi.stubEnv('VERCEL_ENV','production');});
afterEach(()=>vi.unstubAllEnvs());
describe('topic publication exact idempotent draft intent',()=>{
 test('lost response, unavailable recovery, explicit same draft retry uses exact existing row',async()=>{fx.reset('lost');expect((await publish(request())).success).toBe(false);expect(fx.state.topics).toHaveLength(1);fx.state.mode='normal';const result=await publish(request());expect(result).toMatchObject({success:true,topicId:REQUEST});expect(fx.state.topics).toHaveLength(1);expect(fx.state.attempts).toHaveLength(1);});
 test('normal retry canonical same ID, no mutation duplicate',async()=>{const first=await publish(request());expect(first).toMatchObject({success:true,topicId:REQUEST});expect(await publish(request())).toEqual(first);expect(fx.state.topics).toHaveLength(1);expect(fx.state.attempts).toHaveLength(1);});
 test('known stored row after ambiguous insert may recover exact receipt',async()=>{fx.reset('recoverable-lost');expect((await publish(request())).success).toBe(true);expect(fx.state.topics).toHaveLength(1);});
 test('known slug collision retry preserves exact requested ID',async()=>{fx.reset('slug-collision');expect(await publish(request())).toMatchObject({success:true,topicId:REQUEST});expect(fx.state.attempts).toHaveLength(2);expect(fx.state.attempts.every(r=>r.id===REQUEST)).toBe(true);expect(fx.state.attempts[0].slug).not.toBe(fx.state.attempts[1].slug);expect(fx.state.topics).toHaveLength(1);});
 test.each(['read-error','wrong-read','zero','wrong-echo'])('unknown %s never claims success',async mode=>{fx.reset(mode);const r=await publish(request());expect(r.success).toBe(false);expect(r).not.toHaveProperty('topicId');if(['read-error','wrong-read'].includes(mode))expect(fx.state.attempts).toHaveLength(0);});
 test('same ID different content cannot overwrite, republish or disclose canonical topic',async()=>{expect((await publish(request())).success).toBe(true);expect((await publish({...request(),content:'Different synthetic discussion'})).success).toBe(false);expect(fx.state.topics).toHaveLength(1);expect(fx.state.attempts).toHaveLength(1);});
 test.each([{category_id:OTHER},{community_id:OTHER},{is_pinned:true},{is_locked:true},{is_solved:true},{slug:'invalid/slug'}])('stored same ID changed canonical intent %j is not reused or overwritten',async patch=>{
  expect((await publish(request())).success).toBe(true);Object.assign(fx.state.topics[0],patch);
  const result=await publish(request());expect(result.success).toBe(false);expect(result).not.toHaveProperty('topicId');expect(fx.state.attempts).toHaveLength(1);
 });
 test('foreign actor row not returned or overwritten on ID collision',async()=>{fx.reset('private-foreign');fx.state.topics.push({id:REQUEST,author_id:OTHER,title:'Synthetic unrelated topic',content:'Not this draft'});const r=await publish(request());expect(r.success).toBe(false);expect(r).not.toHaveProperty('topicId');expect(fx.state.topics).toHaveLength(1);expect(JSON.stringify(r)).not.toContain('unrelated');});
 test('bad client ID and stale actor rejected before mutation, Preview unchanged',async()=>{expect((await publish({...request(),requestId:'bad'})).success).toBe(false);expect((await publish({...request(),expectedUserId:OTHER})).success).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await publish(request())).success).toBe(false);expect(fx.state.attempts).toHaveLength(0);});
 test('legacy caller retains normal publication',async()=>{const r=await publish({...request(),requestId:undefined});expect(r.success).toBe(true);expect(fx.state.topics).toHaveLength(1);});
});
