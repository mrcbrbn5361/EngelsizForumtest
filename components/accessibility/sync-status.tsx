'use client';
import {Cloud,Monitor,RefreshCw,AlertCircle,CheckCircle2} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';
import {useAccessibility} from '@/components/providers/accessibility-provider';
export function AccessibilitySyncStatus(){
 const t=useUiText(),{syncStatus,retrySync}=useAccessibility();
 const text={device:t('Bu cihazda saklanır.','Saved on this device.'),session:t('Tarayıcı depolaması kapalı; yalnızca bu oturumda uygulanır.','Browser storage is disabled; changes apply only to this session.'),loading:t('Hesap tercihleri yükleniyor…','Loading account preferences…'),saving:t('Hesap tercihleri kaydediliyor…','Saving account preferences…'),synced:t('Hesapla eşitlendi.','Synced with your account.'),error:t('Tercihler cihazda uygulanıyor; hesap eşitlemesi tamamlanamadı.','Preferences are applied here, but account sync could not finish.')};
 const Icon=syncStatus==='error'?AlertCircle:syncStatus==='synced'?CheckCircle2:syncStatus==='loading'||syncStatus==='saving'?Cloud:Monitor;
 return <div className="ef-a11y-sync"><p role="status"><Icon size={17} aria-hidden="true"/>{text[syncStatus]}</p>{syncStatus==='error'&&<button type="button" className="ef-secondary" onClick={retrySync}><RefreshCw size={15} aria-hidden="true"/>{t('Eşitlemeyi tekrar dene','Retry sync')}</button>}</div>;
}
