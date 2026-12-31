'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useLocale} from 'next-intl';
import {useRouter} from 'next/navigation';
import {MessageSquare,Users,Plus} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';
import {useAuth} from '@/components/providers/auth-provider';
import {ResourcePage} from '@/components/layout/resource-page';
import {changeCommunityMembershipAction} from '@/app/communities/actions';
import type {Community} from './community-directory';
import {toast} from 'sonner';

export function CommunityDetail({community,topics,joined,memberCount,preview}:{community:Community;topics:{id:string;title:string;comments_count?:number|null}[];joined:boolean;memberCount:number;preview:boolean}){
 const t=useUiText(),locale=useLocale(),router=useRouter(),{user}=useAuth();
 const [member,setMember]=useState(joined),[busy,setBusy]=useState(false),[count,setCount]=useState(memberCount),[query,setQuery]=useState('');
 const filtered=topics.filter(x=>x.title.toLocaleLowerCase(locale).includes(query.toLocaleLowerCase(locale)));
 const toggle=async()=>{
  if(!user){router.push('/login?returnTo='+encodeURIComponent('/communities/'+community.slug));return;}
  if(preview||busy)return;setBusy(true);
  try{const result=await changeCommunityMembershipAction(community.id,!member);if(result.success){setCount(c=>Math.max(0,c+(member?-1:1)));setMember(!member);}else toast.error(result.error)}catch{toast.error(t('Üyelik güncellenemedi.','Could not update membership.'))}finally{setBusy(false);}
 };
 return <ResourcePage locale={locale} eyebrow={t('Üye topluluğu','Member community')} title={community.name} description={community.description||t('Topluluk açıklaması eklenmemiş.','No community description has been provided.')}>
  <div className="ef-panel ef-filter-bar"><span className="inline-flex gap-2 items-center"><Users size={18}/> {count} {t('üye','members')}</span><div className="ef-resource-actions"><button type="button" className="ef-resource-action" onClick={toggle} disabled={busy||preview} aria-pressed={member}>{member?t('Topluluktan ayrıl','Leave community'):t('Topluluğa katıl','Join community')}</button>{community.category_id&&<Link className="ef-profile-secondary" href={'/discussions/new?category_id='+community.category_id+'&community='+community.id}><Plus size={16}/>{t('Yeni konu','New topic')}</Link>}</div></div>
  {preview&&<p role="note" className="ef-resource-notice">{t('Üyelik değişiklikleri önizlemede kapalıdır.','Membership changes are disabled in preview.')}</p>}
  <section className="ef-panel"><div className="ef-panel-heading"><h2>{t('Topluluk tartışmaları','Community discussions')}</h2><input className="ef-field" type="search" aria-label={t('Konularda ara','Search topics')} value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('Konularda ara','Search topics')}/></div>{filtered.length?<ul className="ef-feed">{filtered.map(x=><li className="ef-profile-topic" key={x.id}><Link className="ef-topic-link" href={'/discussions/'+x.id}>{x.title}</Link><div className="ef-topic-meta"><span><MessageSquare size={14}/> {x.comments_count||0} {t('yanıt','replies')}</span></div></li>)}</ul>:<div className="ef-state">{t('Henüz gösterilecek konu yok.','No topics to show yet.')}</div>}</section>
  <section className="ef-resource-article"><h2>{t('Topluluk ilkeleri','Community guidelines')}</h2><p>{t('Saygılı olun, kişisel bilgileri paylaşmayın ve sağlık veya hukuki iddiaları doğrulanabilir kaynaklarla destekleyin.','Be respectful, avoid sharing personal information and support medical or legal claims with verifiable sources.')}</p><Link className="ef-text-link" href="/terms">{t('Tüm kurallar','All guidelines')}</Link></section>
 </ResourcePage>;
}
