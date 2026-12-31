'use server';

import { createClient } from '@/lib/supabase/server';
import { supabaseServer } from '@/lib/supabase-server';
import { generateUniqueSlug } from '@/lib/utils';
import { revalidatePath } from 'next/cache';

async function activeUser() {
 const viewer=await createClient();
 const {data:{user},error}=await viewer.auth.getUser();
 if(error||!user)return null;
 const {data:profile,error:profileError}=await viewer.from('profiles').select('account_status').eq('id',user.id).maybeSingle();
 return !profileError&&profile&&(!profile.account_status||profile.account_status==='active')?user:null;
}
const previewError={success:false as const,error:'Önizleme salt okunur / Preview is read-only.'};

export async function createCommunityAction(input:{name:string;description:string;categoryId:string}){
 if(process.env.VERCEL_ENV==='preview')return previewError;
 const user=await activeUser();if(!user)return {success:false as const,error:'Sign in with an active account.'};
 const name=typeof input.name==='string'?input.name.trim():'',description=typeof input.description==='string'?input.description.trim():'';
 if(name.length<3||name.length>80||description.length<10||description.length>1000)return {success:false as const,error:'Invalid name or description.'};
 const {data:category}=await supabaseServer.from('categories').select('id').eq('id',input.categoryId).or('is_private.eq.false,is_private.is.null').maybeSingle();
 if(!category)return {success:false as const,error:'Choose a public forum category.'};
 const slug=generateUniqueSlug(name);
 const {data,error}=await supabaseServer.from('communities').insert({name,description,slug,category_id:category.id,creator_id:user.id,is_private:false}).select('id,slug').single();
 if(error||!data)return {success:false as const,error:'Could not create the community.'};
 const {error:membershipError}=await supabaseServer.from('community_members').insert({community_id:data.id,user_id:user.id,role:'admin'});
 if(membershipError){
  // Roll back only the group just created by this authenticated request.
  await supabaseServer.from('communities').delete().eq('id',data.id).eq('creator_id',user.id);
  return {success:false as const,error:'Could not create the community membership.'};
 }
 revalidatePath('/communities');
 return {success:true as const,slug:data.slug};
}

export async function changeCommunityMembershipAction(id:string,join:boolean){
 if(process.env.VERCEL_ENV==='preview')return previewError;
 const user=await activeUser();if(!user)return {success:false as const,error:'Sign in with an active account.'};
 const {data:community}=await supabaseServer.from('communities').select('id,slug,creator_id').eq('id',id).or('is_private.eq.false,is_private.is.null').maybeSingle();
 if(!community)return {success:false as const,error:'Public community not found.'};
 if(!join&&community.creator_id===user.id)return {success:false as const,error:'The group creator cannot leave without transferring ownership.'};
 const {error}=join?await supabaseServer.from('community_members').upsert({community_id:id,user_id:user.id,role:'member'},{onConflict:'community_id,user_id',ignoreDuplicates:true}):await supabaseServer.from('community_members').delete().eq('community_id',id).eq('user_id',user.id);
 if(error)return {success:false as const,error:'Could not update membership.'};
 revalidatePath('/communities');revalidatePath('/communities/'+community.slug);
 return {success:true as const};
}
