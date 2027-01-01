import type {SupabaseClient} from '@supabase/supabase-js';
import {publicCategoryIds} from './public-category-boundary';
import {isCategoryId} from './forum-search';

export const publicFlag=(flag:unknown)=>flag===false||flag===null;
export const validId=(id:unknown):id is string=>typeof id==='string'&&isCategoryId(id);
export const exactRelation=(value:any,id:string)=>{
 const row=Array.isArray(value)&&value.length===1?value[0]:value;
 return row&&!Array.isArray(row)&&typeof row==='object'&&row.id===id?row:null;
};
export type PublicDiscussionCategory={id:string;name:string;slug:string};
export type PublicCategoryScopeRow=PublicDiscussionCategory&{parent_id:string|null};
export async function readCategoryScope(db:SupabaseClient,exactScope=false){
 const fields='id,parent_id,is_private,name,slug';
 const {data,error,count}=await (exactScope?db.from('categories').select(fields,{count:'exact'}):db.from('categories').select(fields)).order('name');
 if(error||!Array.isArray(data))throw Error('Categories unavailable');
 if(exactScope&&(count!==data.length||new Set(data.map(row=>row.id)).size!==data.length||
   data.some(row=>!validId(row.id)||(row.parent_id!==null&&!validId(row.parent_id))||
    (!publicFlag(row.is_private)&&row.is_private!==true)||typeof row.name!=='string'||typeof row.slug!=='string')))throw Error('Category scope incomplete');
 const eligible=publicCategoryIds(data.map(row=>({...row,is_private:row.is_private===null?false:row.is_private})));
 return new Map<string,PublicCategoryScopeRow>(data.filter(row=>validId(row.id)&&eligible.has(row.id)&&typeof row.name==='string'&&typeof row.slug==='string')
   .map(row=>[row.id,{id:row.id,name:row.name,slug:row.slug,parent_id:row.parent_id}]));
}
/** Existing list/search clients receive display fields only. */
export async function readCategories(db:SupabaseClient,exactScope=false){
 const scope=await readCategoryScope(db,exactScope);
 return new Map<string,PublicDiscussionCategory>([...scope].map(([id,row])=>[id,{id:row.id,name:row.name,slug:row.slug}]));
}
export async function readGroups(db:SupabaseClient,exactScope=false){
 const fields='id,is_private';
 const {data,error,count}=await (exactScope?db.from('communities').select(fields,{count:'exact'}):db.from('communities').select(fields));
 if(error||!Array.isArray(data))throw Error('Communities unavailable');
 if(exactScope&&(count!==data.length||new Set(data.map(row=>row.id)).size!==data.length||
   data.some(row=>!validId(row.id)||(!publicFlag(row.is_private)&&row.is_private!==true))))throw Error('Community scope incomplete');
 const seen=new Set<string>(),duplicates=new Set<string>(),eligible=new Set<string>();
 for(const group of data){
  if(!validId(group.id))continue;
  if(seen.has(group.id))duplicates.add(group.id);
  seen.add(group.id);if(publicFlag(group.is_private))eligible.add(group.id);
 }
 for(const id of duplicates)eligible.delete(id);
 return eligible;
}
export function selectedCategories(categories:Map<string,PublicDiscussionCategory>,category:string){
 if(!category)return [...categories.keys()];
 if(isCategoryId(category)){
  const id=category.toLowerCase();return categories.has(id)?[id]:[];
 }
 const matches=[...categories.values()].filter(c=>c.slug===category);
 return matches.length===1?[matches[0].id]:[];
}

/** The documented REST filter is category slug, not a UUID selector. */
export function selectedCategorySlugs(categories:Map<string,PublicDiscussionCategory>,slug:string|null){
 if(!slug)return [...categories.keys()];
 const matches=[...categories.values()].filter(row=>row.slug===slug);
 if(matches.length>1)throw Error('Ambiguous public category slug');
 return matches.map(row=>row.id);
}
export function publicCommunityFilter(groups:Set<string>){
 return groups.size?`community_id.is.null,community_id.in.(${[...groups].join(',')})`:'community_id.is.null';
}
export function sameScope(left:ReadonlySet<string>,right:ReadonlySet<string>){
 return left.size===right.size&&[...left].every(value=>right.has(value));
}
