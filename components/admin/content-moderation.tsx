'use client';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {MessageSquare,Search,Pin,Lock,Unlock,Trash2,RefreshCw,AlertCircle,ArrowRight} from 'lucide-react';
import {useRouter} from 'next/navigation';
import {useAuth} from '@/components/providers/auth-provider';
import {useConfirmAction} from '@/components/layout/confirm-action';
import {useStaffWriteGuard} from '@/hooks/use-staff-write-guard';
import {useUiText} from '@/hooks/use-ui-text';
import {useLocale} from 'next-intl';
import {deleteTopicAction} from '@/app/actions';
import {updateTopicModerationAction,listTopicModerationAction} from '@/app/admin/actions';
import {categoryLabel} from '@/lib/category-labels';
import {isTopicFlag,topicFlagsKnown} from '@/lib/topic-moderation-state';
type Topic={id:string;title:string;is_pinned?:boolean|null;is_locked?:boolean|null;views_count?:number|null;comments_count?:number|null;created_at:string;author?:{username?:string|null;full_name?:string|null}|null;category?:{name:string;slug?:string|null}|null};
type Filter='all'|'pinned'|'locked'|'open';
type ContentModerationProps={expectedStaffId:string;readOnly?:boolean};
export function ContentModerationView({expectedStaffId,readOnly=false}:ContentModerationProps){
 const {user,loading,readOnly:accountReadOnly}=useAuth(),t=useUiText(),router=useRouter();
 if(loading)return <section className="ef-panel"><p role="status" className="ef-state">{t('Hesap doğrulanıyor…','Checking account…')}</p></section>;
 if(user?.id!==expectedStaffId)return <section className="ef-panel"><p role="status" className="ef-staff-error">{t('Hesap değişti; içerik moderasyonunu yeniden doğrulayın.','Account changed; verify content moderation again.')}</p><button type="button" className="ef-secondary" onClick={()=>router.refresh()}>{t('Yenile','Refresh')}</button></section>;
 return <VerifiedContentModerationView key={expectedStaffId} expectedStaffId={expectedStaffId} readOnly={readOnly||accountReadOnly}/>;
}
function VerifiedContentModerationView({expectedStaffId,readOnly=false}:ContentModerationProps){
 const t=useUiText(),locale=useLocale(),{confirmAction,confirmationDialog}=useConfirmAction();
 const [rows,setRows]=useState<Topic[]>([]),[loading,setLoading]=useState(true),[loaded,setLoaded]=useState(false),[loadError,setLoadError]=useState(false),[actionError,setActionError]=useState(''),[notice,setNotice]=useState(''),[busyId,setBusyId]=useState<string|null>(null),[filter,setFilter]=useState<Filter>('all'),[query,setQuery]=useState(''),[page,setPage]=useState(1);
 const seq=useRef(0),mutating=useRef(false),pageSize=25;
 const ready=loaded&&!loading&&!loadError,{canWrite,invalidate,writableNow}=useStaffWriteGuard(ready,readOnly);
 const hideUnverified=useCallback(()=>{invalidate();setRows([]);setLoaded(false);setNotice('');setLoadError(true);},[invalidate]);
 const refresh=useCallback(async()=>{const generation=++seq.current;invalidate();setLoading(true);setLoadError(false);
 try{const {ok,topics:data}=await listTopicModerationAction(expectedStaffId);
   if(generation!==seq.current)return;if(!ok)throw Error();setRows((data||[]).map(row=>({...row,author:Array.isArray(row.author)?row.author[0]:row.author,category:Array.isArray(row.category)?row.category[0]:row.category})) as Topic[]);setLoaded(true);
 }catch{if(generation===seq.current)hideUnverified()}finally{if(generation===seq.current)setLoading(false)}},[hideUnverified,invalidate,expectedStaffId]);
 useEffect(()=>{void refresh();return()=>{seq.current++}},[refresh]);useEffect(()=>{setPage(1)},[filter,query]);
 const categoryName=(row:Topic)=>row.category?categoryLabel({name:row.category.name,slug:row.category.slug||''},locale).name:t('Genel','General');
 const filtered=rows.filter(row=>(filter==='all'||filter==='pinned'&&row.is_pinned===true||filter==='locked'&&row.is_locked===true||filter==='open'&&isTopicFlag(row.is_locked)&&!row.is_locked)&&[row.title,row.author?.username,row.author?.full_name,categoryName(row)].join(' ').toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
 const maxPage=Math.max(1,Math.ceil(filtered.length/pageSize)),pageAt=Math.min(page,maxPage),visible=filtered.slice((pageAt-1)*pageSize,pageAt*pageSize);
 const change=async(row:Topic,action:'pin'|'lock'|'delete')=>{
  if(!writableNow()||mutating.current||(action!=='delete'&&!topicFlagsKnown(row)))return;
  mutating.current=true;setActionError('');setNotice('');
  try{
   if(action==='delete'&&!await confirmAction({title:t('Konuyu sil','Delete topic'),description:t('“'+row.title+'” kaldırılacak. Bu işlem geri alınamaz.','“'+row.title+'” will be removed. This cannot be undone.'),actionLabel:t('Konuyu sil','Delete topic'),destructive:true}))return;
   if(!writableNow())return;setBusyId(row.id);
   if(action==='delete'){const result=await deleteTopicAction(row.id,expectedStaffId,true);if(!result.success)throw Error();setRows(prev=>prev.filter(r=>r.id!==row.id));setNotice(t('Konu silindi.','Topic deleted.'))}
   else{
    if(!topicFlagsKnown(row))return;
    const patch=action==='pin'?{is_pinned:!row.is_pinned}:{is_locked:!row.is_locked};
    const observed=action==='pin'?{is_pinned:row.is_pinned}:{is_locked:row.is_locked};
    const result=await updateTopicModerationAction(row.id,patch,expectedStaffId,observed);
    if(!result.ok){
     if(result.error==='FORBIDDEN'){hideUnverified();return;}
     if(result.error==='STATE_CHANGED_OR_UNAVAILABLE'){
      setActionError(t('Konu durumu değişmiş veya doğrulanamıyor. Güncel listeyi inceleyip tekrar karar verin.','The topic state changed or is unavailable. Review the refreshed list before trying again.'));
      await refresh();return;
     }
     throw Error();
    }
    if(!result.topic||result.topic.id!==row.id||!topicFlagsKnown(result.topic)||(action==='pin'?result.topic.is_pinned!==patch.is_pinned:result.topic.is_locked!==patch.is_locked))throw Error();
    const canonical=result.topic;
    setRows(prev=>prev.map(r=>r.id===row.id?{...r,is_pinned:canonical.is_pinned,is_locked:canonical.is_locked}:r));
    setNotice(action==='pin'?(canonical.is_pinned?t('Konu sabitlendi.','Topic pinned.'):t('Sabitleme kaldırıldı.','Topic unpinned.')):(canonical.is_locked?t('Konu kilitlendi.','Topic locked.'):t('Konu kilidi açıldı.','Topic unlocked.')))
   }
  }catch{setActionError(t('İşlem tamamlanamadı. Güncel konu durumunu kontrol edin.','Could not verify the action. Check the current topic status.'));await refresh()}finally{setBusyId(null);mutating.current=false}
 };
 const nf=new Intl.NumberFormat(locale);
 return <section className="ef-panel" aria-labelledby="moderation-heading">
  <div className="ef-panel-heading"><div><h2 id="moderation-heading" className="flex gap-2 items-center"><MessageSquare size={20} aria-hidden="true"/>{t('İçerik ve tartışma moderasyonu','Content and discussion moderation')}</h2><p>{t('En yeni 100 konu. Sabitleme, kilitleme ve kaldırma işlemleri.','Latest 100 topics. Pin, lock and remove discussions.')}</p></div><button type="button" className="ef-secondary" disabled={loading||!!busyId} onClick={()=>void refresh()}><RefreshCw size={16} aria-hidden="true"/>{t('Yenile','Refresh')}</button></div>
  <div className="ef-filter-bar"><label className="ef-community-search"><Search size={16} aria-hidden="true"/><input className="ef-field" type="search" aria-label={t('Konu ara','Search topics')} placeholder={t('Başlık, yazar veya kategori','Title, author or category')} value={query} onChange={e=>setQuery(e.target.value)}/></label><select className="ef-field" aria-label={t('Konu durumu','Topic status')} value={filter} onChange={e=>setFilter(e.target.value as Filter)}><option value="all">{t('Tümü','All')}</option><option value="pinned">{t('Sabit','Pinned')}</option><option value="locked">{t('Kilitli','Locked')}</option><option value="open">{t('Açık','Open')}</option></select>{(query||filter!=='all')&&<button className="ef-secondary" type="button" onClick={()=>{setQuery('');setFilter('all')}}>{t('Filtreleri temizle','Clear filters')}</button>}<span role="status">{loaded?filtered.length+' / '+rows.length:'—'}</span></div>
  {loadError&&<div role="alert" className="ef-staff-error"><AlertCircle size={18} aria-hidden="true"/>{t('Konu verileri doğrulanamadı. Liste ve işlemler yeniden doğrulanana kadar gizlendi.','Topic records could not be verified. The list and actions are hidden until rechecked.')}<button className="ef-secondary" type="button" onClick={()=>void refresh()}>{t('Tekrar dene','Try again')}</button></div>}{actionError&&<p role="alert" className="ef-staff-error">{actionError}</p>}{notice&&<p className="ef-subtle" role="status">{notice}</p>}
  {loading&&!loaded?<p role="status" className="ef-state">{t('Konular yükleniyor…','Loading topics…')}</p>:loaded&&!visible.length?<p className="ef-state">{t('Aramaya uygun konu bulunamadı.','No topics match your search.')}</p>:<ul className="ef-feed">{visible.map(row=>{const date=new Date(row.created_at),valid=Number.isFinite(date.getTime());return <li key={row.id} className="ef-admin-record ef-moderation-row"><div className="ef-admin-record-main"><div className="ef-moderation-status">{row.is_pinned===true&&<span><Pin size={14} aria-hidden="true"/>{t('Sabit','Pinned')}</span>}<span>{!isTopicFlag(row.is_locked)?t('Kilit durumu bilinmiyor','Lock status unknown'):row.is_locked===true?<><Lock size={14} aria-hidden="true"/>{t('Kilitli','Locked')}</>:t('Açık','Open')}</span>{!topicFlagsKnown(row)&&<span>{t('Durumu doğrulamak için yenileyin','Refresh to verify status')}</span>}</div><Link href={'/discussions/'+row.id} className="ef-moderation-title">{row.title}</Link><p>{categoryName(row)} · {row.author?.username?'@'+row.author.username:row.author?.full_name||t('Üye','Member')}{valid&&<> · <time dateTime={row.created_at}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(date)}</time></>}</p><p>{row.comments_count==null?'—':nf.format(row.comments_count)} {t('yanıt','replies')} · {row.views_count==null?'—':nf.format(row.views_count)} {t('izlenme','views')}</p></div><div className="ef-admin-record-actions"><button type="button" className="ef-secondary" disabled={!canWrite||!!busyId||!topicFlagsKnown(row)} aria-pressed={isTopicFlag(row.is_pinned)?!!row.is_pinned:undefined} aria-label={t('Sabitleme durumunu değiştir','Change pinned status')+' '+row.title} onClick={()=>void change(row,'pin')}><Pin size={16} aria-hidden="true"/>{row.is_pinned?t('Sabiti kaldır','Unpin'):t('Sabitle','Pin')}</button><button type="button" className="ef-secondary" disabled={!canWrite||!!busyId||!topicFlagsKnown(row)} aria-pressed={isTopicFlag(row.is_locked)?!!row.is_locked:undefined} aria-label={t('Kilit durumunu değiştir','Change locked status')+' '+row.title} onClick={()=>void change(row,'lock')}>{row.is_locked?<Unlock size={16} aria-hidden="true"/>:<Lock size={16} aria-hidden="true"/>}{row.is_locked?t('Kilidi aç','Unlock'):t('Kilitle','Lock')}</button><button type="button" className="ef-secondary" disabled={!canWrite||!!busyId} aria-label={t('Konuyu sil','Delete topic')+': '+row.title} onClick={()=>void change(row,'delete')}><Trash2 size={16} aria-hidden="true"/>{t('Sil','Delete')}</button><Link href={'/discussions/'+row.id} className="ef-text-link">{t('İncele','Review')}<ArrowRight size={15} aria-hidden="true"/></Link></div></li>})}</ul>}
  {maxPage>1&&<div className="ef-filter-bar"><button type="button" className="ef-secondary" disabled={pageAt<=1} onClick={()=>setPage(pageAt-1)}>{t('Önceki','Previous')}</button><span role="status">{pageAt} / {maxPage}</span><button type="button" className="ef-secondary" disabled={pageAt>=maxPage} onClick={()=>setPage(pageAt+1)}>{t('Sonraki','Next')}</button></div>}{confirmationDialog}
 </section>
}
