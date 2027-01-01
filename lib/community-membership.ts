import type {SupabaseClient} from '@supabase/supabase-js';
type MembershipState={known:true;row:{id:string|number}|null}|{known:false};

/** Read an exact account/community relation; only a verified null row means not joined. */
export async function readCommunityMembership(db:SupabaseClient,communityId:string,userId:string):Promise<MembershipState>{
 try{
  const {data,error}=await db.from('community_members').select('id,community_id,user_id')
   .eq('community_id',communityId).eq('user_id',userId).maybeSingle();
  if(error)return {known:false};
  if(data===null)return {known:true,row:null};
  if(!data||data.community_id!==communityId||data.user_id!==userId||
    !((typeof data.id==='string'&&data.id.length>0)||(typeof data.id==='number'&&Number.isSafeInteger(data.id))))return {known:false};
  return {known:true,row:{id:data.id}};
 }catch{return {known:false};}
}
