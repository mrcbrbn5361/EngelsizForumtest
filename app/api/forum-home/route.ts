import {NextRequest,NextResponse} from 'next/server';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {readCategoryScope,readGroups,publicCommunityFilter,publicFlag,validId,exactRelation,sameScope,type PublicCategoryScopeRow} from '@/lib/public-discussion-discovery';
import {expandSearchQuery,matchQueryWithText} from '@/lib/search-dictionary';
import {discussionPlainText} from '@/lib/discussion-preview';

export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store'};
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const validCount=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
const noScopeCounts={totalTopics:null,totalComments:null,categoryTopicCounts:null};
const RECENT_LIMIT=50,COUNT_SCOPE_LIMIT=1000;
function client(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)throw Error('Forum unavailable');
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
function topicIsPublic(row:any,scope:Map<string,PublicCategoryScopeRow>,groups:Set<string>){
 const relation=exactRelation(row.category,row.category_id);
 return validId(row.id)&&scope.has(row.category_id)&&relation&&publicFlag(relation.is_private)&&
  (row.community_id===null||(validId(row.community_id)&&groups.has(row.community_id)));
}
function scopedQuery(db:SupabaseClient,fields:string,scope:Map<string,PublicCategoryScopeRow>,groups:Set<string>,count=false){
 return db.from('topics').select(fields,count?{count:'exact'}:undefined).in('category_id',[...scope.keys()])
  .or('is_private.eq.false,is_private.is.null',{referencedTable:'category'}).or(publicCommunityFilter(groups));
}
async function topics(db:SupabaseClient,query:string,ids:string[]|null){
 const [scope,groups]=await Promise.all([readCategoryScope(db),readGroups(db)]);
 if(!scope.size||ids&&ids.length===0)return [];
 const fields='id,title,category_id,community_id,author_id,comments_count,views_count,is_pinned,is_locked,is_solved,created_at,author:profiles(id,username,avatar_url,full_name),category:categories!inner(id,is_private)';
 // Content is selected only for an explicit filter within the already loaded
 // bounded public topic IDs, then matched server-side; never serialize it.
 let builder=scopedQuery(db,query.trim()?fields+',content':fields,scope,groups);
 if(ids)builder=builder.in('id',ids);
 const {data,error}=await builder.order('is_pinned',{ascending:false}).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(RECENT_LIMIT);
 if(error||!Array.isArray(data))throw Error('Topics unavailable');
 const [finalScope,finalGroups]=await Promise.all([readCategoryScope(db),readGroups(db)]);
 const terms=expandSearchQuery(query),seen=new Set<string>(),results=[];
 for(const row of data as any[]){
  if(seen.has(row.id)||!topicIsPublic(row,scope,groups)||!topicIsPublic(row,finalScope,finalGroups)||typeof row.title!=='string'||(ids&&!ids.includes(row.id)))continue;
  if(query.trim()&&!matchQueryWithText(row.title,terms)&&!matchQueryWithText(typeof row.content==='string'?discussionPlainText(row.content):'',terms))continue;
  const author=validId(row.author_id)?exactRelation(row.author,row.author_id):null;
  const category=finalScope.get(row.category_id)!;
  seen.add(row.id);
  results.push({id:row.id,title:row.title,category_id:row.category_id,created_at:row.created_at,comments_count:row.comments_count??0,views_count:row.views_count??0,
   is_pinned:row.is_pinned,is_locked:row.is_locked,is_solved:row.is_solved,author:author?{id:author.id,username:author.username,avatar_url:author.avatar_url,full_name:author.full_name}:null,
   category:{id:category.id,name:category.name,slug:category.slug,is_private:false}});
 }
 return results.slice(0,RECENT_LIMIT);
}
async function categories(db:SupabaseClient){
 const initial=await readCategoryScope(db);
 if(!initial.size)return [];
 const {data,error}=await db.from('categories').select('id,name,slug,description,parent_id,is_private,sort_order')
  .in('id',[...initial.keys()]).or('is_private.eq.false,is_private.is.null').order('sort_order',{ascending:true});
 if(error||!Array.isArray(data))throw Error('Categories unavailable');
 const final=await readCategoryScope(db),seen=new Set<string>(),results=[];
 for(const row of data){
  const a=initial.get(row.id),b=final.get(row.id);
  if(!a||!b||seen.has(row.id)||!publicFlag(row.is_private)||a.parent_id!==row.parent_id||b.parent_id!==row.parent_id||a.slug!==row.slug||b.slug!==row.slug)continue;
  seen.add(row.id);results.push({id:row.id,name:b.name,slug:b.slug,description:typeof row.description==='string'?row.description:null,parent_id:b.parent_id,is_private:false});
 }
 return results;
}
async function publicContentCounts(db:SupabaseClient){
 try{
  const [scope,groups]=await Promise.all([readCategoryScope(db,true),readGroups(db,true)]);
  if(!scope.size)return {totalTopics:0,totalComments:0,categoryTopicCounts:{}};
  const fields='id,category_id,community_id,category:categories!inner(id,is_private)';
  const read=()=>scopedQuery(db,fields,scope,groups,true).order('id',{ascending:true}).limit(COUNT_SCOPE_LIMIT);
  const first=await read();
  if(first.error||!Array.isArray(first.data)||!validCount(first.count)||first.data.length!==Math.min(first.count,COUNT_SCOPE_LIMIT))return noScopeCounts;
  const ids=new Set<string>();
  for(const row of first.data as any[]){
   if(!topicIsPublic(row,scope,groups)||ids.has(row.id))return noScopeCounts;
   ids.add(row.id);
  }
  let totalComments:number|null=null,categoryTopicCounts:Record<string,number>|null=null;
  if(first.count===ids.size){
   categoryTopicCounts=Object.fromEntries([...scope.keys()].map(id=>[id,0]));
   for(const row of first.data as any[])categoryTopicCounts[row.category_id]++;
   if(!ids.size)totalComments=0;
   else{
    const comments=await db.from('comments').select('id',{count:'exact',head:true})
     .in('topic_id',[...ids]).or('visibility.eq.public,visibility.is.null');
    if(!comments.error&&validCount(comments.count))totalComments=comments.count;
   }
   // Revalidate the exact finite topic set before releasing comment/category
   // counts based on that set. No unbounded enumeration or guessed totals.
   const confirmed=await read();
   if(confirmed.error||confirmed.count!==first.count||!Array.isArray(confirmed.data)||confirmed.data.length!==ids.size)return noScopeCounts;
   const associations=new Map((first.data as any[]).map(row=>[row.id,row.category_id+':'+row.community_id]));
   const confirmedIds=new Set<string>();
   for(const row of confirmed.data as any[]){
    if(!topicIsPublic(row,scope,groups)||confirmedIds.has(row.id)||associations.get(row.id)!==row.category_id+':'+row.community_id)return noScopeCounts;
    confirmedIds.add(row.id);
   }
   if(!sameScope(ids,confirmedIds))return noScopeCounts;
  }
  const [finalScope,finalGroups]=await Promise.all([readCategoryScope(db,true),readGroups(db,true)]);
  if(!sameScope(new Set(scope.keys()),new Set(finalScope.keys()))||!sameScope(groups,finalGroups)||
   (first.data as any[]).some(row=>!topicIsPublic(row,finalScope,finalGroups)))return noScopeCounts;
  return {totalTopics:first.count,totalComments,categoryTopicCounts};
 }catch{return noScopeCounts;}
}
async function stats(db:SupabaseClient){
 const onlineSince=new Date(Date.now()-5*60*1000).toISOString();
 const memberCount=async(online:boolean)=>{try{
  let q=db.from('profiles').select('id',{count:'exact',head:true});
  if(online)q=q.gte('last_seen_at',onlineSince);
  const {count,error}=await q;
  return !error&&validCount(count)?count:null;
 }catch{return null;}};
 const [content,totalMembers,onlineCount]=await Promise.all([publicContentCounts(db),memberCount(false),memberCount(true)]);
 return {stats:{totalTopics:content.totalTopics,totalComments:content.totalComments,totalMembers,onlineCount},categoryTopicCounts:content.categoryTopicCounts};
}
/** Directory visibility is intentionally independent of authenticated
 * profile viewing. Public discovery does not advertise member-only or
 * non-discoverable accounts; inactive accounts do not represent current staff. */
const DIRECTORY_SCOPE='and(or(privacy_prefs.is.null,privacy_prefs->>profileVisibility.is.null,privacy_prefs->>profileVisibility.eq.everyone),or(is_discoverable.is.null,is_discoverable.eq.true),or(account_status.is.null,account_status.eq.active))';
const DIRECTORY_FIELDS='id,username,privacy_prefs,is_discoverable,account_status';
const STAFF_FIELDS=DIRECTORY_FIELDS+',role,avatar_url';
function isPublicDirectoryProfile(row:any){
 if(!row||!validId(row.id)||typeof row.username!=='string'||!row.username.trim()||
   (row.is_discoverable!==true&&row.is_discoverable!==null)||(row.account_status!=='active'&&row.account_status!==null))return false;
 const prefs=row.privacy_prefs;
 if(prefs===null)return true;
 if(!prefs||typeof prefs!=='object'||Array.isArray(prefs))return false;
 // Missing key in a stored legacy preference object uses the documented
 // default everyone. An explicit unexpected value is not public proof.
 return !Object.hasOwn(prefs,'profileVisibility')||prefs.profileVisibility==='everyone';
}
function uniqueVerifiedDirectoryRows(rows:any[]){
 const counts=new Map<string,number>();
 for(const row of rows)if(row&&validId(row.id))counts.set(row.id,(counts.get(row.id)||0)+1);
 return rows.filter(row=>isPublicDirectoryProfile(row)&&counts.get(row.id)===1);
}
const currentStaff=(row:any)=>row.role==='admin'||row.role==='moderator';
async function sidebarDirectory(db:SupabaseClient){
 async function readLatest(){
  try{
   const {data,error}=await db.from('profiles').select(DIRECTORY_FIELDS+',created_at').not('username','is',null)
    .or(DIRECTORY_SCOPE).order('created_at',{ascending:false,nullsFirst:false}).order('id',{ascending:false}).limit(20);
   if(error||!Array.isArray(data))return {rows:[],failed:true};
   return {rows:uniqueVerifiedDirectoryRows(data).filter(row=>typeof row.created_at==='string'&&Number.isFinite(Date.parse(row.created_at))),failed:false};
  }catch{return {rows:[],failed:true};}
 }
 async function readTeam(){
  try{
   const {data,error}=await db.from('profiles').select(STAFF_FIELDS).in('role',['admin','moderator']).not('username','is',null)
    .or(DIRECTORY_SCOPE).order('username',{ascending:true}).order('id',{ascending:true}).limit(8);
   if(error||!Array.isArray(data))return {rows:[],failed:true};
   return {rows:uniqueVerifiedDirectoryRows(data).filter(currentStaff).slice(0,8),failed:false};
  }catch{return {rows:[],failed:true};}
 }
 const [latestRead,teamRead]=await Promise.all([readLatest(),readTeam()]);
 const candidate=latestRead.rows[0],candidates=teamRead.rows;
 const ids=[...new Set([...(candidate?[candidate.id]:[]),...candidates.map(row=>row.id)])];
 let latestFailed=latestRead.failed,teamFailed=teamRead.failed;
 if(!ids.length)return {latest:null,team:[],latestFailed,teamFailed};
 try{
  // Recheck the exact selected identities from the same anonymous public
  // scope before sending names or avatar URLs to the browser.
  const {data,error}=await db.from('profiles').select(STAFF_FIELDS+',created_at').in('id',ids).or(DIRECTORY_SCOPE);
  if(error||!Array.isArray(data))throw Error('Directory unavailable');
  const verified=new Map(uniqueVerifiedDirectoryRows(data).filter(row=>ids.includes(row.id)).map(row=>[row.id,row]));
  const latestRow=candidate?verified.get(candidate.id):null;
  const latest=latestRow&&latestRow.created_at===candidate.created_at?{id:latestRow.id,username:latestRow.username}:null;
  if(candidate&&!latest)latestFailed=true;
  const team=candidates.map(row=>verified.get(row.id)).filter(row=>row&&currentStaff(row))
    .map(row=>({id:row.id,username:row.username,role:row.role,avatar_url:typeof row.avatar_url==='string'?row.avatar_url:null}));
  return {latest,team,latestFailed,teamFailed};
 }catch{
  return {latest:null,team:[],latestFailed:latestFailed||Boolean(candidate),teamFailed:teamFailed||Boolean(candidates.length)};
 }
}

export async function GET(request:NextRequest){
 const params=request.nextUrl.searchParams,mode=params.get('mode');
 try{
  if(mode==='topics'){
   const q=(params.get('q')||'').slice(0,160),raw=params.get('ids'),ids=raw===null?null:raw?raw.split(','):[];
   if(q.trim()&&(!ids||ids.length>RECENT_LIMIT||ids.some(id=>!validId(id))||new Set(ids).size!==ids.length))return json({error:'Invalid search scope'},400);
   return json({topics:await topics(client(),q,q.trim()?ids:null)});
  }
  if(mode==='categories')return json({categories:await categories(client())});
  if(mode==='stats')return json(await stats(client()));
  if(mode==='sidebar-directory')return json(await sidebarDirectory(client()));
  return json({error:'Invalid mode'},400);
 }catch{return json({error:'Forum unavailable'},503)}
}
