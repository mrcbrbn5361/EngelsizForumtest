'use client';

import {useState,useEffect,useCallback,useRef} from 'react';
import {ArrowRight,Percent,Car,FileText,Plus,ShieldCheck,RefreshCw,Users} from 'lucide-react';
import Link from 'next/link';
import {useTranslations} from 'next-intl';
import {useIntlLocale} from '@/hooks/use-locale-format';
import {UserAvatar} from '@/components/ui/user-avatar';

export type StaffProfile={id:string;username:string;role:'admin'|'moderator';avatar_url?:string|null};
export type SidebarStats={topics:number|null;comments:number|null;users:number|null;latestUser:string|null;latestUserId:string|null};
const validCount=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
const emptyStats:SidebarStats={topics:null,comments:null,users:null,latestUser:null,latestUserId:null};
export default function ClassicSidebar(){
 const [stats,setStats]=useState<SidebarStats>(emptyStats),[staff,setStaff]=useState<StaffProfile[]>([]),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[teamFailed,setTeamFailed]=useState(false);
 const request=useRef(0),controller=useRef<AbortController|null>(null);
 const loadStats=useCallback(async()=>{
  controller.current?.abort();const pending=new AbortController();controller.current=pending;
  const id=++request.current,active=()=>id===request.current&&!pending.signal.aborted;
  setLoading(true);setFailed(false);setTeamFailed(false);setStats(emptyStats);setStaff([]);
  const read=async(path:string)=>{const response=await fetch(path,{signal:pending.signal,cache:'no-store'});if(!response.ok)throw Error();return response.json();};
  const [counts,directory]=await Promise.allSettled([
   read('/api/forum-home?mode=stats'),read('/api/forum-home?mode=sidebar-directory')
  ]);
  if(!active())return;
  const aggregate=counts.status==='fulfilled'?counts.value.stats:null;
  const data=directory.status==='fulfilled'?directory.value:null;
  const latest=data?.latest;
  const topics=validCount(aggregate?.totalTopics)?aggregate.totalTopics:null;
  const comments=validCount(aggregate?.totalComments)?aggregate.totalComments:null;
  const users=validCount(aggregate?.totalMembers)?aggregate.totalMembers:null;
  const latestKnown=latest&&typeof latest.id==='string'&&typeof latest.username==='string';
  setStats({topics,comments,users,latestUser:latestKnown?latest.username:null,latestUserId:latestKnown?latest.id:null});
  const validTeam=Array.isArray(data?.team)&&data.teamFailed===false;
  setStaff(validTeam?data.team:[]);
  setTeamFailed(!validTeam);
  setFailed(topics===null||comments===null||users===null||!data||data.latestFailed!==false||!validTeam);
  setLoading(false);
 },[]);
 useEffect(()=>{void loadStats();return()=>{request.current++;controller.current?.abort();};},[loadStats]);
 return <ClassicSidebarView stats={stats} staff={staff} loading={loading} failed={failed} teamFailed={teamFailed} onRetry={loadStats}/>;
}
export function ClassicSidebarView({stats,staff,loading,failed,teamFailed,onRetry}:{stats:SidebarStats;staff:StaffProfile[];loading:boolean;failed:boolean;teamFailed:boolean;onRetry:()=>void}){
 const t=useTranslations('forum.sidebar'),locale=useIntlLocale();
 const number=new Intl.NumberFormat(locale);
 const incomplete=[stats.topics,stats.comments,stats.users].some(value=>!validCount(value));
 const unavailable=failed||incomplete||teamFailed;
 const tools=[{href:'/hesaplama/balthazard',label:t('balthazardBot'),Icon:Percent},{href:'/hesaplama/otv',label:t('otvExemption'),Icon:Car},{href:'/hesaplama/erken-emeklilik',label:t('earlyRetirementTable'),Icon:FileText}];
 return <aside className="ef-panel ef-sidebar ef-forum-sidebar w-full" aria-label={t('aria')}>
   <section className="ef-sidebar-section"><Link href="/discussions/new" className="ef-primary w-full"><Plus size={18} aria-hidden="true"/>{t('newTopic')}</Link><p>{t('newTopicHint')}</p></section>
   <section className="ef-sidebar-section" aria-label={t('popularTools')}><h2><FileText size={21} aria-hidden="true"/>{t('popularTools')}</h2>{tools.map(({href,label,Icon})=><Link key={href} href={href} className="ef-sidebar-link"><Icon size={18} aria-hidden="true"/><span>{label}</span><ArrowRight size={16} aria-hidden="true"/></Link>)}</section>
   <section className="ef-sidebar-section" aria-label={t('communityStatus')} aria-busy={loading}>
    <div className="ef-sidebar-title"><h2><Users size={21} aria-hidden="true"/>{t('communityStatus')}</h2>{!loading&&!unavailable&&<span className="ef-sidebar-status"><span aria-hidden="true"/>{t('updated')}</span>}</div>
    <dl className="ef-sidebar-stats">{[[t('topics'),stats.topics],[t('messages'),stats.comments],[t('members'),stats.users]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{validCount(value)?number.format(value):<><span aria-hidden="true">—</span><span className="sr-only">{t(loading?'loading':'unknownCount')}</span></>}</dd></div>)}</dl>
    {loading&&<p role="status">{t('loading')}</p>}{!loading&&unavailable&&<div className="ef-sidebar-retry"><p role="status">{t('unavailable')} {t('lastLoaded')}</p><button className="ef-secondary" type="button" onClick={onRetry}><RefreshCw size={15} aria-hidden="true"/>{t('retry')}</button></div>}
    {stats.latestUser&&stats.latestUserId&&<div className="ef-sidebar-latest"><span>{t('latestMember')}</span><Link className="ef-text-link" href={`/profile/${stats.latestUserId}`}>@{stats.latestUser}</Link></div>}
   </section>
   <section className="ef-sidebar-section" aria-label={t('communityTeam')}>
    <h2><ShieldCheck size={21} aria-hidden="true"/>{t('communityTeam')}</h2><p>{t('teamDescription')}</p>
    {!loading&&teamFailed&&<p role="status">{t('teamUnavailable')}</p>}
    {staff.length&&!teamFailed?<ul className="ef-sidebar-team">{staff.map(member=><li key={member.id}><Link href={`/profile/${member.id}`}><UserAvatar src={member.avatar_url} username={member.username} size="xs" decorative/><span className="ef-sidebar-member"><strong>@{member.username}</strong><span>{member.role==='admin'?t('administrator'):t('moderator')}</span></span><ArrowRight size={15} aria-hidden="true"/></Link></li>)}</ul>:!loading&&!teamFailed?<p>{t('emptyTeam')}</p>:null}
    <Link href="/help" className="ef-secondary w-full">{t('helpLink')}<ArrowRight size={16} aria-hidden="true"/></Link>
   </section>
 </aside>;
}
