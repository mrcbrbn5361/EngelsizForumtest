import {NextRequest,NextResponse} from 'next/server';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {publicCategoryIds} from '@/lib/public-category-boundary';
import {buildTopicSearchFilter,forumSearchTerms,isCategoryId,isCategorySlug} from '@/lib/forum-search';
import {discussionPlainText} from '@/lib/discussion-preview';

export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store'};
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const fail=()=>json({error:'Search unavailable'},503);
const empty=()=>json({results:[],truncated:false});
const publicFlag=(flag:unknown)=>flag===false||flag===null;
const validId=(id:unknown):id is string=>typeof id==='string'&&isCategoryId(id);
const exactRelation=(value:any,id:string)=>{
 const row=Array.isArray(value)&&value.length===1?value[0]:value;
 return row&&!Array.isArray(row)&&typeof row==='object'&&row.id===id?row:null;
};
type Category={id:string;name:string;slug:string};
async function readCategories(db:SupabaseClient){
 const {data,error}=await db.from('categories').select('id,parent_id,is_private,name,slug').order('name');
 if(error||!Array.isArray(data))throw Error('Categories unavailable');
 const eligible=publicCategoryIds(data.map(row=>({...row,is_private:row.is_private===null?false:row.is_private})));
 return new Map<string,Category>(data.filter(row=>validId(row.id)&&eligible.has(row.id)&&typeof row.name==='string'&&typeof row.slug==='string')
  .map(row=>[row.id,{id:row.id,name:row.name,slug:row.slug}]));
}
async function readGroups(db:SupabaseClient){
 const {data,error}=await db.from('communities').select('id,is_private');
 if(error||!Array.isArray(data))throw Error('Communities unavailable');
 const seen=new Set<string>(),duplicates=new Set<string>(),eligible=new Set<string>();
 for(const group of data){
  if(!validId(group.id))continue;
  if(seen.has(group.id))duplicates.add(group.id);
  seen.add(group.id);if(publicFlag(group.is_private))eligible.add(group.id);
 }
 for(const id of duplicates)eligible.delete(id);
 return eligible;
}
function selectedCategories(categories:Map<string,Category>,category:string){
 if(!category)return [...categories.keys()];
 if(isCategoryId(category)){
  const id=category.toLowerCase();return categories.has(id)?[id]:[];
 }
 const matches=[...categories.values()].filter(c=>c.slug===category);
 return matches.length===1?[matches[0].id]:[];
}
function publicSearchClient(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)throw Error('Search not configured');
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}

export async function GET(request:NextRequest){
 const params=request.nextUrl.searchParams;
 const q=(params.get('q')||'').slice(0,160),category=params.get('category')||'';
 const terms=forumSearchTerms(q);
 const categoriesOnly=params.get('mode')==='categories',listMode=params.get('mode')==='discussions';
 const rawPage=params.get('page')||'1',page=Number(rawPage);
 const filter=params.get('filter')||'all';
 const tab=['all','unanswered','solved','pinned','popular'].includes(filter)?filter:'all';
 const emptyResult=()=>listMode?json({results:[],hasMore:false}):empty();
 // Bound offset-based discovery requests while preserving the 20+1 UI page.
 if(listMode&&(!/^\d+$/.test(rawPage)||!Number.isSafeInteger(page)||page<1||page>500))return json({error:'Invalid page'},400);
 if(!categoriesOnly&&((!listMode&&!q.trim()&&!category)||(q.trim()&&!terms.length)||(category&&!isCategoryId(category)&&!isCategorySlug(category))))return emptyResult();
 try{
  const db=publicSearchClient();
  const categories=await readCategories(db);
  if(categoriesOnly)return json({categories:[...categories.values()]});
  const allowed=selectedCategories(categories,category);
  if(!allowed.length)return emptyResult();
  const groups=await readGroups(db);
  const communityFilter=groups.size?`community_id.is.null,community_id.in.(${[...groups].join(',')})`:'community_id.is.null';
  const predicates=[`or(${communityFilter})`];
  if(terms.length)predicates.push(`or(${buildTopicSearchFilter(terms)})`);
  if(listMode&&tab==='unanswered')predicates.push('or(comments_count.is.null,comments_count.eq.0)');
  const queryFilter=predicates.length===1?communityFilter:`and(${predicates.join(',')})`;
  const fields='id,title,author_id,category_id,community_id,views_count,comments_count,created_at,is_pinned,is_locked,is_solved,category:categories!inner(id,is_private),author:profiles(id,username,avatar_url)';
  const projection:string=listMode?fields:`id,title,content,author_id,category_id,community_id,views_count,comments_count,created_at,is_pinned,is_locked,is_solved,category:categories!inner(id,is_private),author:profiles(id,username,avatar_url)`;
  let query=db.from('topics').select(projection)
   .in('category_id',allowed).or('is_private.eq.false,is_private.is.null',{referencedTable:'category'}).or(queryFilter);
  if(listMode&&tab==='solved')query=query.eq('is_solved',true);
  if(listMode&&tab==='pinned')query=query.eq('is_pinned',true);
  if(listMode)query=tab==='popular'?query.order('views_count',{ascending:false,nullsFirst:false}):query.order('is_pinned',{ascending:false});
  query=query.order('created_at',{ascending:false}).order('id',{ascending:false});
  const from=(page-1)*20;
  const {data,error}=await (listMode?query.range(from,from+20):query.limit(51));
  if(error||!Array.isArray(data))return fail();
  // Recheck public ancestry and community scope after the topic query. This
  // is not atomic RLS, but does not serialize a row with contradictory visibility.
  const [finalCategories,finalGroups]=await Promise.all([readCategories(db),readGroups(db)]);
  const finalAllowed=new Set(selectedCategories(finalCategories,category));
  const initialAllowed=new Set(allowed),seen=new Set<string>();
  const results=[];
  for(const row of data as any[]){
   if(!validId(row.id)||seen.has(row.id)||!initialAllowed.has(row.category_id)||!finalAllowed.has(row.category_id))continue;
   const relation=exactRelation(row.category,row.category_id);
   if(!relation||!publicFlag(relation.is_private))continue;
   if(row.community_id!==null&&(!validId(row.community_id)||!groups.has(row.community_id)||!finalGroups.has(row.community_id)))continue;
   if(typeof row.title!=='string')continue;
   if(listMode&&((tab==='solved'&&row.is_solved!==true)||(tab==='pinned'&&row.is_pinned!==true)||
     (tab==='unanswered'&&row.comments_count!==null&&row.comments_count!==0)))continue;
   const author=exactRelation(row.author,row.author_id);
   seen.add(row.id);
   results.push({id:row.id,title:row.title,created_at:row.created_at,is_pinned:row.is_pinned,is_locked:row.is_locked,is_solved:row.is_solved,
    category:finalCategories.get(row.category_id),author:author?{id:author.id,username:author.username,avatar_url:author.avatar_url}:null,
    replyCount:row.comments_count||0,viewCount:row.views_count||0,...(listMode?{}:{snippet:typeof row.content==='string'?discussionPlainText(row.content).slice(0,400):''})});
  }
  return listMode?json({results:results.slice(0,20),hasMore:results.length>20&&page<500}):json({results:results.slice(0,50),truncated:results.length>50});
 }catch{return fail()}
}
