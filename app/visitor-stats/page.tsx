'use client';
import { useEffect,useRef,useState } from 'react';
import { useLocale } from 'next-intl';
import { useAuth } from '@/components/providers/auth-provider';
import { useUiText } from '@/hooks/use-ui-text';
import { ResourcePage,ResourceSection } from '@/components/layout/resource-page';
import { createVisitorPolling,visitorResponseFailure } from '@/lib/visitor-polling';
import { RefreshCw,Maximize2,Volume2,VolumeX,Copy,Check,Activity,Radio } from 'lucide-react';

type Counts={total_visitors:number;active_visitors:number};
export default function VisitorStatsPage(){
 const locale=useLocale(),t=useUiText(),{readOnly:preview}=useAuth();
 const [counts,setCounts]=useState<Counts|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[updated,setUpdated]=useState<Date|null>(null),[voice,setVoice]=useState(false),[heartbeat,setHeartbeat]=useState(false),[deviceLabel,setDeviceLabel]=useState('Kiosk'),[copied,setCopied]=useState(false),[copyFailed,setCopyFailed]=useState(false),[fullscreen,setFullscreen]=useState(false),[fullscreenFailed,setFullscreenFailed]=useState(false),[voiceSupported,setVoiceSupported]=useState(false),[heartbeatFailed,setHeartbeatFailed]=useState(false),[refreshQueued,setRefreshQueued]=useState(false),[voiceFailed,setVoiceFailed]=useState(false);
 const prior=useRef<Counts|null>(null),lastHeartbeatAttempt=useRef(-Infinity),readPoll=useRef<ReturnType<typeof createVisitorPolling>|null>(null),copyTimer=useRef<ReturnType<typeof setTimeout>|null>(null),spoken=useRef<SpeechSynthesisUtterance|null>(null),speechStarted=useRef(false);
 /** Speech synthesis exposes a shared queue, not per-utterance cancellation. */
 const stopAnnouncement=()=>{
  const own=spoken.current,started=speechStarted.current;
  spoken.current=null;speechStarted.current=false;
  if(!own)return;
  own.onstart=own.onend=own.onerror=null;
  try{const engine=window.speechSynthesis;if(started&&engine?.speaking&&!engine.pending)engine.cancel()}catch{}
 };
 useEffect(()=>{
  try{setDeviceLabel(localStorage.getItem('ef_monitor_device_label')||'Kiosk')}catch{}
  setVoiceSupported('speechSynthesis' in window);
  const changed=()=>setFullscreen(Boolean(document.fullscreenElement));
  document.addEventListener('fullscreenchange',changed);changed();
  return()=>{document.removeEventListener('fullscreenchange',changed);if(copyTimer.current)clearTimeout(copyTimer.current);stopAnnouncement()}
 },[]);
 const preference=useRef({voice,locale});
 useEffect(()=>{preference.current={voice,locale}},[voice,locale]);
 useEffect(()=>{
  let alive=true;
  const poll=createVisitorPolling({intervalMs:30000,manualMinMs:10000,maxBackoffMs:240000,
   visible:()=>document.visibilityState==='visible',
   async task(signal){
    if(!alive)return;
    setRefreshQueued(false);setLoading(true);
    try{
     const response=await fetch('/api/visitor-stats',{cache:'no-store',signal});
     if(!response.ok)throw visitorResponseFailure(response);
     const data=await response.json();
     if(!Number.isSafeInteger(data.active_visitors)||!Number.isSafeInteger(data.total_visitors)||data.active_visitors<0||data.total_visitors<0||data.available===false)throw Error('Invalid counts');
     if(!alive)return;
     if(signal.aborted)throw Error('Request timed out');
     const current={total_visitors:data.total_visitors,active_visitors:data.active_visitors};
     const changed=prior.current!==null&&current.active_visitors!==prior.current.active_visitors;
     prior.current=current;setCounts(current);setUpdated(new Date());setFailed(false);
     const {voice,locale}=preference.current;
     if(voice&&document.visibilityState==='visible'&&changed&&'speechSynthesis' in window){
      try{
       const engine=window.speechSynthesis;
       if(engine.speaking||engine.pending||spoken.current)return;
       const utterance=new SpeechSynthesisUtterance(locale==='en'?`Active devices: ${current.active_visitors}`:`Aktif cihaz: ${current.active_visitors}`);
       utterance.lang=locale==='en'?'en-US':'tr-TR';spoken.current=utterance;speechStarted.current=false;
       utterance.onstart=()=>{if(spoken.current===utterance){speechStarted.current=true;setVoiceFailed(false)}};
       const finish=(error:boolean)=>{if(spoken.current===utterance){spoken.current=null;speechStarted.current=false;if(error&&alive)setVoiceFailed(true)}};
       utterance.onend=()=>finish(false);utterance.onerror=()=>finish(true);
       engine.speak(utterance);
      }catch{spoken.current=null;speechStarted.current=false;setVoiceFailed(true)}
     }
    }catch(error){if(alive)setFailed(true);throw error}
    finally{if(alive)setLoading(false)}
   }
  });
  readPoll.current=poll;
  const visibility=()=>poll.visibilityChanged();
  document.addEventListener('visibilitychange',visibility);poll.start();
  return()=>{alive=false;readPoll.current=null;document.removeEventListener('visibilitychange',visibility);poll.stop()}
 },[]);
 // The optional kiosk device heartbeat is independent of read refreshes.
 useEffect(()=>{
  if(!heartbeat||preview||document.documentElement.dataset.preview==='true')return;
  let alive=true;
  const poll=createVisitorPolling({intervalMs:240000,maxBackoffMs:960000,initialDelayMs:Math.max(0,lastHeartbeatAttempt.current+240000-Date.now()),
   visible:()=>document.visibilityState==='visible',
   async task(signal){
    try{
     if(document.documentElement.dataset.preview==='true')return;
     lastHeartbeatAttempt.current=Date.now();
     let device=localStorage.getItem('ef_monitor_device_id');
     if(!device){device=crypto.randomUUID();localStorage.setItem('ef_monitor_device_id',device)}
     const response=await fetch('/api/visitor-stats',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device_id:device}),signal});
     if(!response.ok)throw visitorResponseFailure(response);
     if(alive)setHeartbeatFailed(false);
    }catch(error){if(alive)setHeartbeatFailed(true);throw error}
   }
  });
  const visibility=()=>poll.visibilityChanged();
  document.addEventListener('visibilitychange',visibility);poll.start();
  return()=>{alive=false;document.removeEventListener('visibilitychange',visibility);poll.stop()}
 },[heartbeat,preview]);
 const refresh=()=>{if(readPoll.current?.requestNow())setRefreshQueued(true)};
 const changeLabel=(value:string)=>{setDeviceLabel(value);try{localStorage.setItem('ef_monitor_device_label',value)}catch{}};
 const toggleFullscreen=async()=>{setFullscreenFailed(false);try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{setFullscreenFailed(true)}};
 const endpoint='https://engelsizforum.com/api/visitor-stats';
 const code=`import requests\nimport time\n\nAPI_URL = "${endpoint}"\n\nwhile True:\n    response = requests.get(API_URL, timeout=15)\n    response.raise_for_status()\n    print(response.json())\n    time.sleep(30)`;
 const format=(n:number)=>new Intl.NumberFormat(locale==='en'?'en-GB':'tr-TR').format(n);
 return <ResourcePage locale={locale} eyebrow={t('Platform izleme','Platform monitoring')} title={t('Ziyaretçi istatistikleri','Visitor statistics')} description={t('Gerçek cihaz sayıları, bağlantı durumu ve Raspberry Pi gibi kiosk cihazları için okuma entegrasyonu.','Actual device counts, connection status and a read-only integration for Raspberry Pi and other kiosks.')}>
  <div className="ef-resource-actions ef-panel ef-filter-bar"><span role="status" className="inline-flex items-center gap-2"><Activity size={18}/>{failed?t('Bağlantı sorunu','Connection issue'):loading?t('Güncelleniyor…','Refreshing…'):refreshQueued?t('Yenileme sırada','Refresh queued'):t('Bağlı','Connected')}</span><button type="button" className="ef-profile-secondary" onClick={refresh} disabled={loading||refreshQueued||failed}><RefreshCw size={16}/>{t('Yenile','Refresh')}</button><button type="button" className="ef-profile-secondary" aria-pressed={voice} disabled={!voiceSupported} onClick={()=>{if(voice)stopAnnouncement();setVoiceFailed(false);setVoice(!voice)}}>{voice?<Volume2 size={16}/>:<VolumeX size={16}/>} {t('Sesli anons','Voice announcements')}</button><button type="button" className="ef-profile-secondary" aria-pressed={fullscreen} onClick={toggleFullscreen}><Maximize2 size={16}/>{fullscreen?t('Tam ekrandan çık','Exit fullscreen'):t('Tam ekran','Fullscreen')}</button></div>
  {voice&&voiceFailed&&<p role="status" className="ef-resource-notice">{t('Sesli anons oynatılamadı; cihaz sayıları ayrı olarak güncellenmeye devam ediyor.','Voice announcement could not play; device counts continue to update separately.')}</p>}
  {fullscreenFailed&&<p role="alert" className="ef-resource-notice">{t('Tarayıcı tam ekranı açamadı.','The browser could not open fullscreen.')}</p>}
  <div className="ef-resource-two"><article className="ef-resource-article"><h2>{t('Toplam cihaz','Total devices')}</h2><p className="ef-monitor-value">{counts?format(counts.total_visitors):'—'}</p><p>{t('Kaydı bulunan anonim cihaz kimlikleri.','Recorded anonymous device identifiers.')}</p></article><article className="ef-resource-article"><h2>{t('Son 5 dakikada aktif','Active in the last 5 minutes')}</h2><p className="ef-monitor-value">{counts?format(counts.active_visitors):'—'}</p><p>{t('Yakın zamanda etkinlik bildirimi yapan cihazlar.','Devices that recently reported activity.')}</p></article></div>
  <p role={failed?'alert':'status'} className="ef-resource-notice">{failed?t('Son güncel veri alınamadı. Varsa son başarılı değerler gösteriliyor; otomatik yeniden deneme planlandı.','Could not fetch current data. Last successful values are shown if available; an automatic retry is scheduled.'):updated?t('Son güncelleme: ','Last updated: ')+updated.toLocaleTimeString(locale==='en'?'en-GB':'tr-TR'):t('Veriler bekleniyor.','Waiting for data.')}</p>
  <p className="ef-resource-notice">{t('Veriler görünür sekmede 30 saniyede bir yenilenir; bağlantı hatalarında yeniden deneme aralığı uzar.','Data refreshes every 30 seconds in a visible tab; retries slow down on connection errors.')}</p>
  <ResourceSection title={t('Kiosk ayarları','Kiosk settings')}><div className="ef-resource-article space-y-3"><label className="flex flex-wrap items-center gap-2">{t('Cihaz etiketi','Device label')}<input className="ef-field" maxLength={60} value={deviceLabel} onChange={e=>changeLabel(e.target.value)}/></label><button type="button" className="ef-profile-secondary" role="switch" aria-checked={heartbeat} disabled={preview} onClick={()=>{setHeartbeatFailed(false);setHeartbeat(!heartbeat)}}><Radio size={16}/>{heartbeat?t('Cihaz sinyali açık','Device heartbeat on'):t('Cihaz sinyali kapalı','Device heartbeat off')}</button><p>{preview?t('Önizleme cihaz sinyali göndermez.','The preview never sends a device heartbeat.'):t('Bu seçenek açıkken, görünür sekmede rastgele oluşturulmuş cihaz kimliğiyle 4 dakikada bir etkinlik bildirimi gönderilir.','When enabled, activity is reported every four minutes using a random device identifier while the tab is visible.')}</p>{heartbeatFailed&&heartbeat&&!preview&&<p role="alert">{t('Cihaz sinyali gönderilemedi; mevcut sayılar ayrı olarak okunur.','Could not send the device heartbeat; counts can still be read separately.')}</p>}</div></ResourceSection>
  <ResourceSection title={t('Python ile veri okuma','Read data with Python')}><div className="ef-resource-article"><p>{t('Mevcut istatistikleri değiştirmeden okuyun.','Read current statistics without changing them.')}</p><pre className="ef-monitor-code" tabIndex={0} role="region" aria-label={t('Python örneği','Python example')}>{code}</pre><button type="button" className="ef-profile-secondary" onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopyFailed(false);setCopied(true);if(copyTimer.current)clearTimeout(copyTimer.current);copyTimer.current=setTimeout(()=>setCopied(false),1500)}catch{setCopied(false);setCopyFailed(true)}}}>{copied?<Check size={16}/>:<Copy size={16}/>} {copied?t('Kopyalandı','Copied'):t('Kopyala','Copy')}</button><p role="status">{copyFailed?t('Kopyalanamadı. Kodu seçerek kopyalayabilirsiniz.','Could not copy. Select the code to copy it manually.'):copied?t('Kod panoya kopyalandı.','Code copied to clipboard.'):''}</p></div></ResourceSection>
 </ResourcePage>;
}
