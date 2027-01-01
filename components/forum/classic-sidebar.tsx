'use client';

import {useState,useEffect,useCallback,useRef} from 'react';
import {ArrowRight,Percent,Car,FileText,Plus,ShieldCheck,RefreshCw,Users} from 'lucide-react';
import Link from 'next/link';
import {useTranslations} from 'next-intl';
import {useIntlLocale} from '@/hooks/use-locale-format';
import {supabase,isSupabaseConfigured} from '@/lib/supabase';
import {UserAvatar} from '@/components/ui/user-avatar';

type StaffProfile={id:string;username:string;role:'admin'|'moderator';avatar_url?:string|null};
type Stats={topics:number|null;comments:number|null;users:number|null;latestUser:string|null;latestUserId:string|null};
const validCount=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
const emptyStats:Stats={topics:null,comments:null,users:null,latestUser:null,latestUserId:null};
export default function ClassicSidebar(){
 const t=useTranslations('forum.sidebar'),locale=useIntlLocale();
 const [stats,setStats]=useState<Stats>(emptyStats),[staff,setStaff]=useState<StaffProfile[]>([]),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[teamFailed,setTeamFailed]=useState(false);
 const request=useRef(0);
 const loadStats=useCallback(async()=>{
  const id=++request.current;setLoading(true);setFailed(false);setTeamFailed(false);
  if(!isSupabaseConfigured){setFailed(true);setTeamFailed(true);setLoading(false);return;}
  try{
   const [topics,comments,members,latest,team]=await Promise.all([
    supabase.from('topics').select('id,category:categories!inner(is_private)',{count:'exact',head:true}).or('is_private.eq.false,is_private.is.null',{referencedTable:'category'}),
    supabase.from('comments').select('id',{count:'exact',head:true}),
    supabase.from('profiles').select('id',{count:'exact',head:true}),
    supabase.from('profiles').select('id,username').not('username','is',null).order('created_at',{ascending:false}).limit(1).maybeSingle(),
    supabase.from('profiles').select('id,username,role,avatar_url').in('role',['admin','moderator']).not('username','is',null).order('username',{ascending:true}).limit(8)
   ]);
   if(id!==request.current)return;
   setStats({topics:topics.error?null:topics.count,comments:comments.error?null:comments.count,users:members.error?null:members.count,latestUser:latest.error?null:latest.data?.username||null,latestUserId:latest.error?null:latest.data?.id||null});
   setStaff((Array.isArray(team.data)?team.data:[]).filter(row=>row.role==='admin'||row.role==='moderator') as StaffProfile[]);
   setTeamFailed(Boolean(team.error)||!Array.isArray(team.data));
   if(topics.error||comments.error||members.error||latest.error||team.error)setFailed(true);
  }catch{if(id===request.current){setFailed(true);setTeamFailed(true);}}finally{if(id===request.current)setLoading(false);}
 },[]);
 useEffect(()=>{void loadStats();return()=>{request.current++;};},[loadStats]);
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
    {loading&&<p role="status">{t('loading')}</p>}{!loading&&unavailable&&<div className="ef-sidebar-retry"><p role="status">{t('unavailable')} {t('lastLoaded')}</p><button className="ef-secondary" type="button" onClick={loadStats}><RefreshCw size={15} aria-hidden="true"/>{t('retry')}</button></div>}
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
