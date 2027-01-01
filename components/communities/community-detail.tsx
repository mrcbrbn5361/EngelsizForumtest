'use client';
import {useEffect,useState,useRef} from 'react';
import Link from 'next/link';
import {useLocale} from 'next-intl';
import {useRouter} from 'next/navigation';
import {MessageSquare,Users,Plus} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';
import {useAuth} from '@/components/providers/auth-provider';
import {ResourcePage} from '@/components/layout/resource-page';
import {changeCommunityMembershipAction} from '@/app/communities/actions';
import type {Community} from './community-directory';

export function CommunityUnavailable(){
 const t=useUiText(),router=useRouter(),locale=useLocale();
 return <ResourcePage locale={locale} title={t('Topluluk şu anda görüntülenemiyor','Community is currently unavailable')} description={t('Topluluk bilgileri alınamadı. Bir süre sonra yeniden deneyin.','Community information could not be loaded. Please try again.')}><section role="alert" className="ef-resource-notice"><p>{t('Yeniden deneyin veya topluluk listesine dönün.','Retry or return to the community list.')}</p><div className="ef-resource-actions"><button type="button" className="ef-secondary" onClick={()=>router.refresh()}>{t('Yeniden dene','Retry')}</button><Link className="ef-secondary" href="/communities">{t('Topluluklara dön','Back to communities')}</Link></div></section></ResourcePage>;
}
export function CommunityDetail({community,topics,joined,memberCount,viewerId,topicsFailed,preview,membershipAvailable}:{community:Community;topics:{id:string;title:string;comments_count?:number|null}[];joined:boolean;memberCount:number|null;viewerId:string|null;topicsFailed:boolean;preview:boolean;membershipAvailable:boolean}){
 const t=useUiText(),locale=useLocale(),router=useRouter(),{user,readOnly,loading}=useAuth();
 const viewer=user?.id||null,match=viewer===viewerId,key=viewer+':'+community.id,keyRef=useRef(key),pending=useRef(false),generation=useRef(0),mounted=useRef(false);keyRef.current=key;
 const [memberState,setMemberState]=useState({key,joined}),[busy,setBusy]=useState(false),[query,setQuery]=useState(''),[feedback,setFeedback]=useState<{type:'error'|'status';text:string}|null>(null);
 const member=match&&(memberState.key===key?memberState.joined:joined),canShowTopics=!loading&&match;
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;generation.current++}},[]);
 useEffect(()=>{generation.current++;setMemberState({key,joined:match&&joined});setBusy(false);pending.current=false;setFeedback(null);setQuery('')},[key,match]);
 useEffect(()=>{if(match)setMemberState({key,joined});},[key,match,joined]);
 const filtered=topics.filter(x=>x.title.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
 const toggle=async()=>{
  if(loading)return;if(!user){router.push('/login?returnTo='+encodeURIComponent('/communities/'+community.slug));return;}
  if(preview||readOnly||busy||pending.current||!match||!membershipAvailable)return;pending.current=true;setBusy(true);setFeedback(null);const current=key,ticket=++generation.current,active=()=>mounted.current&&keyRef.current===current&&generation.current===ticket;
  try{const result=await changeCommunityMembershipAction(community.id,!member,user.id);if(!active())return;if(result.success){setMemberState({key:current,joined:result.joined});setFeedback({type:'status',text:result.changed?(result.joined?t('Topluluğa katıldınız.','You joined the community.'):t('Topluluktan ayrıldınız.','You left the community.')):(result.joined?t('Zaten topluluğun üyesisiniz.','You are already a member.'):t('Topluluğun üyesi değilsiniz.','You are not a member.'))});router.refresh();}else {setFeedback({type:'error',text:result.error==='The group creator cannot leave without transferring ownership.'?t('Topluluğun kurucusu sahipliği devretmeden ayrılamaz.','The group creator cannot leave without transferring ownership.'):t('Üyelik güncellenemedi.','Could not update membership.')});if(result.error!=='The group creator cannot leave without transferring ownership.')router.refresh();}}
  catch{if(active()){setFeedback({type:'error',text:t('Üyelik güncellenemedi.','Could not update membership.')});router.refresh();}}finally{if(active()){pending.current=false;setBusy(false)}}
 };
 return <ResourcePage locale={locale} eyebrow={t('Üye topluluğu','Member community')} title={community.name} description={community.description||t('Topluluk açıklaması eklenmemiş.','No community description has been provided.')}>
  <div className="ef-panel ef-filter-bar"><span className="inline-flex gap-2 items-center"><Users size={18}/> {memberCount===null?t('Üye sayısı alınamadı','Member count unavailable'):memberCount+' '+t('üye',memberCount===1?'member':'members')}</span><div className="ef-resource-actions"><button type="button" className="ef-resource-action" onClick={toggle} disabled={loading||busy||Boolean(user&&(preview||readOnly||!match||!membershipAvailable))} aria-pressed={membershipAvailable&&match?member:undefined}>{user&&!membershipAvailable?t('Üyelik durumu alınamadı','Membership status unavailable'):member?t('Topluluktan ayrıl','Leave community'):t('Topluluğa katıl','Join community')}</button>{community.category_id&&<Link className="ef-profile-secondary" href={'/discussions/new?category_id='+encodeURIComponent(community.category_id)+'&community='+encodeURIComponent(community.id)}><Plus size={16}/>{t('Yeni konu','New topic')}</Link>}</div></div>
  {user&&!membershipAvailable&&<p role="alert" className="ef-resource-notice">{t('Üyelik bilgileri yüklenemedi.','Membership information could not be loaded.')} <button className="ef-secondary" type="button" onClick={()=>router.refresh()}>{t('Yeniden dene','Retry')}</button></p>}
  {feedback&&<p role={feedback.type==='error'?'alert':'status'} className="ef-resource-notice">{feedback.text}</p>}
  {!loading&&!match&&<p role="status" className="ef-resource-notice">{t("Hesap değişti. Üyelik ve tartışmaları yenileyin.","Account changed. Refresh membership and discussions.")} <button className="ef-secondary" type="button" onClick={()=>router.refresh()}>{t("Yenile","Refresh")}</button></p>}
  {(preview||readOnly)&&<p role="note" className="ef-resource-notice">{t('Üyelik değişiklikleri önizlemede kapalıdır.','Membership changes are disabled in preview.')}</p>}
  <section className="ef-panel"><div className="ef-panel-heading"><h2>{t('Topluluk tartışmaları','Community discussions')}</h2><input className="ef-field" type="search" aria-label={t('Konularda ara','Search topics')} value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('Konularda ara','Search topics')} disabled={!canShowTopics||topicsFailed}/></div>{query&&canShowTopics&&<button type="button" className="ef-secondary" onClick={()=>setQuery('')}>{t('Aramayı temizle','Clear search')}</button>}{!canShowTopics?<div className="ef-state" role="status">{loading?t('Erişim doğrulanıyor…','Checking access…'):t('Tartışmaları görmek için yenileyin.','Refresh to display discussions.')}</div>:topicsFailed?<div className="ef-state" role="alert">{t('Konular yüklenemedi.','Topics could not be loaded.')} <button type="button" className="ef-secondary" onClick={()=>router.refresh()}>{t('Yeniden dene','Retry')}</button></div>:filtered.length?<ul className="ef-feed">{filtered.map(x=><li className="ef-profile-topic" key={x.id}><Link className="ef-topic-link" href={'/discussions/'+encodeURIComponent(x.id)}>{x.title}</Link><div className="ef-topic-meta"><span><MessageSquare size={14}/> {x.comments_count||0} {t('yanıt',x.comments_count===1?'reply':'replies')}</span></div></li>)}</ul>:<div className="ef-state">{query?t('Aramanıza uyan konu yok.','No topics match your search.'):t('Henüz gösterilecek konu yok.','No topics to show yet.')}</div>}</section>
  <section className="ef-resource-article"><h2>{t('Topluluk ilkeleri','Community guidelines')}</h2><p>{t('Saygılı olun, kişisel bilgileri paylaşmayın ve sağlık veya hukuki iddiaları doğrulanabilir kaynaklarla destekleyin.','Be respectful, avoid sharing personal information and support medical or legal claims with verifiable sources.')}</p><Link className="ef-text-link" href="/terms">{t('Tüm kurallar','All guidelines')}</Link></section>
 </ResourcePage>;
}
