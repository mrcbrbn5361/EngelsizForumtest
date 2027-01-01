import type {SupabaseClient} from '@supabase/supabase-js';
import {createClient} from '@/lib/supabase/server';
import {supabaseServer} from '@/lib/supabase-server';
import {readCategoryScope,selectedCategorySlugs,publicFlag,validId,exactRelation,sameScope,type PublicCategoryScopeRow} from '@/lib/public-discussion-discovery';
import {CommunityDirectory,type Category,type Community} from '@/components/communities/community-directory';

export const dynamic='force-dynamic';
type Scope={rows:Map<string,PublicCategoryScopeRow>;exact:boolean};
type Group=Pick<Community,'id'|'slug'|'name'|'description'>;
const GROUP_COUNT_LIMIT=50,ROW_COUNT_LIMIT=1000;
const exactCount=(count:unknown,length:number)=>typeof count==='number'&&Number.isSafeInteger(count)&&count>=0&&count===length&&count<=ROW_COUNT_LIMIT;
async function loadScope(client:SupabaseClient|null):Promise<Scope|null>{
 if(!client)return null;
 try{return {rows:await readCategoryScope(client,true),exact:true};}
 catch{try{return {rows:await readCategoryScope(client),exact:false};}catch{return null;}}
}
function uniqueSlug(scope:Map<string,PublicCategoryScopeRow>,slug:string,id:string){
 try{return Boolean(slug)&&selectedCategorySlugs(scope,slug)[0]===id;}catch{return false;}
}
async function readCategoryDetails(client:SupabaseClient|null,scope:Scope|null){
 if(!client||!scope)return {data:[],failed:true};
 if(!scope.rows.size)return {data:[],failed:false};
 try{
  const {data,error}=await client.from('categories').select('id,slug,name,description,parent_id,is_private')
   .in('id',[...scope.rows.keys()]).or('is_private.eq.false,is_private.is.null').order('name',{ascending:true});
  return error||!Array.isArray(data)?{data:[],failed:true}:{data,failed:false};
 }catch{return {data:[],failed:true};}
}
async function readGroupRows(){
 try{
  const {data,error}=await supabaseServer.from('communities').select('id,slug,name,description,is_private')
   .or('is_private.eq.false,is_private.is.null').order('name',{ascending:true}).order('id',{ascending:true});
  if(error||!Array.isArray(data))return {rows:new Map<string,Group>(),failed:true};
  const identities=new Map<string,number>(),slugs=new Map<string,number>();
  for(const row of data){
   if(validId(row.id))identities.set(row.id,(identities.get(row.id)||0)+1);
   if(typeof row.slug==='string'&&row.slug)slugs.set(row.slug,(slugs.get(row.slug)||0)+1);
  }
  const rows=new Map<string,Group>();
  for(const row of data){
   if(!validId(row.id)||identities.get(row.id)!==1||!publicFlag(row.is_private)||typeof row.slug!=='string'||!row.slug||
    slugs.get(row.slug)!==1||typeof row.name!=='string'||!row.name.trim())continue;
   rows.set(row.id,{id:row.id,slug:row.slug,name:row.name,description:typeof row.description==='string'?row.description:null});
  }
  return {rows,failed:false};
 }catch{return {rows:new Map<string,Group>(),failed:true};}
}
function zeroCounts(ids:readonly string[]){return new Map(ids.map(id=>[id,0]));}
async function verifiedMemberCounts(ids:string[]){
 if(!ids.length||ids.length>GROUP_COUNT_LIMIT)return null;
 try{
  // Only community affiliation IDs, never user IDs or membership roles.
  const {data,count,error}=await supabaseServer.from('community_members').select('community_id',{count:'exact'})
   .in('community_id',ids).limit(ROW_COUNT_LIMIT);
  if(error||!Array.isArray(data)||!exactCount(count,data.length))return null;
  const counts=zeroCounts(ids);
  for(const row of data){
   if(!counts.has(row.community_id))return null;
   counts.set(row.community_id,counts.get(row.community_id)!+1);
  }
  return counts;
 }catch{return null;}
}
async function verifiedTopicCounts(client:SupabaseClient|null,ids:string[],scope:Scope|null){
 if(!client||!scope?.exact||!ids.length||ids.length>GROUP_COUNT_LIMIT)return null;
 const counts=zeroCounts(ids);
 if(!scope.rows.size)return counts;
 try{
  const {data,count,error}=await client.from('topics').select('id,community_id,category_id,category:categories!inner(id,is_private)',{count:'exact'})
   .in('community_id',ids).in('category_id',[...scope.rows.keys()])
   .or('is_private.eq.false,is_private.is.null',{referencedTable:'category'}).limit(ROW_COUNT_LIMIT);
  if(error||!Array.isArray(data)||!exactCount(count,data.length))return null;
  const seen=new Set<string>();
  for(const row of data){
   const relation=exactRelation(row.category,row.category_id);
   if(!validId(row.id)||seen.has(row.id)||!counts.has(row.community_id)||!scope.rows.has(row.category_id)||!relation||!publicFlag(relation.is_private))return null;
   seen.add(row.id);counts.set(row.community_id,counts.get(row.community_id)!+1);
  }
  return counts;
 }catch{return null;}
}

export default async function CommunitiesPage(){
 const client=await createClient().catch(()=>null),configured=Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
 const unavailable={rows:new Map<string,Group>(),failed:false};
 const [initialScope,initialGroups]=await Promise.all([loadScope(client),configured?readGroupRows():Promise.resolve(unavailable)]);
 const ids=[...initialGroups.rows.keys()];
 const [categoryDetails,memberCounts,topicCounts]=await Promise.all([
  readCategoryDetails(client,initialScope),
  initialGroups.failed?Promise.resolve(null):verifiedMemberCounts(ids),
  initialGroups.failed?Promise.resolve(null):verifiedTopicCounts(client,ids,initialScope)
 ]);
 const [finalScope,finalGroups]=await Promise.all([
  initialScope?loadScope(client):Promise.resolve(null),
  configured&&!initialGroups.failed?readGroupRows():Promise.resolve(unavailable)
 ]);
 const categoriesFailed=categoryDetails.failed||!initialScope||!finalScope;
 const groupsFailed=initialGroups.failed||finalGroups.failed;
 const categories:Category[]=[],seen=new Set<string>();
 if(!categoriesFailed&&initialScope&&finalScope){
  for(const row of categoryDetails.data as any[]){
   const a=initialScope.rows.get(row.id),b=finalScope.rows.get(row.id);
   if(!a||!b||seen.has(row.id)||!publicFlag(row.is_private)||a.parent_id!==row.parent_id||b.parent_id!==row.parent_id||
    a.slug!==row.slug||b.slug!==row.slug||!uniqueSlug(initialScope.rows,row.slug,row.id)||!uniqueSlug(finalScope.rows,row.slug,row.id))continue;
   seen.add(row.id);categories.push({id:row.id,slug:b.slug,name:b.name,description:typeof row.description==='string'?row.description:null});
  }
 }
 const topicScopeStable=initialScope?.exact&&finalScope?.exact&&sameScope(new Set(initialScope.rows.keys()),new Set(finalScope.rows.keys()));
 const groups:Community[]=[];
 if(!groupsFailed&&configured){
  // Public group visibility is independent of its optional forum category.
  // Only identities verified in both snapshots are returned. Never serialize
  // stored counters or a potentially private category association.
  for(const [id,group] of finalGroups.rows){
   if(initialGroups.rows.get(id)?.slug!==group.slug)continue;
   groups.push({...group,members_count:memberCounts?.get(id)??null,topics_count:topicScopeStable?topicCounts?.get(id)??null:null});
  }
 }
 return <CommunityDirectory categories={categories} groups={groups} preview={process.env.VERCEL_ENV==='preview'}
  categoriesFailed={categoriesFailed} groupsFailed={groupsFailed} groupsUnavailable={!configured}/>;
}
