'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useAuth} from '@/components/providers/auth-provider';
import {CheckCircle2,Flag,RefreshCw,XCircle,AlertCircle} from 'lucide-react';
import {useStaffWriteGuard} from '@/hooks/use-staff-write-guard';
import {useUiText} from '@/hooks/use-ui-text';
import {useLocale} from 'next-intl';
import {listReportsAction,updateReportAction} from '@/app/admin/actions';
import {useConfirmAction} from '@/components/layout/confirm-action';
interface ReportItem{id:string;topic_id:string|null;comment_id?:string|null;target_type?:string|null;target_id?:string|null;reason:string|null;status:string|null;created_at:string}
type Filter='pending'|'resolved'|'dismissed'|'all';
type QueueProps={expectedStaffId:string;readOnly?:boolean};
export function ReportQueue({expectedStaffId,readOnly=false}:QueueProps){
 const {user,loading}=useAuth(),t=useUiText(),router=useRouter();
 if(loading)return <section className="ef-panel"><p role="status" className="ef-state">{t('Hesap doğrulanıyor…','Checking account…')}</p></section>;
 if(user?.id!==expectedStaffId)return <section className="ef-panel"><p role="status" className="ef-staff-error">{t('Hesap değişti; ihbar kuyruğunu yeniden doğrulayın.','Account changed; verify the report queue again.')}</p><button type="button" className="ef-secondary" onClick={()=>router.refresh()}>{t('Yenile','Refresh')}</button></section>;
 return <VerifiedReportQueue key={expectedStaffId} expectedStaffId={expectedStaffId} readOnly={readOnly}/>;
}
function VerifiedReportQueue({expectedStaffId,readOnly=false}:QueueProps){
 const t=useUiText(),locale=useLocale(),{confirmAction,confirmationDialog}=useConfirmAction();
 const [rows,setRows]=useState<ReportItem[]>([]),[filter,setFilter]=useState<Filter>('pending'),[loading,setLoading]=useState(true),[loaded,setLoaded]=useState(false),[loadError,setLoadError]=useState(false),[actionError,setActionError]=useState(false),[pending,setPending]=useState<string|null>(null),[notice,setNotice]=useState('');
 const seq=useRef(0),mutating=useRef(false);
 const ready=loaded&&!loading&&!loadError,{canWrite,invalidate,writableNow}=useStaffWriteGuard(ready,readOnly);
 const hideUnverified=useCallback(()=>{invalidate();setRows([]);setLoaded(false);setNotice('');setLoadError(true);},[invalidate]);
 const refresh=useCallback(async()=>{const generation=++seq.current;invalidate();setLoading(true);setLoadError(false);try{const result=await listReportsAction(expectedStaffId);if(generation!==seq.current)return;if(!result.ok||!Array.isArray(result.reports))throw Error();setRows(result.reports as ReportItem[]);setLoaded(true)}catch{if(generation===seq.current)hideUnverified()}finally{if(generation===seq.current)setLoading(false)}},[hideUnverified,invalidate,expectedStaffId]);
 useEffect(()=>{void refresh();return()=>{seq.current++}},[refresh]);
 const statusLabel=(value:string|null)=>value==='pending'?t('Bekliyor','Pending'):value==='resolved'?t('Çözüldü','Resolved'):value==='dismissed'?t('Reddedildi','Dismissed'):t('Bilinmiyor','Unknown');
 const update=async(row:ReportItem,target:'resolved'|'dismissed')=>{
  if(!writableNow()||mutating.current||row.status!=='pending')return;
  mutating.current=true;setActionError(false);setNotice('');
  try{const confirmed=await confirmAction({title:target==='resolved'?t('İhbar çözülsün mü?','Resolve this report?'):t('İhbar reddedilsin mi?','Dismiss this report?'),description:row.reason||t('Bu bildirim için karar kaydedilecektir.','A decision will be recorded for this report.'),actionLabel:target==='resolved'?t('Çöz','Resolve'):t('Reddet','Dismiss'),destructive:target==='dismissed'});if(!confirmed||!writableNow())return;
   setPending(row.id);const result=await updateReportAction(row.id,target,expectedStaffId);if(!result.ok){if(result.error==='FORBIDDEN'){hideUnverified();return;}throw Error();}setRows(prev=>prev.map(r=>r.id===row.id?{...r,status:target}:r));setNotice(target==='resolved'?t('İhbar çözüldü.','Report resolved.'):t('İhbar reddedildi.','Report dismissed.'));await refresh();
  }catch{setActionError(true);await refresh()}finally{setPending(null);mutating.current=false}
 };
 const visible=rows.filter(r=>filter==='all'||r.status===filter),filters:Filter[]=['pending','resolved','dismissed','all'];
 return <section className="ef-panel" aria-labelledby="reports-title">
  <div className="ef-panel-heading"><div><h2 id="reports-title" className="flex items-center gap-2"><Flag size={20} aria-hidden="true"/>{t('Bildirim ve ihbar kuyruğu','Report queue')}</h2><p>{t('En yeni 100 kayıt; bekleyen bildirimleri değerlendir.','Latest 100 records; review pending reports.')}</p></div><button className="ef-secondary" type="button" disabled={loading||!!pending} onClick={()=>void refresh()}><RefreshCw size={16} aria-hidden="true"/>{t('Yenile','Refresh')}</button></div>
  <div className="ef-filter-bar"><div className="ef-filters" aria-label={t('İhbar durumu','Report status')}>{filters.map(f=><button type="button" key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f==='all'?t('Tümü','All'):statusLabel(f)} ({loaded?rows.filter(r=>f==='all'||r.status===f).length:'—'})</button>)}</div><span role="status">{loaded?visible.length+' '+t('kayıt','records'):loadError?t('Kayıtlar doğrulanamadı','Records could not be verified'):t('Kayıtlar yükleniyor','Loading records')}</span></div>
  {loadError&&<div role="alert" className="ef-staff-error"><AlertCircle size={18} aria-hidden="true"/><span>{t('İhbar verileri doğrulanamadı. Liste ve işlemler yeniden doğrulanana kadar gizlendi.','Report records could not be verified. The list and actions are hidden until rechecked.')}</span><button className="ef-secondary" type="button" onClick={()=>void refresh()}>{t('Tekrar dene','Retry')}</button></div>}
  {actionError&&<p role="alert" className="ef-staff-error">{t('İşlem sonucu doğrulanamadı. Güncel kayıt durumunu kontrol edin.','The action result could not be verified. Check the current report status.')}</p>}
  {notice&&<p role="status" className="ef-subtle">{notice}</p>}
  {loading&&!loaded?<p role="status" className="ef-state">{t('Yükleniyor…','Loading…')}</p>:loaded&&!visible.length?<p className="ef-state">{t('Bu filtrede kayıt yok.','No reports match this filter.')}</p>:visible.length>0&&<ul className="ef-feed">{visible.map(row=>{const date=new Date(row.created_at),valid=Number.isFinite(date.getTime()),topicId=row.topic_id||(row.target_type==='topic'?row.target_id:null);return <li key={row.id} className="ef-admin-record"><div className="ef-admin-record-main"><strong>{row.reason||t('Açıklama yok','No reason provided')}</strong><p className="ef-report-state">{statusLabel(row.status)} · {valid?<time dateTime={row.created_at}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(date)}</time>:'—'}</p>{topicId&&<Link href={'/discussions/'+topicId} className="ef-text-link">{t('Konuya git','Open topic')}</Link>}{row.target_type==='user'&&row.target_id&&<Link href={'/profile/'+row.target_id} className="ef-text-link">{t('Üye profili','Member profile')}</Link>}{row.target_type==='comment'&&<p>{t('Yorum bildirimi','Comment report')}</p>}</div>{row.status==='pending'&&<div className="ef-report-actions"><button type="button" className="ef-secondary" disabled={!canWrite||!!pending} onClick={()=>void update(row,'resolved')}><CheckCircle2 size={17} aria-hidden="true"/>{pending===row.id?t('İşleniyor…','Processing…'):t('Çöz','Resolve')}</button><button type="button" className="ef-secondary" disabled={!canWrite||!!pending} onClick={()=>void update(row,'dismissed')}><XCircle size={17} aria-hidden="true"/>{t('Reddet','Dismiss')}</button></div>}</li>})}</ul>}
  {confirmationDialog}
 </section>
}
