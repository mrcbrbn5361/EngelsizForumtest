import type { Metadata } from 'next';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseServer } from '@/lib/supabase-server';
import { notFound } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import Link from 'next/link';
import { ProfileViewClient } from '@/components/profile/profile-view-client';
import { createClient } from '@/lib/supabase/server';
import {readFollowRelationship} from '@/lib/follow-relationship';
import {pageMeta} from '@/lib/site-seo';
import {validId,exactRelation} from '@/lib/public-discussion-discovery';
import {readProfilePublicActivity} from '@/lib/profile-public-activity';

export const dynamic='force-dynamic';
type Visibility='everyone'|'members'|'unknown';
/** Missing keys in a legacy stored object follow the documented default.
 * Explicit malformed/unknown values never widen private profile access. */
function visibility(raw:unknown):Visibility{
 if(raw===null)return 'everyone';
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return 'unknown';
 if(!Object.hasOwn(raw,'profileVisibility'))return 'everyone';
 const value=(raw as {profileVisibility?:unknown}).profileVisibility;
 return value==='everyone'||value==='members'?value:'unknown';
}
function publicProfile(row:any){
 return {id:row.id,username:row.username,full_name:typeof row.full_name==='string'?row.full_name:null,
  avatar_url:typeof row.avatar_url==='string'?row.avatar_url:null,bio:typeof row.bio==='string'?row.bio:null,
  role:row.role==='admin'?'admin' as const:row.role==='moderator'?'moderator' as const:'user' as const,
  is_verified:row.is_verified===true,created_at:typeof row.created_at==='string'?row.created_at:'',xp:typeof row.xp==='number'&&Number.isFinite(row.xp)?row.xp:undefined,level:typeof row.level==='number'&&Number.isFinite(row.level)?row.level:undefined};
}
async function readExactProfile(id:string,detailed:boolean){
 try{
  if(!id)return null;
  const key=validId(id)?'id':'username';
  const fields:string=detailed?'id,username,full_name,avatar_url,bio,role,is_verified,created_at,xp,level,privacy_prefs,is_discoverable':'id,username,full_name,privacy_prefs,is_discoverable';
  const {data,error}=await supabaseServer.from('profiles').select(fields).eq(key,id).maybeSingle();
  const row=data as any;
  if(error||!row||!validId(row.id)||typeof row.username!=='string'||!row.username.trim()||
    (key==='id'?row.id.toLowerCase()!==id.toLowerCase():row.username!==id))return null;
  return row;
 }catch{return null;}
}
async function verifiedViewer(client:SupabaseClient){
 try{
  const {data,error}=await client.auth.getUser();
  return !error&&data.user&&validId(data.user.id)?data.user.id:null;
 }catch{return null;}
}
function membersGate(profile:any,id:string,en:boolean,changed=false){
 return <section aria-labelledby="members-only-title" className="max-w-xl mx-auto my-10 p-6 bg-surface-raised border border-line rounded-md space-y-3 text-center">
  <h1 id="members-only-title" className="text-xl font-bold text-fg font-heading">@{profile.username}</h1>
  <p className="text-sm text-fg-3">{changed?(en?'Verify member access again.':'Üye erişimini yeniden doğrulayın.'):(en?'This member shares their profile with Engelsiz Forum members only.':'Bu üye profilini yalnızca Engelsiz Forum üyelerine açtı.')}</p>
  <Link href={changed?'/profile/'+encodeURIComponent(id):'/login?returnTo='+encodeURIComponent('/profile/'+id)}
   className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold">
   {changed?(en?'Refresh':'Yenile'):(en?'Sign in to view':'Görmek için giriş yapın')}
  </Link>
 </section>;
}
async function publicBadges(profileId:string){
 try{
  const {data,error}=await supabaseServer.from('user_badges').select('user_id,badge_id,badge:badges(id,name,description,icon)').eq('user_id',profileId);
  if(error||!Array.isArray(data))return [];
  const badges=[],seen=new Set<string>();
  for(const row of data as any[]){
   if(row.user_id!==profileId||!validId(row.badge_id)||seen.has(row.badge_id))continue;
   const badge=exactRelation(row.badge,row.badge_id);
   if(!badge||typeof badge.name!=='string')continue;
   seen.add(row.badge_id);badges.push({name:badge.name,description:typeof badge.description==='string'?badge.description:null,icon:typeof badge.icon==='string'?badge.icon:null});
  }
  return badges;
 }catch{return [];}
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata>{
 const {id}=await params,locale=await getLocale(),en=locale==='en';
 const profile=await readExactProfile(id,false);
 if(!profile||visibility(profile.privacy_prefs)!=='everyone'||(profile.is_discoverable!==true&&profile.is_discoverable!==null))
  return pageMeta(locale,en?'Member profile':'Üye profili',en?'Member profile on EngelsizForum.':'EngelsizForum üye profili.','/profile/'+encodeURIComponent(id),{indexable:false});
 return pageMeta(locale,typeof profile.full_name==='string'&&profile.full_name.trim()?profile.full_name:profile.username,en?'Public member profile on EngelsizForum.':'EngelsizForum herkese açık üye profili.','/profile/'+encodeURIComponent(profile.username),{indexable:false});
}

export default async function UserProfilePage({params}:{params:Promise<{id:string}>}){
 const {id}=await params,en=(await getLocale())==='en';
 const profile=await readExactProfile(id,true);
 if(!profile)notFound();
 let viewerClient:SupabaseClient;
 try{viewerClient=await createClient();}catch{notFound();}
 const viewer=await verifiedViewer(viewerClient),initialVisibility=visibility(profile.privacy_prefs);
 if(initialVisibility==='unknown'&&viewer!==profile.id)notFound();
 if(initialVisibility==='members'&&!viewer)return membersGate(profile,id,en);
 const [activity,badges,follow]=await Promise.all([
  readProfilePublicActivity(viewerClient,profile.id),publicBadges(profile.id),
  viewer&&viewer!==profile.id?readFollowRelationship(viewerClient,viewer,profile.id):Promise.resolve(null)
 ]);
 const [finalProfile,finalViewer]=await Promise.all([readExactProfile(id,true),verifiedViewer(viewerClient)]);
 if(!finalProfile||finalProfile.id!==profile.id)notFound();
 const finalVisibility=visibility(finalProfile.privacy_prefs);
 if(finalVisibility==='unknown'&&(!viewer||viewer!==profile.id||finalViewer!==viewer))notFound();
 // A member-only profile requires the same verified viewer at both checks;
 // never serialize protected fields on authentication error or account change.
 if(finalVisibility==='members'&&(!viewer||finalViewer!==viewer))return membersGate(finalProfile,id,en,Boolean(finalViewer));
 if(initialVisibility!=='everyone'&&viewer!==finalViewer)return membersGate(finalProfile,id,en,Boolean(finalViewer));
 const viewerStable=viewer===finalViewer;
 const initialFollowing=viewerStable?(viewer&&viewer!==profile.id?(follow?.known?Boolean(follow.row):null):false):null;
 return <ProfileViewClient viewerId={viewerStable?viewer:null} membersOnly={finalVisibility!=='everyone'} initialFollowing={initialFollowing}
  badges={badges} targetProfile={publicProfile(finalProfile)} stats={activity.stats}
  recentTopics={activity.recentTopics} recentTopicsUnavailable={activity.recentTopicsUnavailable}/>;
}
