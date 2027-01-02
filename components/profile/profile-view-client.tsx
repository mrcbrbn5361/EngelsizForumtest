'use client';
import { useLayoutEffect,useRef,useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { UserAvatar } from '@/components/ui/user-avatar';
import { useAuth } from '@/components/providers/auth-provider';
import {accountProfileForView} from '@/lib/account-profile-view';
import { useUiText } from '@/hooks/use-ui-text';
import { toggleFollowAction } from '@/app/actions';
import { toast } from 'sonner';
import { Calendar, MessageSquare, UserPlus, UserCheck, Settings, ArrowRight, ShieldCheck, Eye, Award, CheckCircle2, Heart, Star, BookOpen } from 'lucide-react';

interface ProfileViewClientProps {
 targetProfile:{id:string;username:string;full_name?:string|null;avatar_url?:string|null;bio?:string|null;role:'admin'|'moderator'|'user';is_verified?:boolean;created_at:string;xp?:number;level?:number};
 stats:{topicCount:number|null;commentCount:number|null};
 recentTopics:{id:string;title:string;created_at:string;comments_count?:number;views_count?:number}[];
 recentTopicsUnavailable?:boolean;
 initialFollowing?:boolean|null;
 viewerId?:string|null;
 membersOnly?:boolean;
 badges?:{name:string;description?:string|null;icon?:string|null}[];
}

export function ProfileViewClient({targetProfile,stats,recentTopics,initialFollowing=false,badges=[],viewerId=null,membersOnly=false,recentTopicsUnavailable=false}:ProfileViewClientProps){
 const t=useUiText(),locale=useLocale(),router=useRouter(),{user,profile:sessionProfile,readOnly,loading}=useAuth();
 const profile=accountProfileForView(user?.id,sessionProfile,loading);
 const currentViewer=user?.id||null,viewerMatches=currentViewer===viewerId;
 const identity=currentViewer+':'+targetProfile.id;
 const boundary=JSON.stringify([currentViewer,targetProfile.id,viewerId,readOnly]);
 const boundaryRef=useRef(boundary),pending=useRef(false),generation=useRef(0);boundaryRef.current=boundary;
 const latestSnapshot=useRef({boundary,following:initialFollowing,revision:0});
 const [state,setState]=useState({identity,following:initialFollowing}),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState('');
 const followStateKnown=initialFollowing!==null;
 const following=viewerMatches&&followStateKnown&&Boolean(state.identity===identity?state.following:initialFollowing);
 useLayoutEffect(()=>{
  const previous=latestSnapshot.current,boundaryChanged=previous.boundary!==boundary;
  if(boundaryChanged||previous.following!==initialFollowing){
   latestSnapshot.current={boundary,following:initialFollowing,revision:previous.revision+1};
  }
  if(boundaryChanged){
   generation.current++;pending.current=false;setBusy(false);
  }
  // A same-viewer profile refresh must not cancel a newer explicit mutation.
  // An acknowledged result is authoritative for that pending intent only.
  if(pending.current)return;
  setState({identity,following:viewerMatches?initialFollowing:false});setFeedback('');
 },[boundary,identity,viewerMatches,initialFollowing]);
 useLayoutEffect(()=>()=>{generation.current++;pending.current=false;},[]);
 const own=user?.id===targetProfile.id;
 const moderator=profile?.role==='admin'||profile?.role==='moderator';
 const label=targetProfile.role==='admin'?t('Yönetici','Administrator'):targetProfile.role==='moderator'?t('Moderatör','Moderator'):t('Üye','Member');
 const formatDate=(value:string)=>{ const date=new Date(value);return Number.isNaN(date.getTime())?'—':new Intl.DateTimeFormat(locale==='en'?'en-GB':'tr-TR',{dateStyle:'medium'}).format(date); };
 const count=(value:number|null)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0?value:<><span aria-hidden="true">—</span><span className="sr-only">{t('Alınamadı','Unavailable')}</span></>;
 const signIn=()=>router.push('/login?returnTo='+encodeURIComponent('/profile/'+targetProfile.id));
 const toggle=async()=>{
  if(!user){signIn();return;}
  if(own||busy||pending.current||readOnly||!viewerMatches||!followStateKnown)return;
  pending.current=true;setBusy(true);setFeedback('');
  const key=identity,expectedBoundary=boundary,ticket=++generation.current,snapshotRevision=latestSnapshot.current.revision;
  const active=()=>boundaryRef.current===expectedBoundary&&generation.current===ticket;
  const retainLatestSnapshotOnFailure=()=>{
   const snapshot=latestSnapshot.current;
   if(snapshot.boundary===expectedBoundary&&snapshot.revision!==snapshotRevision){
    setState({identity:key,following:snapshot.following});
   }
  };
  try{
   const result=await toggleFollowAction(targetProfile.id,user.id,!following);if(!active())return;
   if(!result.success||typeof result.following!=='boolean'){
    retainLatestSnapshotOnFailure();
    setFeedback(t('Takip isteği tamamlanamadı.','Could not update follow status.'));return;
   }
   setState({identity:key,following:result.following});toast.success(result.following?t('Takip ediliyor','Following'):t('Takip bırakıldı','Unfollowed'));router.refresh();
  }catch{if(active()){retainLatestSnapshotOnFailure();setFeedback(t('İşlem tamamlanamadı.','The action could not be completed.'));}}finally{if(active()){pending.current=false;setBusy(false);}}
 };
 if(membersOnly&&(loading||!user||!viewerMatches))return <section className="ef-resource-article"><h1>@{targetProfile.username}</h1>{loading?<p role="status">{t('Üye erişimi doğrulanıyor…','Checking member access…')}</p>:user?<><p role="status">{t('Üye erişimini yeniden doğrulayın.','Verify member access again.')}</p><button type="button" className="ef-secondary" onClick={()=>router.refresh()}>{t('Yenile','Refresh')}</button></>:<><p>{t('Bu üye profilini yalnızca forum üyelerine açtı.','This profile is available to forum members only.')}</p><button type="button" className="ef-primary" onClick={signIn}>{t('Giriş yap','Sign in')}</button></>}</section>;
 return <div className="ef-resource">
  <nav className="ef-resource-breadcrumb" aria-label={t('Sayfa yolu','Breadcrumb')}><Link href="/">{t('Forum','Forum')}</Link><span aria-hidden="true">/</span><span aria-current="page">@{targetProfile.username}</span></nav>
  <section className="ef-profile-hero">
   <div className="ef-profile-identity">
    <UserAvatar src={targetProfile.avatar_url} username={targetProfile.username} name={targetProfile.full_name||targetProfile.username} size="xl"/>
    <div className="min-w-0"><span className="ef-profile-role">{label}{targetProfile.is_verified&&<span className="inline-flex items-center gap-1 ml-2"><CheckCircle2 size={16}/>{t("Doğrulanmış","Verified")}</span>}</span><h1>{targetProfile.full_name||targetProfile.username}</h1><p>@{targetProfile.username}</p><p><Calendar size={15} aria-hidden="true"/> {t('Katılım','Joined')}: {formatDate(targetProfile.created_at)}</p></div>
   </div>
   <div className="ef-profile-actions">
    {own?<><Link className="ef-resource-action" href="/profile"><Settings size={16}/>{t('Profili düzenle','Edit profile')}</Link><Link className="ef-profile-secondary" href="/messages"><MessageSquare size={16}/>{t('Mesajlarım','My messages')}</Link></>:<><button className="ef-resource-action" onClick={()=>user?router.push('/messages?userId='+targetProfile.id):signIn()}><MessageSquare size={16}/>{t('Mesaj gönder','Message')}</button><button className="ef-profile-secondary" aria-pressed={following} disabled={loading||busy||Boolean(user&&(readOnly||!viewerMatches||!followStateKnown))} onClick={toggle}>{following?<UserCheck size={16}/>:<UserPlus size={16}/>} {following?t('Takip ediliyor','Following'):t('Takip et','Follow')}</button></>}
   </div>
  </section>
  {user&&!viewerMatches&&<p role="status" className="ef-resource-notice">{t('Hesap değişti; takip durumunu yenileyin.','Account changed; refresh the follow status.')} <button type="button" className="ef-secondary" onClick={()=>router.refresh()}>{t('Yenile','Refresh')}</button></p>}
  {user&&!own&&viewerMatches&&!followStateKnown&&<p role="status" className="ef-resource-notice">{t('Takip durumu doğrulanamadı.','Follow status could not be verified.')} <button type="button" className="ef-secondary" onClick={()=>router.refresh()}>{t('Yenile','Refresh')}</button></p>}
  {feedback&&<p role="alert" className="ef-resource-notice">{feedback}</p>}
  {user&&readOnly&&!own&&<p className="ef-preview-note">{t("Önizlemede takip durumunu değiştiremezsiniz.","Follow status cannot be changed in preview.")}</p>}
  <div className="ef-profile-grid">
   <aside className="ef-resource-article"><h2>{t('Hakkında','About')}</h2><p>{targetProfile.bio||t('Henüz biyografi eklenmemiş.','No biography has been added yet.')}</p><dl className="ef-stat-grid">
    <div><dt>{t('Konular','Topics')}</dt><dd>{count(stats.topicCount)}</dd></div><div><dt>{t('Yanıtlar','Replies')}</dt><dd>{count(stats.commentCount)}</dd></div><div><dt>{t('Seviye','Level')}</dt><dd>{targetProfile.level||1}</dd></div><div><dt>XP</dt><dd>{targetProfile.xp||0}</dd></div>
   </dl>
   {badges.length>0&&<section className="space-y-2 mb-4"><h3 className="font-bold">{t('Başarı rozetleri','Achievement badges')}</h3><ul className="flex flex-wrap gap-2">{badges.map((b,index)=>{const Icon=b.icon==='heart'?Heart:b.icon==='star'?Star:b.icon==='shield'?ShieldCheck:b.icon==='book'?BookOpen:Award;return <li key={index} className="inline-flex items-center gap-1 text-sm bg-surface-hover border border-line rounded-md px-2 py-1" title={b.description||b.name}><Icon size={16} aria-hidden="true"/>{b.name}</li>})}</ul></section>}
   {moderator&&<div className="ef-resource-notice"><ShieldCheck size={19}/><h3>{t('Moderasyon','Moderation')}</h3><p>{t('Hesap ve içerik işlemlerini yetkili yönetim ekranında yapın.','Review account and content actions in the authorized staff workspace.')}</p><Link className="ef-text-link" href={profile?.role==='admin'?'/admin/users':'/admin/content'}>{t('Yönetimi aç','Open staff workspace')}<ArrowRight size={15}/></Link></div>}
   </aside>
   <section className="ef-panel">
    <div className="ef-panel-heading"><div><h2>{t('Son tartışmalar','Recent discussions')}</h2><p>{t('Herkese açık tartışmalar.','Public discussions.')}</p></div></div>
    {recentTopicsUnavailable?<div className="ef-state" role="alert">{t('Tartışmalar şu anda yüklenemedi.','Discussions are currently unavailable.')} <button type="button" className="ef-secondary" onClick={()=>router.refresh()}>{t('Yeniden dene','Retry')}</button></div>:recentTopics.length?<ul className="ef-feed">{recentTopics.map(topic=><li key={topic.id} className="ef-profile-topic"><Link href={'/discussions/'+topic.id} className="ef-topic-link">{topic.title}</Link><div className="ef-topic-meta"><span>{formatDate(topic.created_at)}</span><span><MessageSquare size={13}/> {topic.comments_count||0} {t('yanıt','replies')}</span><span><Eye size={13}/> {topic.views_count||0} {t('görüntüleme','views')}</span></div></li>)}</ul>:<div className="ef-state">{t('Gösterilecek tartışma yok.','No discussions to show.')}</div>}
   </section>
  </div>
 </div>;
}
