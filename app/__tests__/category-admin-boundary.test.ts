import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const admin='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',category='00000000-0000-4000-8000-000000000003',parent='00000000-0000-4000-8000-000000000004';
const input={id:category,name:'Synthetic category',slug:'synthetic-category',description:'Fixture',icon:'FolderTree',sort_order:1,parent_id:null as string|null};
const f=vi.hoisted(()=>({staff:null as {id:string;role:string}|null,service:0,result:null as Record<string,unknown>|null,parents:[] as Record<string,unknown>[],rows:[] as Record<string,unknown>[],mutations:[] as {op:string;patch:Record<string,unknown>;filters:Record<string,unknown>}[],error:false}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:async()=>f.staff}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:()=>{f.service++;return {from:()=>{
 let op='read',fields='',filters:Record<string,unknown>={},patch:Record<string,unknown>={};
 const execute=()=>{
  const ok=(data:unknown)=>({data,error:f.error?{code:'XX000'}:null});
  if(op!=='read'){f.mutations.push({op,patch,filters});return ok(f.result);}
  return ok(fields==='id,parent_id,is_private'?(filters.id===category?{id:category,parent_id:null,is_private:false}:f.parents.find(row=>row.lookup===filters.id)||null):f.rows);
 };
 const q:any={select:(value:string)=>{fields=value;return q},order:()=>q,eq:(key:string,value:unknown)=>{filters[key]=value;return q;},is:(key:string,value:unknown)=>{filters[key]=value;return q;},insert:(value:Record<string,unknown>)=>{op='insert';patch=value;return q;},update:(value:Record<string,unknown>)=>{op='update';patch=value;return q;},maybeSingle:async()=>execute(),then:(ok:any,bad:any)=>Promise.resolve().then(execute).then(ok,bad)};
 return q;
}}}}));
const actions=await import('@/app/admin/actions');
const list=actions.listCategoriesAdminAction as unknown as (expected:string)=>Promise<{ok:boolean;categories:unknown[]}>;
const save=(input:any,expected:string)=>actions.saveCategoryAction(input,expected,input?.id===category?{parent_id:null,is_private:false}:undefined);
describe('category admin account, hierarchy and persisted outcome',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-only');f.staff={id:admin,role:'admin'};f.service=0;f.result={...input,is_private:false};f.parents=[];f.rows=[{...input}];f.mutations=[];f.error=false;});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects stale admin account before category list',async()=>{expect((await list(other)).ok).toBe(false);expect(f.service).toBe(0);});
 it('rejects stale admin account before category save',async()=>{expect((await save(input,other)).ok).toBe(false);expect(f.service).toBe(0);});
 it('rejects wrong returned parent identity rather than trusting a truthy row',async()=>{f.parents=[{lookup:parent,id:other,parent_id:null,is_private:false}];expect((await save({...input,parent_id:parent},admin)).ok).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects unknown parent privacy rather than treating undefined as public',async()=>{f.parents=[{lookup:parent,id:parent,parent_id:null}];expect((await save({...input,parent_id:parent},admin)).ok).toBe(false);expect(f.mutations).toHaveLength(0);});
 it('rejects mismatching persisted category id/fields',async()=>{f.result={...input,id:other};expect((await save(input,admin)).ok).toBe(false);f.result={...input,name:'Wrong name'};expect((await save(input,admin)).ok).toBe(false);});
 it('preserves authorized category lists including read-only preview',async()=>{expect(await list(admin)).toEqual({ok:true,categories:f.rows});vi.stubEnv('VERCEL_ENV','preview');expect((await list(admin)).ok).toBe(true);});
 it('preserves normalized create/edit behavior and verifies public new category',async()=>{expect(await save({...input,name:' Synthetic category ',slug:' SYNTHETIC-CATEGORY '},admin)).toEqual({ok:true});expect(f.mutations[0].filters).toEqual({id:category,parent_id:null,is_private:false});const {id,...create}=input;expect(await save(create,admin)).toEqual({ok:true});expect(f.mutations[1].patch.is_private).toBe(false);f.result!.is_private=true;expect((await save(create,admin)).ok).toBe(false);});
 it('accepts valid public ancestry and explicit legacy NULL privacy',async()=>{f.parents=[{lookup:parent,id:parent,parent_id:other,is_private:false},{lookup:other,id:other,parent_id:null,is_private:null}];f.result={...input,parent_id:parent,is_private:false};expect(await save({...input,parent_id:parent},admin)).toEqual({ok:true});});
 it('rejects private or missing ancestor and cycles before mutation',async()=>{f.parents=[{lookup:parent,id:parent,parent_id:other,is_private:false}];expect((await save({...input,parent_id:parent},admin)).error).toBe('INVALID_PARENT');f.parents.push({lookup:other,id:other,parent_id:null,is_private:true});expect((await save({...input,parent_id:parent},admin)).error).toBe('INVALID_PARENT');f.parents[1].is_private=false;f.parents[1].parent_id=parent;expect((await save({...input,parent_id:parent},admin)).error).toBe('INVALID_PARENT');f.parents[1].parent_id=category;expect((await save({...input,parent_id:parent},admin)).error).toBe('INVALID_PARENT');expect(f.mutations).toHaveLength(0);});
 it('rejects malformed parent id and malformed edit id before service access',async()=>{for(const patch of [{...input,parent_id:undefined},{...input,parent_id:''},{...input,id:null},{...input,id:[]},null])expect((await save(patch,admin)).ok).toBe(false);expect(f.service).toBe(0);});
 it('rejects missing ancestor parent field instead of ending ancestry early',async()=>{f.parents=[{lookup:parent,id:parent,is_private:false}];expect((await save({...input,parent_id:parent},admin)).error).toBe('INVALID_PARENT');expect(f.mutations).toHaveLength(0);});
 it('rejects zero returned rows or returned errors',async()=>{f.result=null;expect((await save(input,admin)).ok).toBe(false);f.result={...input};f.error=true;expect((await save(input,admin)).ok).toBe(false);});
 it('blocks anonymous/moderator/preview writes and old missing actor contract',async()=>{f.staff=null;expect((await list(admin)).ok).toBe(false);expect((await save(input,admin)).ok).toBe(false);f.staff={id:admin,role:'moderator'};expect((await list(admin)).ok).toBe(false);expect((await save(input,admin)).ok).toBe(false);f.staff.role='admin';expect((await save(input,undefined as any)).ok).toBe(false);vi.stubEnv('VERCEL_ENV','preview');expect((await save(input,admin)).error).toBe('PREVIEW_READ_ONLY');expect(f.service).toBe(0);});
});
