'use client';
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useLocale} from 'next-intl';
import {slugFromCategoryName} from '@/lib/admin-category-tree';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import { useUiText } from '@/hooks/use-ui-text';
import {useStaffWriteGuard} from '@/hooks/use-staff-write-guard';
import { useAuth } from '@/components/providers/auth-provider';
import {memberVerificationReview,sameMemberVerificationReview} from '@/lib/member-verification-review';
import { listMemberDashboardAction,updateMemberAction,createBadgeAction,setBadgeAwardAction } from '@/app/admin/actions';
import { useConfirmAction } from '@/components/layout/confirm-action';
import { ModalSurface } from '@/components/layout/modal-surface';
import { UserAvatar } from '@/components/ui/user-avatar';
import { Users,Search,RefreshCw,Award,CheckCircle2,Plus,ExternalLink } from 'lucide-react';
type Member={id:string;username:string|null;full_name?:string|null;avatar_url?:string|null;role:string|null;account_status?:string|null;created_at?:string;is_verified?:boolean|null;reputation_points?:number|null;xp?:number|null;level?:number|null};
type Badge={id:string;name:string;slug:string;description?:string|null;icon?:string|null};
type AwardRow={user_id:string;badge_id:string;awarded_at?:string|null};
type MemberManagementProps={expectedStaffId:string;readOnly?:boolean};
export function UserManagementView({expectedStaffId,readOnly=false}:MemberManagementProps){
 const {user,loading,readOnly:accountReadOnly}=useAuth(),t=useUiText(),router=useRouter();
 if(loading)return <section className="ef-panel"><p role="status" className="ef-state">{t('Hesap doğrulanıyor…','Checking account…')}</p></section>;
 if(user?.id!==expectedStaffId)return <section className="ef-panel"><p role="status" className="ef-staff-error">{t('Hesap değişti; üye yönetimini yeniden doğrulayın.','Account changed; verify member management again.')}</p><button type="button" className="ef-secondary" onClick={()=>router.refresh()}>{t('Yenile','Refresh')}</button></section>;
 return <VerifiedUserManagementView key={expectedStaffId} expectedStaffId={expectedStaffId} readOnly={readOnly||accountReadOnly}/>;
}
function VerifiedUserManagementView({expectedStaffId,readOnly=false}:MemberManagementProps){
 const t=useUiText(),locale=useLocale();
 const {confirmAction,confirmationDialog}=useConfirmAction();
 const [members,setMembers]=useState<Member[]>([]),[badges,setBadges]=useState<Badge[]>([]),[awards,setAwards]=useState<AwardRow[]>([]),[total,setTotal]=useState<number|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[query,setQuery]=useState(''),[role,setRole]=useState('all'),[verification,setVerification]=useState('all'),[badgeFilter,setBadgeFilter]=useState('all'),[selectedId,setSelectedId]=useState<string|null>(null),[badgeOpen,setBadgeOpen]=useState(false),[busy,setBusy]=useState(false),[badgeForm,setBadgeForm]=useState({name:'',slug:'',description:'',icon:'award'});
 const [loaded,setLoaded]=useState(false),[loadError,setLoadError]=useState(false),[page,setPage]=useState(1),[badgeSlugManual,setBadgeSlugManual]=useState(false),[notice,setNotice]=useState('');
 const seq=useRef(0),actionRef=useRef(false),pageSize=25;
 const ready=loaded&&!loading&&!loadError,{canWrite,invalidate,writableNow}=useStaffWriteGuard(ready,readOnly);
 const hideUnverified=useCallback(()=>{invalidate();setMembers([]);setBadges([]);setAwards([]);setTotal(null);setLoaded(false);setSelectedId(null);setBadgeOpen(false);setBadgeForm({name:'',slug:'',description:'',icon:'award'});setBadgeSlugManual(false);setNotice('');setLoadError(true);},[invalidate]);
 const refresh=useCallback(async()=>{const request=++seq.current;invalidate();setLoading(true);setLoadError(false);try{const r=await listMemberDashboardAction(expectedStaffId);if(request!==seq.current)return;if(!r.ok)throw Error();setMembers(r.members as Member[]);setBadges(r.badges);setAwards(r.awards);setTotal(r.count);setLoaded(true);return r;}catch{if(request===seq.current)hideUnverified()}finally{if(request===seq.current)setLoading(false)}},[hideUnverified,invalidate,expectedStaffId]);
 useEffect(()=>{void refresh();return()=>{seq.current++}},[refresh]);
 const awardsByMember=useMemo(()=>{const m=new Map<string,string[]>();for(const a of awards){const list=m.get(a.user_id)||[];list.push(a.badge_id);m.set(a.user_id,list)}return m},[awards]);
 const badgeIds=(id:string)=>awardsByMember.get(id)||[];
 const selected=members.find(m=>m.id===selectedId);
 const verificationReview=memberVerificationReview(selected);
 const memberLabel=(m:Member)=>m.username?'@'+m.username:t('Kullanıcı adı yok','No username');
 const visible=members.filter(m=>(role==='all'||m.role===role)&&(verification==='all'||(verification==='verified')===Boolean(m.is_verified))&&(badgeFilter==='all'||(badgeFilter==='with')===Boolean(badgeIds(m.id).length))&&[m.username,m.full_name||''].join(' ').toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
 const maxPage=Math.max(1,Math.ceil(visible.length/pageSize)),pageAt=Math.min(page,maxPage),pageRows=visible.slice((pageAt-1)*pageSize,pageAt*pageSize);
 useEffect(()=>{setPage(1)},[query,role,verification,badgeFilter]);
 const statusText=(value:string|null|undefined)=>value==='active'?t('Etkin','Active'):value==='suspended'?t('Askıya alınmış','Suspended'):value==='banned'?t('Yasaklı','Banned'):value==='disabled'?t('Devre dışı','Disabled'):value?t('Diğer durum','Other status')+' ('+value+')':'—';
 const roleText=(value:string|null|undefined)=>value==='admin'?t('Yönetici','Administrator'):value==='moderator'?t('Moderatör','Moderator'):value==='user'?t('Üye','Member'):value?t('Diğer rol','Other role')+' ('+value+')':'—';
 const apply=async(patch:{is_verified:boolean})=>{
  if(!selected||!verificationReview||!writableNow()||busy||actionRef.current)return;
  const observed=verificationReview;
  const next=patch.is_verified?t('doğrulanmış','verified'):t('doğrulanmamış','unverified');
  const identity=selected.username?memberLabel(selected):memberLabel(selected)+' · '+selected.id;
  actionRef.current=true;setNotice('');
  try{
   if(!await confirmAction({title:t('Üye doğrulamasını değiştir','Update member verification'),description:t(`${identity} · ${roleText(observed.role)} · ${statusText(observed.account_status)}. Yeni doğrulama: ${next}.`,`${identity} · ${roleText(observed.role)} · ${statusText(observed.account_status)}. New verification: ${next}.`),actionLabel:t('Değişikliği onayla','Confirm change')}))return;
   if(!writableNow())return;
   setBusy(true);setError('');
   const r=await updateMemberAction(selected.id,patch,expectedStaffId,observed);
   if(!r.ok){
    if(r.error==='FORBIDDEN'){hideUnverified();return;}
    if(r.error==='STATE_CHANGED_OR_UNAVAILABLE'){setError('verification-state');await refresh();return;}
    throw Error();
   }
   const canonical=memberVerificationReview(r.member);
   if(typeof r.changed!=='boolean'||r.member?.id!==selected.id||!canonical||!sameMemberVerificationReview(canonical,{...observed,is_verified:patch.is_verified}))throw Error();
   const latest=await refresh();
   if(!latest)return;
   const current=memberVerificationReview(latest.members.find(m=>m.id===selected.id));
   if(!current||!sameMemberVerificationReview(current,canonical)){setError('verification-state');return;}
   setNotice(r.changed?(patch.is_verified?t('Üye doğrulandı.','Member verified.'):t('Üye doğrulaması kaldırıldı.','Member verification removed.')):t('Doğrulama zaten istenen durumda; değişiklik yapılmadı.','Verification was already in the requested state; no change was made.'));
  }catch{setError('mutation');await refresh()}finally{setBusy(false);actionRef.current=false}
 };
 const toggleBadge=async(id:string,award:boolean)=>{
  if(!selected||!writableNow()||busy||actionRef.current)return;
  actionRef.current=true;setNotice('');
  const badge=badges.find(b=>b.id===id)?.name||'';
  try{
   if(!await confirmAction({title:award?t('Rozet ver','Award badge'):t('Rozeti kaldır','Revoke badge'),description:t(`${memberLabel(selected)} · ${badge}`,`${memberLabel(selected)} · ${badge}`),actionLabel:award?t('Rozet ver','Award badge'):t('Rozeti kaldır','Revoke badge'),destructive:!award}))return;
   if(!writableNow())return;
   setBusy(true);setError('');
   const r=await setBadgeAwardAction(selected.id,id,award,expectedStaffId);
   if(!r.ok){
    if(r.error==='FORBIDDEN'){hideUnverified();return;}
    if(r.error==='STATE_CHANGED_OR_UNAVAILABLE'){setError('badge-state');await refresh();return;}
    throw Error();
   }
   if(typeof r.changed!=='boolean')throw Error();
   const latest=await refresh();
   if(!latest)return;
   // The server receipt verifies the requested operation at its completion.
   // Do not show a success notice that contradicts the refreshed dashboard.
   if(!latest.members.some(m=>m.id===selected.id)||!latest.badges.some(b=>b.id===id)||latest.awards.some(a=>a.user_id===selected.id&&a.badge_id===id)!==award){
    setError('badge-state');return;
   }
   setNotice(r.changed?(award?t('Rozet verildi.','Badge awarded.'):t('Rozet kaldırıldı.','Badge removed.')):(award?t('Rozet zaten verilmiş; değişiklik yapılmadı.','Badge was already awarded; no change was made.'):t('Rozet zaten verilmemiş; değişiklik yapılmadı.','Badge was already absent; no change was made.')));
  }catch{setError('mutation');await refresh()}finally{setBusy(false);actionRef.current=false}
 };

 const addBadge=async(e:React.FormEvent)=>{e.preventDefault();if(!writableNow()||busy||actionRef.current)return;if(badges.some(b=>b.slug.toLowerCase()===badgeForm.slug.toLowerCase())){setError('badge');return}actionRef.current=true;setBusy(true);setError('');try{const r=await createBadgeAction(badgeForm,expectedStaffId);if(!r.ok){if(r.error==='FORBIDDEN'){hideUnverified();return;}throw Error();}setBadgeOpen(false);setBadgeForm({name:'',slug:'',description:'',icon:'award'});setNotice(t('Rozet tanımlandı.','Badge defined.'));await refresh()}catch{setError('badge');await refresh()}finally{setBusy(false);actionRef.current=false}};
 return <div className="space-y-5">
  <section className="ef-panel"><div className="ef-panel-heading"><div><h2 className="flex items-center gap-2"><Users size={21}/>{t('Üyeler, roller ve rozetler','Members, roles and badges')}</h2><p>{t('Doğrulama ve özel rozetleri yönetin. Roller görüntülenir; admin hesabı rol atayamaz.','Manage verification and achievement badges. Roles are visible; admins cannot assign roles.')}</p></div><button className="ef-secondary" onClick={refresh} disabled={loading||busy}><RefreshCw size={16}/>{t('Yenile','Refresh')}</button></div><dl className="ef-stat-grid"><div><dt>{t('Toplam üye','Total members')}</dt><dd>{total??'—'}</dd></div><div><dt>{t('Doğrulanmış (yüklenen)','Verified (loaded)')}</dt><dd>{loaded?members.filter(m=>m.is_verified).length:'—'}</dd></div><div><dt>{t('Rozet tanımı','Badge definitions')}</dt><dd>{loaded?badges.length:'—'}</dd></div><div><dt>{t('Rozetli üye (yüklenen)','Members with badges (loaded)')}</dt><dd>{loaded?awardsByMember.size:'—'}</dd></div></dl></section>
  <section className="ef-panel"><div className="ef-panel-heading"><div><h2 className="flex items-center gap-2"><Award size={20}/>{t('Başarı rozetleri','Achievement badges')}</h2><p>{t('Özel rozet tanımlayın ve doğrulanmış katkılara göre elle verin. Rol yetkisi oluşturmaz.','Create custom badges and award them manually for verified contributions. Badges do not grant permissions.')}</p></div><button className="ef-primary" disabled={!ready||busy} onClick={()=>{setError('');setNotice('');setBadgeSlugManual(false);setBadgeOpen(true)}}><Plus size={17}/>{t('Rozet tanımla','Define badge')}</button></div>{!loaded?<p className="ef-subtle">{loadError?t('Rozetler doğrulanamadı.','Badge records could not be verified.'):t('Rozetler yükleniyor…','Loading badges…')}</p>:badges.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{badges.map(b=><div className="ef-resource-article" key={b.id}><h3>{b.name}</h3><p>{b.description}</p><p>{awards.filter(a=>a.badge_id===b.id).length} {t('üyeye verildi','members awarded')}</p></div>)}</div>:<p className="ef-resource-notice">{t('Henüz özel rozet tanımlanmamış. Öneriler: yararlı yanıt, erişilebilirlik katkısı ve topluluk desteği. Bunlar örneklerdir; hiçbir üyeye otomatik verilmez.','No custom badges are defined yet. Suggestions: helpful answer, accessibility contribution and community support. These are examples; none are awarded automatically.')}</p>}</section>
  <section className="ef-panel"><div className="ef-panel-heading"><h2>{t('Üye listesi','Member list')}</h2><span aria-live="polite">{loaded?visible.length+' / '+members.length:'—'}</span></div><div className="ef-filter-bar"><label className="ef-community-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} className="ef-field" aria-label={t('Üye ara','Search members')} placeholder={t('İsim veya kullanıcı adı','Name or username')}/></label><select value={role} onChange={e=>setRole(e.target.value)} aria-label={t('Rol filtresi','Role filter')} className="ef-field"><option value="all">{t('Tüm roller','All roles')}</option>{['user','moderator','admin'].map(r=><option key={r} value={r}>{roleText(r)}</option>)}</select><select value={verification} onChange={e=>setVerification(e.target.value)} aria-label={t('Doğrulama filtresi','Verification filter')} className="ef-field"><option value="all">{t('Tüm doğrulamalar','All verification')}</option><option value="verified">{t('Doğrulanmış','Verified')}</option><option value="unverified">{t('Doğrulanmamış','Unverified')}</option></select><select value={badgeFilter} onChange={e=>setBadgeFilter(e.target.value)} aria-label={t('Rozet filtresi','Badge filter')} className="ef-field"><option value="all">{t('Tüm rozetler','All badges')}</option><option value="with">{t('Rozetli','With badges')}</option><option value="without">{t('Rozetsiz','Without badges')}</option></select>{(query||role!=='all'||verification!=='all'||badgeFilter!=='all')&&<button className="ef-secondary" type="button" onClick={()=>{setQuery('');setRole('all');setVerification('all');setBadgeFilter('all')}}>{t('Filtreleri temizle','Clear filters')}</button>}</div>
  {notice&&!selected&&<p role="status" className="ef-subtle">{notice}</p>}{!selected&&error==='verification-state'&&<p role="alert">{t('Üye bilgileri değişmiş veya doğrulanamıyor. Güncel durumu inceleyip tekrar karar verin.','Member details changed or are unavailable. Review the refreshed state before trying again.')}</p>}{!selected&&error==='badge-state'&&<p role="alert">{t('Rozet durumu değişmiş veya doğrulanamıyor. Güncel durumu inceleyip tekrar karar verin.','Badge state changed or is unavailable. Review the refreshed state before trying again.')}</p>}{loadError&&<div role="alert" className="ef-staff-error">{t('Üye verileri doğrulanamadı. Liste ve işlemler yeniden doğrulanana kadar gizlendi.','Member records could not be verified. The list and actions are hidden until rechecked.')}<button type="button" className="ef-secondary" onClick={()=>void refresh()}>{t('Tekrar dene','Retry')}</button></div>}{loaded&&total!==null&&total>members.length&&<p className="ef-subtle">{t('Bu liste yüklenen kayıtlarla sınırlıdır.','This list is limited to loaded records.')} {members.length} / {total}</p>}
  {loading&&!loaded?<p role="status" className="ef-state">{t('Üyeler yükleniyor…','Loading members…')}</p>:!loaded?null:pageRows.length?<ul className="ef-feed">{pageRows.map(m=><li className="ef-admin-record" key={m.id}><div className="ef-admin-record-main flex items-center gap-3"><UserAvatar src={m.avatar_url} name={m.full_name} username={m.username} size="md"/><div className="min-w-0"><strong className="break-words">{memberLabel(m)} {m.is_verified&&<CheckCircle2 className="inline text-indigo-400" aria-label={t('Doğrulanmış','Verified')} size={16}/>}</strong><p>{roleText(m.role)} · {statusText(m.account_status)} · {badgeIds(m.id).length} {t('özel rozet','custom badges')}</p></div></div><button className="ef-secondary" disabled={!ready||busy} onClick={()=>{setError('');setNotice('');setSelectedId(m.id)}}>{t('Üyeyi yönet','Manage member')}</button></li>)}</ul>:<p className="ef-state">{t('Filtreye uygun üye yok.','No members match the filters.')}</p>}{maxPage>1&&<div className="ef-filter-bar"><button className="ef-secondary" type="button" disabled={pageAt<=1} onClick={()=>setPage(pageAt-1)}>{t('Önceki','Previous')}</button><span role="status">{pageAt} / {maxPage}</span><button className="ef-secondary" type="button" disabled={pageAt>=maxPage} onClick={()=>setPage(pageAt+1)}>{t('Sonraki','Next')}</button></div>}</section>
  <ModalSurface className="ef-admin-modal" open={!!selected} label={t('Üye yönetimi','Member management')} onClose={()=>setSelectedId(null)}>
   {selected&&<div className="ef-admin-form"><h2 className="font-bold text-xl">{memberLabel(selected)}</h2><p>{selected.full_name||'—'}</p><dl className="ef-stat-grid"><div><dt>{t('İtibar','Reputation')}</dt><dd>{selected.reputation_points||0}</dd></div><div><dt>{t('Seviye','Level')}</dt><dd>{selected.level||1}</dd></div></dl><div className="ef-resource-notice"><h3 className="font-bold">{t('Mevcut rol','Current role')}: <span>{roleText(selected.role)}</span></h3><p>{t('Admin hesapları rol atayamaz. Rol yönetimi ancak ayrı, yetkisi doğrulanmış üst yönetici hesabı için açılabilir.','Admin accounts cannot assign roles. Role management may be enabled only for a separately verified higher-authority account.')}</p></div><button className="ef-secondary" aria-pressed={verificationReview?Boolean(verificationReview.is_verified):undefined} disabled={!canWrite||busy||!verificationReview} onClick={()=>apply({is_verified:!selected.is_verified})}>{selected.is_verified?t('Doğrulamayı kaldır','Remove verification'):t('Doğrula','Verify member')}</button>{!verificationReview&&<p role="status" className="ef-subtle">{t('Üye doğrulama bilgileri eksik. Güncel listeyi yeniden yükleyin.','Member verification details are incomplete. Reload the current list.')}</p>}
   <p><strong>{t('Hesap durumu','Account status')}:</strong> {statusText(selected.account_status)}</p><p className="text-sm text-fg-4">{t('Hesap kısıtlama işlemleri için tüm oturum ve veri politikalarının ayrıca doğrulanması gerekir.','Account restrictions require separate verification of all session and data-access policies.')}</p>
   <h3 className="font-bold">{t('Özel rozetler','Custom badges')}</h3>{badges.length?badges.map(b=><button key={b.id} type="button" className="ef-secondary" aria-pressed={badgeIds(selected.id).includes(b.id)} disabled={!canWrite||busy} onClick={()=>toggleBadge(b.id,!badgeIds(selected.id).includes(b.id))}><Award size={16}/>{b.name} · {badgeIds(selected.id).includes(b.id)?t('Verildi','Awarded'):t('Verilmedi','Not awarded')}</button>):<p>{t('Rozet tanımı yok.','No badge definitions.')}</p>}{notice&&<p role="status" className="ef-subtle">{notice}</p>}{error==='mutation'&&<p role="alert">{t('İşlem sonucu doğrulanamadı. Güncel durumu kontrol edin.','The action result could not be verified. Check the current state.')}</p>}{error==='verification-state'&&<p role="alert">{t('Üye bilgileri değişmiş veya doğrulanamıyor. Güncel durumu inceleyip tekrar karar verin.','Member details changed or are unavailable. Review the refreshed state before trying again.')}</p>}{error==='badge-state'&&<p role="alert">{t('Rozet durumu değişmiş veya doğrulanamıyor. Güncel durumu inceleyip tekrar karar verin.','Badge state changed or is unavailable. Review the refreshed state before trying again.')}</p>}{readOnly&&<p className="ef-preview-note">{t('Önizleme salt okunur: doğrulama ve rozetler değiştirilemez.','Read-only preview: verification and badges cannot change.')}</p>}<div className="flex flex-wrap gap-2"><button className="ef-secondary" onClick={()=>setSelectedId(null)}>{t('Kapat','Close')}</button><Link className="ef-text-link" href={'/profile/'+selected.id}><ExternalLink size={16}/>{t('Profil sayfası','Profile page')}</Link></div></div>}
  </ModalSurface>
  <ModalSurface className="ef-admin-modal" open={badgeOpen} label={t('Rozet tanımla','Define badge')} onClose={()=>setBadgeOpen(false)}><form className="ef-admin-form" onSubmit={addBadge}><h2 className="text-xl font-bold">{t('Yeni başarı rozeti','New achievement badge')}</h2><label>{t('Ad','Name')}<input className="ef-field" value={badgeForm.name} minLength={2} maxLength={80} required onChange={e=>setBadgeForm({...badgeForm,name:e.target.value,slug:badgeSlugManual?badgeForm.slug:slugFromCategoryName(e.target.value).slice(0,80)})}/></label><label>Slug<input className="ef-field" value={badgeForm.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} onChange={e=>{setBadgeSlugManual(true);setBadgeForm({...badgeForm,slug:e.target.value})}}/></label><label>{t('Açıklama','Description')}<textarea className="ef-field" rows={3} value={badgeForm.description} maxLength={300} onChange={e=>setBadgeForm({...badgeForm,description:e.target.value})}/></label><label>{t('Simge','Icon')}<select className="ef-field" value={badgeForm.icon} onChange={e=>setBadgeForm({...badgeForm,icon:e.target.value})}>{['award','heart','star','shield','book'].map(i=><option key={i}>{i}</option>)}</select></label>{error==='badge'&&<p role="alert">{t('Rozet oluşturma sonucu doğrulanamadı. Listeyi kontrol edin.','Badge creation could not be verified. Check the list.')}</p>}{readOnly&&<p className="ef-preview-note">{t('Bu form önizleme sırasında kayıt yapmaz.','This preview form does not save changes.')}</p>}<div className="flex gap-2"><button type="button" className="ef-secondary" onClick={()=>setBadgeOpen(false)}>{t('Kapat','Close')}</button><button type="submit" className="ef-primary" disabled={!canWrite||busy}>{t('Rozet oluştur','Create badge')}</button></div></form></ModalSurface>
  {confirmationDialog}
 </div>;
}
