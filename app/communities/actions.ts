'use server';

import { createClient } from '@/lib/supabase/server';
import { supabaseServer } from '@/lib/supabase-server';
import { readCommunityMembership } from '@/lib/community-membership';
import { slugify } from '@/lib/utils';
import { v5 as uuidv5 } from 'uuid';
import { publicCategoryIds } from '@/lib/public-category-boundary';
import { revalidatePath } from 'next/cache';

async function activeUser(expectedUserId:string) {
 const viewer=await createClient();
 const {data:{user},error}=await viewer.auth.getUser();
 if(error||!user||user.id!==expectedUserId)return null;
 const {data:profile,error:profileError}=await viewer.from('profiles').select('id,account_status').eq('id',user.id).maybeSingle();
 return !profileError&&profile?.id===user.id&&(profile.account_status===null||profile.account_status==='active')?{user,viewer}:null;
}
const previewError={success:false as const,error:'Önizleme salt okunur / Preview is read-only.'};

const isId=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/** Resume the same verified creation attempt; never compensate with an unverified delete. */
export async function createCommunityAction(input:{name:string;description:string;categoryId:string;expectedUserId:string;requestId:string}){
 if(process.env.VERCEL_ENV==='preview')return previewError;
 const unverified={success:false as const,error:'Could not create the community.'};
 const membershipUnverified={success:false as const,error:'Could not create the community membership.'};
 if(!input||typeof input!=='object'||!isId(input.expectedUserId)||!isId(input.requestId)||!isId(input.categoryId))return unverified;
 const name=typeof input.name==='string'?input.name.trim():'',description=typeof input.description==='string'?input.description.trim():'';
 if(name.length<3||name.length>80||description.length<10||description.length>1000)return {success:false as const,error:'Invalid name or description.'};
 try{
  const account=await activeUser(input.expectedUserId);if(!account)return {success:false as const,error:'Sign in with an active account.'};
  const {user,viewer}=account;
  const {data:categories,error:categoryError}=await viewer.from('categories').select('id,parent_id,is_private');
  if(categoryError||!categories||!publicCategoryIds(categories.map(row=>({...row,is_private:row.is_private===null?false:row.is_private}))).has(input.categoryId))return {success:false as const,error:'Choose a public forum category.'};

  const id=uuidv5(JSON.stringify(['engelsizforum-community-create',user.id,input.requestId.toLowerCase()]),uuidv5.URL);
  const slug=(slugify(name,60)||'topluluk')+'-'+id.replace(/-/g,'');
  const payload={id,name,description,slug,category_id:input.categoryId,creator_id:user.id,is_private:false};
  const readGroup=()=>supabaseServer.from('communities').select('id,name,description,slug,category_id,creator_id,is_private').eq('id',id).maybeSingle();
  const matchesGroup=(row:Record<string,unknown>|null)=>Boolean(row&&Object.entries(payload).every(([key,value])=>row[key]===value));
  let group=await readGroup();
  if(group.error||group.data===undefined)return unverified;
  if(group.data===null){
   await supabaseServer.from('communities').insert(payload);
   group=await readGroup();
  }
  if(group.error||!matchesGroup(group.data))return unverified;

  const readCreator=()=>supabaseServer.from('community_members').select('id,community_id,user_id,role').eq('community_id',id).eq('user_id',user.id).maybeSingle();
  const matchesCreator=(row:Record<string,unknown>|null)=>Boolean(row&&((typeof row.id==='string'&&row.id.length>0)||(typeof row.id==='number'&&Number.isSafeInteger(row.id)))&&row.community_id===id&&row.user_id===user.id&&row.role==='admin');
  let creator=await readCreator();
  if(creator.error||creator.data===undefined)return membershipUnverified;
  if(creator.data===null){
   const latest=await readGroup();
   if(latest.error||!matchesGroup(latest.data))return membershipUnverified;
   await supabaseServer.from('community_members').upsert({community_id:id,user_id:user.id,role:'admin'},{onConflict:'community_id,user_id',ignoreDuplicates:true});
   creator=await readCreator();
  }
  if(creator.error||!matchesCreator(creator.data))return membershipUnverified;
  const confirmed=await readGroup();
  if(confirmed.error||!matchesGroup(confirmed.data))return membershipUnverified;
  revalidatePath('/communities');revalidatePath('/communities/'+slug);
  return {success:true as const,slug};
 }catch{return unverified;}
}

export async function changeCommunityMembershipAction(id:string,join:boolean,expectedUserId:string){
 if(process.env.VERCEL_ENV==='preview')return previewError;
 const unverified={success:false as const,error:'Could not update membership.'};
 if(!isId(id)||!isId(expectedUserId)||typeof join!=='boolean')return unverified;
 try{
  const account=await activeUser(expectedUserId);if(!account)return {success:false as const,error:'Sign in with an active account.'};
  const {user}=account;
  const {data:community,error:communityError}=await supabaseServer.from('communities')
   .select('id,slug,creator_id,is_private').eq('id',id).or('is_private.eq.false,is_private.is.null').maybeSingle();
  if(communityError||community?.id!==id||typeof community.slug!=='string'||!community.slug||
    (community.creator_id!==null&&!isId(community.creator_id))||(community.is_private!==false&&community.is_private!==null))return {success:false as const,error:'Public community not found.'};
  if(!join&&community.creator_id===user.id)return {success:false as const,error:'The group creator cannot leave without transferring ownership.'};

  const current=await readCommunityMembership(supabaseServer,id,user.id);
  if(!current.known)return unverified;
  if(Boolean(current.row)===join)return {success:true as const,joined:join,changed:false};
  const {error}=join?await supabaseServer.from('community_members').upsert({community_id:id,user_id:user.id,role:'member'},{onConflict:'community_id,user_id',ignoreDuplicates:true}):
   await supabaseServer.from('community_members').delete().eq('id',current.row!.id).eq('community_id',id).eq('user_id',user.id);
  if(error)return unverified;
  const confirmed=await readCommunityMembership(supabaseServer,id,user.id);
  if(!confirmed.known||Boolean(confirmed.row)!==join)return unverified;
  revalidatePath('/communities');revalidatePath('/communities/'+community.slug);
  return {success:true as const,joined:join,changed:true};
 }catch{return unverified;}
}
