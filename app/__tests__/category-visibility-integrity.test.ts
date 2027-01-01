import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {publicCategoryIds} from '@/lib/public-category-boundary';
import {publicAdminCategoryIds} from '@/lib/admin-category-visibility';
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const admin=id(1),target=id(2),parent=id(3),child=id(4),publicRoot=id(5);
const edit={id:target,name:'Synthetic category',slug:'synthetic-category',description:'Fixture',icon:'FolderTree',sort_order:1,parent_id:null as string|null};
type Row=Record<string,unknown>;
const f=vi.hoisted(()=>({staff:null as {id:string;role:string}|null,service:0,rows:new Map<string,Row>(),writes:0,filters:[] as unknown[][],race:null as Row|null,override:null as Row|null,wrongRead:false}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:async()=>f.staff}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:()=>{f.service++;return{from:(table:string)=>{
 if(table!=='categories')throw Error('unexpected table');
 let op='read',patch:Row={},filters:Array<[string,string,unknown]>=[];
 const q:any={select:()=>q,eq:(key:string,value:unknown)=>{filters.push(['eq',key,value]);return q},is:(key:string,value:unknown)=>{filters.push(['is',key,value]);return q},insert:(value:Row)=>{op='insert';patch=value;return q},update:(value:Row)=>{op='update';patch=value;return q},maybeSingle:async()=>{
  const key=filters.find(([,k])=>k==='id')?.[2] as string;
  if(op==='read'){const row=f.rows.get(key);return {data:row?(f.wrongRead?{...row,id:'wrong'}:{...row}):null,error:null};}
  if(op==='insert'){f.writes++;const row={id:'00000000-0000-4000-8000-000000000099',...patch};f.rows.set(row.id,row);return {data:row,error:null};}
  f.filters.push(...filters);
  if(f.race&&f.rows.has(key)){f.rows.set(key,{...f.rows.get(key),...f.race});f.race=null;}
  const row=f.rows.get(key);if(!row||!filters.every(([op,k,v])=>op==='is'?row[k]===null:row[k]===v))return {data:null,error:null};
  const updated={...row,...patch};f.rows.set(key,updated);f.writes++;return {data:f.override??updated,error:null};
 }};return q;
}}}}));
const {saveCategoryAction}=await import('@/app/admin/actions');
const save=saveCategoryAction as unknown as (input:unknown,actor:string,observed?:unknown)=>Promise<any>;
const eligibility=()=>publicCategoryIds([...f.rows.values()].map(row=>({...row,is_private:row.is_private===null?false:row.is_private})));
describe('category hierarchy cannot silently promote inherited private material',()=>{
 beforeEach(()=>{vi.stubEnv('VERCEL_ENV','test');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-only');f.staff={id:admin,role:'admin'};f.service=0;f.writes=0;f.filters=[];f.race=null;f.override=null;f.wrongRead=false;
 f.rows=new Map([
  [target,{...edit,parent_id:parent,is_private:false}],
  [parent,{id:parent,parent_id:null,is_private:true}],
  [child,{id:child,parent_id:target,is_private:false}],
  [publicRoot,{id:publicRoot,parent_id:null,is_private:false}],
 ]);
 });
 afterEach(()=>vi.unstubAllEnvs());
 it.each([false,null])('blocks moving a %s flag child out of private ancestry, keeping child and descendants hidden',async flag=>{
  f.rows.get(target)!.is_private=flag;
  expect(eligibility().has(target)).toBe(false);expect(eligibility().has(child)).toBe(false);
  const result=await save(edit,admin,{parent_id:parent,is_private:flag});
  expect({result,writes:f.writes,publicTarget:eligibility().has(target),publicChild:eligibility().has(child)}).toEqual({result:{ok:false,error:'VISIBILITY_CHANGE_RESTRICTED'},writes:0,publicTarget:false,publicChild:false});
 });
 it('blocks promotion under another public parent too',async()=>{
  expect(await save({...edit,parent_id:publicRoot},admin,{parent_id:parent,is_private:false})).toEqual({ok:false,error:'VISIBILITY_CHANGE_RESTRICTED'});expect(f.writes).toBe(0);
 });
 it('allows valid public reparent and preserves existing own privacy flag',async()=>{
  f.rows.get(parent)!.is_private=false;
  expect(await save({...edit,parent_id:publicRoot},admin,{parent_id:parent,is_private:false})).toEqual({ok:true});
  expect(f.writes).toBe(1);expect(f.filters).toEqual([['eq','id',target],['eq','parent_id',parent],['eq','is_private',false]]);expect(eligibility().has(target)).toBe(true);
 });
 it('preserves legacy explicit NULL public state and nullable predicates',async()=>{
  f.rows.get(target)!.parent_id=null;f.rows.get(target)!.is_private=null;
  expect(await save({...edit,parent_id:publicRoot},admin,{parent_id:null,is_private:null})).toEqual({ok:true});
  expect(f.filters).toEqual([['eq','id',target],['is','parent_id',null],['is','is_private',null]]);expect(f.rows.get(target)!.is_private).toBeNull();
 });
 it('allows explicitly private target to move while keeping it and descendants private',async()=>{
  f.rows.get(target)!.is_private=true;
  expect(await save({...edit,is_private:false},admin,{parent_id:parent,is_private:true})).toEqual({ok:true});
  expect(f.rows.get(target)!.is_private).toBe(true);expect(eligibility().has(target)).toBe(false);expect(eligibility().has(child)).toBe(false);
 });
 it.each(['missing','unknown','cycle'] as const)('fails closed when current ancestry is %s',async mode=>{
  if(mode==='missing')f.rows.delete(parent);if(mode==='unknown')delete f.rows.get(parent)!.is_private;
  if(mode==='cycle'){f.rows.get(parent)!.is_private=false;f.rows.get(parent)!.parent_id=target;}
  expect(await save(edit,admin,{parent_id:parent,is_private:false})).toEqual({ok:false,error:'VISIBILITY_UNVERIFIED'});expect(f.writes).toBe(0);
 });
 it.each([undefined,null,{},[],{parent_id:parent},{parent_id:parent,is_private:'false'},{parent_id:'bad',is_private:false},{parent_id:parent,is_private:false,extra:true}])('rejects missing or malformed edit observation before privileged access: %j',async observed=>{
  expect(await save(edit,admin,observed)).toEqual({ok:false,error:'INVALID_REQUEST'});expect(f.service).toBe(0);
 });
 it('rejects a stale UI review when target parent or privacy changed',async()=>{
  expect(await save(edit,admin,{parent_id:null,is_private:false})).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});
  expect(await save(edit,admin,{parent_id:parent,is_private:true})).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});expect(f.writes).toBe(0);
 });
 it('rejects wrong target identity and unavailable target before mutation',async()=>{
  f.wrongRead=true;expect(await save(edit,admin,{parent_id:parent,is_private:false})).toEqual({ok:false,error:'VISIBILITY_UNVERIFIED'});
  f.wrongRead=false;f.rows.delete(target);expect(await save(edit,admin,{parent_id:parent,is_private:false})).toEqual({ok:false,error:'VISIBILITY_UNVERIFIED'});expect(f.writes).toBe(0);
 });
 it.each([{parent_id:publicRoot},{is_private:true}])('atomically matches observed target flags if the target changes after read: %j',async race=>{
  f.rows.get(parent)!.is_private=false;f.race=race;
  expect(await save(edit,admin,{parent_id:parent,is_private:false})).toEqual({ok:false,error:'STATE_CHANGED_OR_UNAVAILABLE'});expect(f.writes).toBe(0);
 });
 it('does not report success if returned privacy differs from the verified target',async()=>{
  f.rows.get(parent)!.is_private=false;f.override={...edit,is_private:true};
  expect(await save(edit,admin,{parent_id:parent,is_private:false})).toEqual({ok:false,error:'SAVE_FAILED'});
 });
 it('admin links and parent choices follow the public ancestry contract, including duplicates and malformed paths',()=>{
  expect(publicAdminCategoryIds([...f.rows.values()]).has(target)).toBe(false);
  const normalized=[{id:target,parent_id:null,is_private:null},{id:child,parent_id:target,is_private:false},{id:'malformed',parent_id:null,is_private:false},{id:parent,parent_id:'malformed',is_private:false}];
  expect([...publicAdminCategoryIds(normalized)].sort()).toEqual([target,child].sort());
  expect(publicAdminCategoryIds([...normalized,{id:target,parent_id:null,is_private:false}]).has(child)).toBe(false);
 });
 it('preserves new public creation and admin-only preview rules',async()=>{
  const {id:_,...create}=edit;expect(await save({...create,parent_id:publicRoot},admin)).toEqual({ok:true});expect(f.writes).toBe(1);
  vi.stubEnv('VERCEL_ENV','preview');expect(await save(edit,admin,{parent_id:parent,is_private:false})).toEqual({ok:false,error:'PREVIEW_READ_ONLY'});
  f.staff!.role='moderator';expect(await save(edit,admin,{parent_id:parent,is_private:false})).toEqual({ok:false,error:'FORBIDDEN'});expect(f.writes).toBe(1);
 });
});
