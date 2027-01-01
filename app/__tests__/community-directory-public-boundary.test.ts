import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import CommunitiesPage from '../communities/page';
const db=vi.hoisted(()=>({createClient:vi.fn(),viewerFrom:vi.fn(),serviceFrom:vi.fn(),select:vi.fn(),in:vi.fn(),or:vi.fn(),order:vi.fn(),limit:vi.fn(),directory:vi.fn()}));
vi.mock('@/lib/supabase/server',()=>({createClient:db.createClient}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:db.serviceFrom}}));
vi.mock('@/components/communities/community-directory',()=>({CommunityDirectory:(props:any)=>{db.directory(props);return React.createElement('div',null,...props.groups.map((g:any)=>React.createElement('p',{key:g.id},g.name)),...props.categories.map((c:any)=>React.createElement('p',{key:c.id},c.name)))}}));
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const root={id:uuid(1),parent_id:null,is_private:false,slug:'root',name:'Root',description:'Public root'};
const leaf={id:uuid(2),parent_id:root.id,is_private:false,slug:'leaf',name:'Leaf',description:'Public leaf'};
const hiddenRoot={id:uuid(3),parent_id:null,is_private:true,slug:'hidden-root',name:'PRIVATE_ROOT'};
const hiddenLeaf={id:uuid(4),parent_id:hiddenRoot.id,is_private:false,slug:'hidden-leaf',name:'PRIVATE_LEAF'};
const group={id:uuid(5),slug:'public-group',name:'Public group',description:'Public group description',category_id:hiddenLeaf.id,is_private:false,members_count:999,topics_count:888,private:'PRIVATE_RAW_GROUP'};
const privateGroup={...group,id:uuid(6),slug:'private-group',name:'PRIVATE_GROUP',is_private:true};
const topic={id:uuid(7),category_id:leaf.id,community_id:group.id,category:{id:leaf.id,is_private:false}};
type Result={data:any,error:any,count?:number|null};
const result=(data:any,count:number|null=Array.isArray(data)?data.length:null)=>({data,count,error:null});
let tables:Record<string,Result>,final:Record<string,Result>,reads:Record<string,number>;
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('VERCEL_ENV','preview');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-fixture-only');
 const cats=[{...root},{...leaf},{...hiddenRoot},{...hiddenLeaf}];
 tables={scope:result(cats),categories:result(cats.map(c=>({...c}))),groups:result([{...group}]),members:result([{community_id:group.id},{community_id:group.id}]),topics:result([{...topic,category:{...topic.category}}])};final={};reads={};
 function from(source:string,table:string){
  let details=false;
  const resolved=()=>{const kind=table==='categories'?(details?'categories':'scope'):table==='community_members'?'members':table==='communities'?'groups':table;
   reads[kind]=(reads[kind]||0)+1;return reads[kind]>1&&final[kind]?final[kind]:tables[kind];};
  const q:any={select:(fields:string,options:any)=>{details=fields.includes('description');db.select(source,table,fields,options);return q},then:(next:any)=>Promise.resolve(resolved()).then(next)};
  for(const op of ['in','or','order','limit'] as const)q[op]=(...args:any[])=>{db[op](source,table,...args);return q};
  return q;
 }
 db.viewerFrom.mockImplementation(table=>from('viewer',table));db.serviceFrom.mockImplementation(table=>from('service',table));
 db.createClient.mockResolvedValue({from:db.viewerFrom});
});
afterEach(()=>vi.unstubAllEnvs());
const render=async()=>renderToStaticMarkup(await CommunitiesPage());
describe('public community directory actual route',()=>{
 test('private or unknown group flag never reaches client, public own category independent',async()=>{
  tables.groups.data.push({...privateGroup},{...group,id:uuid(9),slug:'unknown-group',name:'UNKNOWN_FLAG',is_private:undefined});
  const html=await render();expect(html).toContain(group.name);expect(html).not.toMatch(/PRIVATE_GROUP|UNKNOWN_FLAG/);
 });
 test('partial error group result is not serialized as a usable group',async()=>{
  tables.groups.error={message:'synthetic'};
  await render();expect(db.directory.mock.calls[0][0]).toMatchObject({groups:[],groupsFailed:true});
 });
 test('category result with mismatched parent relation or private/unknown flag omitted',async()=>{
  tables.categories.data[1].parent_id=hiddenRoot.id;
  await render();expect(db.directory.mock.calls[0][0].categories.map((c:any)=>c.id)).toEqual([root.id]);
 });
 test('unverified stored counters and raw group columns never reach client',async()=>{
  await render();const props=db.directory.mock.calls[0][0];
  expect(JSON.stringify(props)).not.toMatch(/999|888|PRIVATE_RAW_GROUP|"is_private"|"category_id"/);
  expect(props.groups[0]).toMatchObject({id:group.id,members_count:2,topics_count:1});
 });
 test('group turns private after read, directory never displays stale group',async()=>{
  final.groups=result([{...group,is_private:true}]);
  expect(await render()).not.toContain(group.name);
 });

 test('public group/category projections and exact count query fields preserve independent group scope',async()=>{
  const markup=await render();expect(markup).toContain(group.name);expect(markup).toContain(leaf.name);
  const props=db.directory.mock.calls[0][0];
  expect(props).toEqual({groups:[{id:group.id,slug:group.slug,name:group.name,description:group.description,members_count:2,topics_count:1}],categories:[
   {id:root.id,slug:root.slug,name:root.name,description:root.description},{id:leaf.id,slug:leaf.slug,name:leaf.name,description:leaf.description}
  ],preview:true,categoriesFailed:false,groupsFailed:false,groupsUnavailable:false});
  expect(db.select).toHaveBeenCalledWith('service','community_members','community_id',{count:'exact'});
  expect(db.in).toHaveBeenCalledWith('service','community_members','community_id',[group.id]);
  expect(db.in).toHaveBeenCalledWith('viewer','topics','community_id',[group.id]);
  expect(db.in).toHaveBeenCalledWith('viewer','topics','category_id',[root.id,leaf.id]);
  expect(db.or).toHaveBeenCalledWith('viewer','topics','is_private.eq.false,is_private.is.null',{referencedTable:'category'});
  expect(db.limit).toHaveBeenCalledWith('service','community_members',1000);expect(db.limit).toHaveBeenCalledWith('viewer','topics',1000);
  expect(db.select.mock.calls.some(c=>c[1]==='community_members'&&c[2].includes('user_id'))).toBe(false);
  expect(db.select.mock.calls.some(c=>c[1]==='communities'&&c[2].includes('members_count'))).toBe(false);
 });
 test.each(['error','missing-count','partial','overflow','wrong-group'])('unverified %s member count remains null; valid group/topic count retained',async(kind)=>{
  if(kind==='error')tables.members.error={message:'synthetic'};
  if(kind==='missing-count')tables.members.count=null;
  if(kind==='partial')tables.members.count=100;
  if(kind==='overflow')tables.members=result(Array.from({length:1001},()=>({community_id:group.id})));
  if(kind==='wrong-group')tables.members.data[0].community_id=privateGroup.id;
  await render();expect(db.directory.mock.calls[0][0]).toMatchObject({groups:[{id:group.id,members_count:null,topics_count:1}],groupsFailed:false});
 });
 test.each(['error','missing-count','partial','private-ancestor','wrong-group','mismatch-relation','duplicate'])('unverified %s topic count remains null; membership count retained',async(kind)=>{
  if(kind==='error')tables.topics.error={message:'synthetic'};
  if(kind==='missing-count')tables.topics.count=null;
  if(kind==='partial')tables.topics.count=200;
  if(kind==='private-ancestor')tables.topics.data[0]={...topic,category_id:hiddenLeaf.id,category:{id:hiddenLeaf.id,is_private:false}};
  if(kind==='wrong-group')tables.topics.data[0].community_id=privateGroup.id;
  if(kind==='mismatch-relation')tables.topics.data[0].category={id:root.id,is_private:false};
  if(kind==='duplicate')tables.topics=result([topic,topic]);
  await render();expect(db.directory.mock.calls[0][0]).toMatchObject({groups:[{id:group.id,members_count:2,topics_count:null}],groupsFailed:false});
 });
 test('verified true zero counts remain zero, not unavailable',async()=>{
  tables.members=result([]);tables.topics=result([]);
  await render();expect(db.directory.mock.calls[0][0].groups[0]).toMatchObject({members_count:0,topics_count:0});
 });
 test('scope incomplete permits verified category directory and member count but never topic total',async()=>{
  tables.scope.count=999;
  await render();const props=db.directory.mock.calls[0][0];
  expect(props.categories.map((c:any)=>c.id)).toEqual([root.id,leaf.id]);expect(props.groups[0]).toMatchObject({members_count:2,topics_count:null});
  expect(db.viewerFrom).not.toHaveBeenCalledWith('topics');
 });
 test('category privacy/reparent change hides affected category and invalidates earlier topic count',async()=>{
  final.scope=result([{...root,is_private:true},{...leaf},{...hiddenRoot},{...hiddenLeaf}]);
  const markup=await render();expect(markup).not.toContain(leaf.name);expect(markup).toContain(group.name);
  expect(db.directory.mock.calls[0][0].groups[0]).toMatchObject({members_count:2,topics_count:null});
 });
 test.each(['category-error','scope-error','group-final-error','group-initial-error'])('independent %s does not expose corresponding stale data',async(kind)=>{
  if(kind==='category-error')tables.categories.error={message:'synthetic'};
  if(kind==='scope-error')tables.scope.error={message:'synthetic'};
  if(kind==='group-final-error')final.groups={data:[group],error:{message:'synthetic'},count:1};
  if(kind==='group-initial-error')tables.groups.error={message:'synthetic'};
  await render();const props=db.directory.mock.calls[0][0];
  if(kind.startsWith('group')){expect(props.groups).toEqual([]);expect(props.groupsFailed).toBe(true);expect(props.categories).toHaveLength(2);}
  else{expect(props.categories).toEqual([]);expect(props.categoriesFailed).toBe(true);expect(props.groups).toHaveLength(1);}
 });
 test('duplicate group identity or slug excluded; unrelated verified group survives',async()=>{
  const other={...group,id:uuid(10),slug:'other',name:'Other public group'};
  tables.groups=result([group,{...group,id:uuid(11)},other]);
  await render();expect(db.directory.mock.calls[0][0].groups.map((g:any)=>g.id)).toEqual([other.id]);
 });
 test('unconfigured service retains category directory, no group reads or fabricated counts',async()=>{
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','');
  await render();expect(db.directory.mock.calls[0][0]).toMatchObject({groups:[],groupsUnavailable:true,groupsFailed:false,categoriesFailed:false});
  expect(db.serviceFrom).not.toHaveBeenCalled();
 });
 test('bounded group cap leaves all public cards visible but never unbounded aggregate queries',async()=>{
  tables.groups=result(Array.from({length:51},(_,i)=>({...group,id:uuid(100+i),slug:'group-'+i,name:'Group '+i})));
  await render();const props=db.directory.mock.calls[0][0];
  expect(props.groups).toHaveLength(51);expect(props.groups.every((g:any)=>g.members_count===null&&g.topics_count===null)).toBe(true);
  expect(db.serviceFrom).not.toHaveBeenCalledWith('community_members');expect(db.viewerFrom).not.toHaveBeenCalledWith('topics');
 });
});
