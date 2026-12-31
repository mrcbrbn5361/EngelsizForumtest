'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Flag, RefreshCw, XCircle } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';
import { listReportsAction, updateReportAction } from '@/app/admin/actions';

interface ReportItem {id:string; topic_id:string|null; comment_id?:string|null; target_type?:string|null; target_id?:string|null; reason:string|null; status:string|null; created_at:string;}
export function ReportQueue({readOnly=false}:{readOnly?:boolean}) {
  const t=useUiText();
  const [rows,setRows]=useState<ReportItem[]>([]);
  const [status,setStatus]=useState<'pending'|'all'>('pending');
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState(false);
  const [pending,setPending]=useState<string|null>(null);
  const refresh=useCallback(async()=>{
    setBusy(true);setError(false);
    try { const result=await listReportsAction();setError(!result.ok);setRows(result.reports as ReportItem[]); }
    catch { setError(true); }
    finally {setBusy(false);}
  },[]);
  useEffect(()=>{void refresh();},[refresh]);
  const update=async (id:string,target:'resolved'|'dismissed')=>{
    if(readOnly)return;setPending(id);
    try {const result=await updateReportAction(id,target);if(!result.ok)setError(true);else await refresh();}
    catch {setError(true);} finally{setPending(null);}
  };
  const visible=rows.filter(r=>status==='all'||r.status==='pending');
  return <section className="ef-panel" aria-labelledby="reports-title">
    <div className="ef-panel-heading"><div><h2 id="reports-title" className="flex items-center gap-2"><Flag size={20} aria-hidden="true"/>{t('Bildirim ve ihbar kuyruğu','Report queue')}</h2><p>{t('En yeni 100 kayıt · bekleyen bildirimleri değerlendir.','Latest 100 records · review pending reports.')}</p></div><button className="ef-secondary" disabled={busy} onClick={()=>void refresh()}><RefreshCw size={16} aria-hidden="true"/>{t('Yenile','Refresh')}</button></div>
    <div className="ef-filters my-3"><button aria-pressed={status==='pending'} onClick={()=>setStatus('pending')}>{t('Bekleyen','Pending')} ({rows.filter(r=>r.status==='pending').length})</button><button aria-pressed={status==='all'} onClick={()=>setStatus('all')}>{t('Tümü','All')}</button></div>
    {busy?<p role="status" className="ef-state">{t('Yükleniyor…','Loading…')}</p>:error?<p role="alert" className="ef-state">{t('Bildirimler yüklenemedi veya işlem tamamlanamadı.','Could not load reports or complete the action.')}</p>:visible.length===0?<p className="ef-state">{t('Bu filtrede kayıt yok.','No reports match this filter.')}</p>:<ul className="ef-feed">{visible.map(r=><li key={r.id} className="flex flex-wrap gap-3 items-center justify-between p-4 border-t border-line"><div className="min-w-0"><strong className="text-fg">{r.reason || t('Açıklama yok','No reason provided')}</strong><p className="text-fg-4 text-sm">{r.status} · <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString()}</time></p>{(r.topic_id||r.target_type==='topic'&&r.target_id)&&<Link href={`/discussions/${r.topic_id||r.target_id}`} className="ef-text-link">{t('Konuya git','Open topic')}</Link>}{r.target_type==='user'&&r.target_id&&<Link href={`/profile/${r.target_id}`} className="ef-text-link">{t('Üye profili','Member profile')}</Link>}{r.target_type==='comment'&&<span className="text-fg-4">{t('Yorum bildirimi','Comment report')}</span>}</div>{r.status==='pending'&&<div className="flex gap-2"><button className="ef-secondary" disabled={readOnly||pending===r.id} onClick={()=>void update(r.id,'resolved')}><CheckCircle2 size={17} aria-hidden="true"/>{t('Çöz','Resolve')}</button><button className="ef-secondary" disabled={readOnly||pending===r.id} onClick={()=>void update(r.id,'dismissed')}><XCircle size={17} aria-hidden="true"/>{t('Reddet','Dismiss')}</button></div>}</li>)}</ul>}
  </section>;
}
