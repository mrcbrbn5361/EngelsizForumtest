'use client';

export const dynamic='force-dynamic';
import React,{useState,useEffect,useRef,useId} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useAuth} from '@/components/providers/auth-provider';
import {updateProfileServerAction} from '@/app/actions';
import {UserAvatar} from '@/components/ui/user-avatar';
import {UserRoleBadge} from '@/components/ui/user-badge';
import {AvatarUploader} from '@/components/profile/avatar-uploader';
import {ChangePasswordCard} from '@/components/profile/change-password-card';
import {useUiText} from '@/hooks/use-ui-text';
import {useConfirmAction} from '@/components/layout/confirm-action';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import {emptyProfileDraft,profileDraftPatch,sameProfileDraft,readProfileReview,displayProfileReview,mergeProfileReview,type ProfileDraft,type ProfileReview} from '@/lib/profile-draft';
import {User,Settings,Save,Loader2,AlertCircle,CheckCircle2,RotateCcw,ExternalLink,MessageSquare,RefreshCw,ShieldCheck} from 'lucide-react';

export default function ProfileManagementPage(){
 const t=useUiText(),router=useRouter(),{user,profile,loading:authLoading,refreshProfile,readOnly}=useAuth();
 const [draft,setDraft]=useState<ProfileDraft>(emptyProfileDraft),[baseline,setBaseline]=useState<ProfileDraft>(emptyProfileDraft),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[refreshing,setRefreshing]=useState(false),[error,setError]=useState<{field?:keyof ProfileDraft;text:string}|null>(null),[success,setSuccess]=useState('');
 const [conflicts,setConflicts]=useState<(keyof ProfileDraft)[]>([]);
 const draftRef=useRef(draft),conflictsRef=useRef(conflicts),rawBaselineRef=useRef<ProfileReview|null>(null);draftRef.current=draft;conflictsRef.current=conflicts;
 const identity=useRef<string|null>(null),baselineRef=useRef<ProfileDraft>(emptyProfileDraft),saving=useRef(false),accountRef=useRef(user?.id),saveGeneration=useRef(0);accountRef.current=user?.id;
 const {confirmAction,confirmationDialog}=useConfirmAction();
 const usernameId=useId(),fullNameId=useId(),bioId=useId(),errorId=useId();
 const accountReady=Boolean(user&&profile&&ready&&profile.id===user.id&&identity.current===user.id);
 const dirty=accountReady&&!sameProfileDraft(draft,baseline);
 useEffect(()=>{saveGeneration.current++;saving.current=false;setBusy(false);setRefreshing(false);setError(null);setSuccess('');setConflicts([]);},[user?.id]);
 useEffect(()=>{
  if(!profile||profile.id!==user?.id){setReady(false);return;}
  const incoming=readProfileReview(profile);if(!incoming){setReady(false);return;}
  const changedAccount=identity.current!==profile.id||!rawBaselineRef.current;
  const next=displayProfileReview(incoming);
  const merged=changedAccount?{draft:next,baseline:next,conflicts:[]}:mergeProfileReview(draftRef.current,rawBaselineRef.current!,incoming,conflictsRef.current);
  rawBaselineRef.current=incoming;baselineRef.current=merged.baseline;draftRef.current=merged.draft;conflictsRef.current=merged.conflicts;
  setDraft(merged.draft);setBaseline(merged.baseline);setConflicts(merged.conflicts);identity.current=profile.id;setReady(true);
 },[user?.id,profile?.id,profile?.username,profile?.full_name,profile?.bio]);
 useEffect(()=>{
  if(!dirty||readOnly)return;
  const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};
  window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);
 },[dirty,readOnly]);
 const change=(key:keyof ProfileDraft,value:string)=>{const next={...draftRef.current,[key]:value};draftRef.current=next;setDraft(next);if(value===baselineRef.current[key])setConflicts(previous=>previous.filter(field=>field!==key));setError(null);setSuccess('');};
 const messages={usernameFormat:t('Kullanıcı adı 3–30 karakter, küçük İngilizce harf, rakam veya alt çizgi olmalı.','Use 3–30 lowercase English letters, numbers or underscores.'),nameLength:t('Ad soyad 70 karakterden uzun olamaz.','Full name may contain up to 70 characters.'),bioLength:t('Biyografi 300 karakterden uzun olamaz.','Biography may contain up to 300 characters.')};
 const save=async(e:React.FormEvent)=>{
  e.preventDefault();if(readOnly||!accountReady||!user||saving.current||conflictsRef.current.length||!rawBaselineRef.current)return;
  setError(null);setSuccess('');const outcome=profileDraftPatch(draft,baseline);
  if(!outcome.ok){setError({field:outcome.field,text:messages[outcome.code as keyof typeof messages]||messages.usernameFormat});return;}
  if(!Object.keys(outcome.patch).length){setDraft(outcome.normalized);return;}
  saving.current=true;setBusy(true);const owner=user.id,generation=++saveGeneration.current;const active=()=>accountRef.current===owner&&saveGeneration.current===generation;
  const fields=Object.keys(outcome.patch) as (keyof ProfileDraft)[];
  const reviewed=Object.fromEntries(fields.map(key=>[key,rawBaselineRef.current![key]])) as Partial<ProfileReview>;
  try{
   const result=await updateProfileServerAction(outcome.patch,owner,reviewed);if(!active())return;
   if(!result.success){
    if(result.error==='PROFILE_STATE_CHANGED'){setError({text:t('Profil başka bir yerde değişmiş olabilir. Taslağınız korunuyor; güncel değerleri inceleyin.','Your profile may have changed elsewhere. Your draft is kept; review the latest values.')});await refreshProfile();return;}
    throw Error();
   }
   // Commit only the acknowledged changed fields; an incoming independent
   // refresh must not be overwritten by the older in-flight draft.
   const raw={...rawBaselineRef.current!},nextDraft={...draftRef.current},resolved=new Set<keyof ProfileDraft>();
   for(const key of fields){const value=outcome.patch[key]??null;if(raw[key]===reviewed[key]||raw[key]===value){raw[key]=value;nextDraft[key]=outcome.normalized[key];resolved.add(key);}}
   rawBaselineRef.current=raw;baselineRef.current=displayProfileReview(raw);draftRef.current=nextDraft;
   setBaseline(baselineRef.current);setDraft(nextDraft);setConflicts(previous=>previous.filter(key=>!resolved.has(key)));
   setSuccess(t('Profil değişiklikleri kaydedildi.','Profile changes saved.'));await refreshProfile();
  }
  catch{if(active())setError({text:t('Profil kaydedilemedi. Değişiklikleriniz korunuyor.','Could not save your profile. Your changes are still here.')});}
  finally{if(active()){saving.current=false;setBusy(false);}}
 };
 const discard=async()=>{if(!dirty||busy||!user)return;const owner=user.id;if(!await confirmAction({title:t('Değişiklikleri geri al?','Discard changes?'),description:t('Son kaydedilen profil bilgileri geri yüklenecek.','Your last saved profile details will be restored.'),actionLabel:t('Değişiklikleri geri al','Discard changes'),destructive:true})||accountRef.current!==owner)return;draftRef.current=baselineRef.current;setDraft(baselineRef.current);setConflicts([]);setError(null);setSuccess('');};
 const go=async(e:React.MouseEvent<HTMLAnchorElement>,href:string)=>{if(!dirty||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!user)return;e.preventDefault();const owner=user.id;if(await confirmAction({title:t('Kaydedilmemiş değişiklikler','Unsaved changes'),description:t('Bu sayfadan ayrılırsanız kaydedilmemiş profil düzenlemeleri kaybolur.','Leaving this page will discard unsaved profile edits.'),actionLabel:t('Sayfadan ayrıl','Leave page'),destructive:true})&&accountRef.current===owner)router.push(href);};
 const refresh=async()=>{if(refreshing||!user)return;const owner=user.id;setRefreshing(true);try{await refreshProfile();}finally{if(accountRef.current===owner)setRefreshing(false);}};
 if(authLoading)return <div className="ef-state" role="status"><Loader2 size={23} className="animate-spin" aria-hidden="true"/>{t('Profil yükleniyor…','Loading your profile…')}</div>;
 if(!user)return <section className="ef-panel max-w-lg mx-auto ef-auth-body space-y-4"><User size={30} aria-hidden="true"/><h1 className="text-2xl font-bold font-heading">{t('Profil ve tercihler','Profile and preferences')}</h1><p className="text-fg-3">{t('Hesabınızı ve tercihlerinizi düzenlemek için giriş yapın.','Sign in to edit your account and preferences.')}</p><Link href="/login?returnTo=%2Fprofile" className="ef-primary">{t('Giriş yap','Sign in')}</Link></section>;
 if(!profile||!accountReady)return <section className="ef-panel max-w-lg mx-auto ef-auth-body space-y-4"><h1 className="text-2xl font-bold">{t('Profil bilgileri','Profile details')}</h1><p role="status">{t('Profil bilgileri şu anda alınamıyor. Tekrar deneyebilirsiniz.','Your profile details are temporarily unavailable. You can retry.')}</p><button className="ef-secondary" type="button" disabled={refreshing} onClick={refresh}><RefreshCw size={17} aria-hidden="true"/>{t('Tekrar dene','Try again')}</button></section>;
 return <div className="ef-discussion-workspace space-y-6">
  <nav aria-label={t('Sayfa yolu','Breadcrumb')} className="ef-breadcrumb"><Link href="/" onClick={e=>go(e,'/')}>{t('Ana sayfa','Home')}</Link><span aria-hidden="true">/</span><span aria-current="page">{t('Profil ve ayarlar','Profile & settings')}</span></nav>
  <section className="ef-profile-hero">
   <div className="ef-profile-identity"><UserAvatar src={profile.avatar_url} username={draft.username} name={draft.fullName||profile.full_name} size="xl" decorative/><div className="min-w-0"><UserRoleBadge role={profile.role}/><h1 className="break-words">{draft.fullName||draft.username||t('Kullanıcı profili','User profile')}</h1><p className="break-all">@{draft.username}</p><p className="break-all">{user.email||''}</p></div></div>
   <div className="ef-profile-actions"><Link href={'/profile/'+user.id} onClick={e=>go(e,'/profile/'+user.id)} className="ef-secondary"><ExternalLink size={17} aria-hidden="true"/>{t('Herkese açık profil','Public profile')}</Link><Link href="/messages" onClick={e=>go(e,'/messages')} className="ef-primary"><MessageSquare size={17} aria-hidden="true"/>{t('Özel mesajlar','Direct messages')}</Link></div>
  </section>
  <div className="ef-forum-layout"><div className="min-w-0 space-y-5">
   <section className="ef-panel" aria-labelledby="profile-details"><div className="ef-panel-heading"><div><h2 id="profile-details">{t('Profil bilgileri','Profile information')}</h2><p>{t('Toplulukta nasıl görüneceğinizi düzenleyin.','Choose how you appear in the community.')}</p></div>{dirty&&<span className="ef-profile-role">{t('Kaydedilmemiş taslak','Unsaved draft')}</span>}</div>
    <form noValidate onSubmit={save} aria-busy={busy} className="ef-topic-compose">
     {readOnly&&<p className="ef-preview-note">{t('Önizlemede profil değişiklikleri kaydedilmez; alanları inceleyebilirsiniz.','Profile changes are not saved in preview; you can inspect the fields.')}</p>}
     {error&&<div id={errorId} role="alert" className="ef-resource-notice flex gap-2"><AlertCircle size={18} aria-hidden="true"/>{error.text}</div>}
     {conflicts.length>0&&<div className="ef-resource-notice space-y-2" role="alert"><p>{t('Düzenlediğiniz alanlar başka bir yerde değişti. Güncel değerleri inceleyin; taslağınızı korumayı seçebilir veya değişiklikleri geri alabilirsiniz.','Fields you edited changed elsewhere. Review the latest values; you can keep your edits or discard them.')}</p><ul>{conflicts.map(key=><li key={key}><strong>{key==='username'?t('Kullanıcı adı','Username'):key==='fullName'?t('Ad soyad','Full name'):t('Biyografi','Biography')}: </strong><span className="break-words">{baseline[key]||t('(boş)','(empty)')}</span></li>)}</ul><button type="button" className="ef-secondary" disabled={readOnly||busy} onClick={()=>{setConflicts([]);setError(null);setSuccess('');}}>{t('Düzenlemelerimi koru','Keep my edits')}</button></div>}
     {success&&<p role="status" className="ef-resource-notice flex gap-2"><CheckCircle2 size={18} aria-hidden="true"/>{success}</p>}
     <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><label htmlFor={usernameId} className="ef-form-label">{t('Kullanıcı adı','Username')}</label><input id={usernameId} className="ef-field w-full" autoComplete="username" required maxLength={30} value={draft.username} onChange={e=>change('username',e.target.value)} aria-invalid={error?.field==='username'||undefined} aria-describedby={error?.field==='username'?errorId:usernameId+'-hint'} disabled={busy}/><p id={usernameId+'-hint'} className="ef-subtle">{messages.usernameFormat}</p></div>
      <div className="space-y-2"><label htmlFor={fullNameId} className="ef-form-label">{t('Ad soyad','Full name')}</label><input id={fullNameId} className="ef-field w-full" autoComplete="name" maxLength={70} value={draft.fullName} onChange={e=>change('fullName',e.target.value)} aria-invalid={error?.field==='fullName'||undefined} aria-describedby={error?.field==='fullName'?errorId:undefined} disabled={busy}/></div>
     </div>
     <div className="space-y-2"><div className="flex flex-wrap justify-between gap-2"><label htmlFor={bioId} className="ef-form-label">{t('Biyografi','Biography')}</label><span className="ef-subtle" id={bioId+'-hint'}>{draft.bio.length}/300</span></div><textarea id={bioId} className="ef-field w-full min-h-[8rem]" value={draft.bio} onChange={e=>change('bio',e.target.value)} maxLength={300} disabled={busy} aria-invalid={error?.field==='bio'||undefined} aria-describedby={error?.field==='bio'?errorId:bioId+'-hint'}/><p className="ef-subtle">{t('Bu bilgiler herkese açık profilinizde görünebilir; hassas kişisel bilgileri paylaşmayın.','These details may appear on your public profile; do not share sensitive personal information.')}</p></div>
     <div className="ef-confirm-actions"><button className="ef-secondary" type="button" disabled={!dirty||busy} onClick={discard}><RotateCcw size={17} aria-hidden="true"/>{t('Değişiklikleri geri al','Discard edits')}</button><button className="ef-primary" type="submit" disabled={readOnly||!dirty||busy||conflicts.length>0}>{busy?<Loader2 size={17} className="animate-spin" aria-hidden="true"/>:<Save size={17} aria-hidden="true"/>}{busy?t('Kaydediliyor…','Saving…'):t('Değişiklikleri kaydet','Save changes')}</button></div>
    </form>
   </section>
   <section className="ef-panel ef-auth-body" aria-label={t('Profil fotoğrafı','Profile picture')}><AvatarUploader key={user.id} userId={user.id} avatarUrl={profile.avatar_url||null} name={profile.full_name} username={profile.username} onChanged={refreshProfile} readOnly={readOnly}/></section>
   <section className="ef-panel"><div className="ef-panel-heading"><div><h2>{t('Tercihler ve erişilebilirlik','Preferences and accessibility')}</h2><p>{t('Bildirim, gizlilik ve erişilebilirlik tercihleri ayrı yönetilir.','Notifications, privacy and accessibility are handled separately.')}</p></div><Link href="/tercihler" onClick={e=>go(e,'/tercihler')} className="ef-secondary"><Settings size={17} aria-hidden="true"/>{t('Tercihlere git','Open preferences')}</Link></div><div className="px-4 pb-4"><Link prefetch={false} href="/tercihler#personal-feed" onClick={e=>go(e,'/tercihler#personal-feed')} className="ef-secondary">{t('Kişisel gündem ve ilgi alanlarım','Personal feed and my interests')}</Link></div></section>
   <ChangePasswordCard key={user.id} user={user} readOnly={readOnly}/>
  </div><div className="min-w-0"><ClassicSidebar/></div></div>{confirmationDialog}
 </div>;
}
