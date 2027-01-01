'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useUiText } from '@/hooks/use-ui-text';
import Link from 'next/link';
import { Bell, Shield, Cookie, Accessibility, Loader2, LogIn, RefreshCw } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { useAccessibility } from '@/components/providers/accessibility-provider';
import { SwitchRow } from '@/components/ui/switch-row';
import PersonalFeedPreferences from '@/components/personal-feed/preferences';
import {accountProfileForView} from '@/lib/account-profile-view';
import { getPreferencesAction,updateNotificationPreferenceAction,updateProfileVisibilityAction } from '@/app/actions';
import type {VisibilityChange} from '@/lib/privacy-visibility-change';
import type {NotificationToggle} from '@/lib/notification-toggle';
import {parsePreferencesWrite} from '@/lib/preferences-write-boundary';
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_LABELS,
  NOTIFICATION_TYPES,
  type NotificationPrefs,
  type NotificationType,
  type PrivacyPrefs,
  type ProfileVisibility,
} from '@/lib/preferences';
import { COOKIE_CONSENT_CHANGED_EVENT, COOKIE_CONSENT_STORAGE_KEY, readCookieConsent, saveCookieConsent } from '@/lib/cookie-consent';

type Status = { type: 'saving' | 'saved' | 'error'; text: string } | null;

const VISIBILITY_OPTIONS: { id: ProfileVisibility; label: string; desc: string }[] = [
  { id: 'everyone', label: 'Herkes', desc: 'Giriş yapmamış ziyaretçiler dahil herkes profilinizi görebilir.' },
  { id: 'members', label: 'Yalnızca üyeler', desc: 'Ziyaretçiler profil sayfanızda yalnızca kullanıcı adınızı görür; profil bilgileriniz ve profilinizdeki konu listesi gösterilmez. Forum paylaşımlarınızın görünürlüğü ayrı kalır.' },
];

/**
 * Card wrapper with a heading for one group of preferences.
 */
function Section({ id, icon, title, children }: { id: string; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="bg-surface-raised border border-line rounded-md p-5 sm:p-6 space-y-4">
      <h2 id={id} className="flex items-center gap-2.5 text-base font-bold text-fg font-heading">
        <span className="text-indigo-400 light:text-indigo-700" aria-hidden="true">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * /tercihler — notification, privacy and cookie preferences in one place.
 * Every change is saved immediately and announced to screen readers.
 */
export default function PreferencesPage() {
  const t=useUiText();
  const notificationEnglish = {comment:{title:"When someone replies to my topic",desc:"A new reply to a topic you started"},like:{title:"When someone likes my topic",desc:"A new like on a topic you started"},follow:{title:"When someone follows me",desc:"A new follower"},message:{title:"When I get a direct message",desc:"A new private message"}};
  const { user, profile, loading: authLoading, readOnly } = useAuth();
  const personalAccount=accountProfileForView(user?.id,profile,authLoading);
  const { showReadingPresence, readingPresenceAllowed, updateSettings, syncStatus, retrySync } = useAccessibility();
  const [notifications, setNotifications] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [privacy,setPrivacy]=useState<PrivacyPrefs|null>(null),[privacyEditable,setPrivacyEditable]=useState(false);
  const [loadedAccount,setLoadedAccount]=useState<string|null>(null),[loadError,setLoadError]=useState(false),[loadRevision,setLoadRevision]=useState(0),[accountBusy,setAccountBusy]=useState(false);
  const accountRef=useRef(user?.id),saveTicket=useRef(0),busyRef=useRef(false);accountRef.current=user?.id;
  const [cookies, setCookies] = useState({ analytics: false, marketing: false }),[deviceReady,setDeviceReady]=useState(false);
  const [status, setStatus] = useState<Status>(null),[deviceStatus,setDeviceStatus]=useState(''),[readingStatus,setReadingStatus]=useState('');

  useEffect(() => {
    const sync = (event?:Event) => {
      // The consent event also carries the current page's choice when browser
      // storage is unavailable. Do not revert it to the old persisted value.
      const detail=event instanceof CustomEvent?event.detail:null;
      const saved=detail&&typeof detail.analytics==='boolean'&&typeof detail.marketing==='boolean'?detail:readCookieConsent();
      setCookies({analytics:saved?.analytics===true,marketing:saved?.marketing===true});setDeviceReady(true);
    };
    const onStorage=(event:StorageEvent)=>{if(event.key===COOKIE_CONSENT_STORAGE_KEY||event.key===null)sync()};
    sync();
    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT,sync);
    window.addEventListener('storage',onStorage);
    return()=>{window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT,sync);window.removeEventListener('storage',onStorage)};
  }, []);

  useEffect(()=>{
    const account=user?.id;
    setLoadedAccount(null);setPrivacyEditable(false);setLoadError(false);setStatus(null);setAccountBusy(false);busyRef.current=false;saveTicket.current++;
    if(!account)return;
    let cancelled=false;
    void(async()=>{
      try{
        const result=await getPreferencesAction(account);
        if(cancelled||accountRef.current!==account)return;
        if(!result.success){setLoadError(true);return}
        setNotifications(result.notifications);setPrivacy(result.privacy);setPrivacyEditable(result.privacy!==null||result.privacyEditable===true);setLoadedAccount(account);
      }catch{if(!cancelled&&accountRef.current===account)setLoadError(true)}
    })();
    return()=>{cancelled=true};
  },[user?.id,loadRevision]);
  const accountReady=Boolean(user)&&loadedAccount===user?.id&&!loadError;
  const persist=async(input:{notificationChange:NotificationToggle}|{visibilityChange:VisibilityChange},rollback:()=>void)=>{
    const account=user?.id;if(!account||!accountReady||readOnly||busyRef.current)return;
    busyRef.current=true;setAccountBusy(true);const ticket=++saveTicket.current;
    const active=()=>accountRef.current===account&&saveTicket.current===ticket;
    setStatus({type:'saving',text:t('Kaydediliyor…','Saving…')});
    try{
      const result='notificationChange' in input?await updateNotificationPreferenceAction(input.notificationChange,account):await updateProfileVisibilityAction(input.visibilityChange,account);if(!active())return;
      if(!result.success){
        rollback();
        if(result.error==='PREFERENCES_CHANGED'){
          setLoadedAccount(null);setLoadError(true);
          setStatus({type:'error',text:'notificationChange' in input?t('Bildirim tercihleriniz başka bir yerde değişti. Yeniden yükleyip tekrar seçin.','Your notification preferences changed elsewhere. Reload and choose again.'):t('Profil görünürlüğünüz başka bir yerde değişti. Yeniden yükleyip tekrar seçin.','Your profile visibility changed elsewhere. Reload and choose again.')});
        }else if(result.error==='PREFERENCES_UNVERIFIED'||result.error==='SESSION_CHANGED'){
          setLoadedAccount(null);setLoadError(true);
          setStatus({type:'error',text:t('Kayıt doğrulanamadı. Hesap tercihlerinizi yeniden yükleyin.','The save could not be verified. Reload your account preferences.')});
        }else setStatus({type:'error',text:t('Tercih kaydedilemedi. Ekrandaki önceki değer geri yüklendi.','Could not save the preference. The previous displayed value was restored.')});
        return;
      }
      if('notificationChange' in input){
        const canonical='notifications' in result?parsePreferencesWrite({notifications:result.notifications})?.notifications:null;
        if(!canonical||canonical.types[input.notificationChange.type]!==input.notificationChange.value)throw Error('Preference receipt unavailable');
        setNotifications(canonical);
      }else{
        const canonical='privacy' in result?parsePreferencesWrite({privacy:result.privacy})?.privacy:null;
        if(!canonical||canonical.profileVisibility!==input.visibilityChange.value)throw Error('Visibility receipt unavailable');
        setPrivacy(canonical);setPrivacyEditable(true);
      }
      setStatus({type:'saved',text:t('Hesap tercihiniz kaydedildi.','Account preference saved.')});
    }catch{if(active()){rollback();setLoadedAccount(null);setLoadError(true);setStatus({type:'error',text:t('Kayıt doğrulanamadı. Hesap tercihlerinizi yeniden yükleyin.','The save could not be verified. Reload your account preferences.')})}}
    finally{if(active()){busyRef.current=false;setAccountBusy(false)}}
  };
  const toggleNotification=(type:NotificationType,value:boolean)=>{
    if(!accountReady||readOnly||busyRef.current)return;
    const before=notifications,next={types:{...before.types,[type]:value}};setNotifications(next);
    void persist({notificationChange:{type,observed:before.types[type],value}},()=>setNotifications(before));
  };
  const chooseVisibility=(profileVisibility:ProfileVisibility)=>{
    if(!accountReady||readOnly||busyRef.current||!privacyEditable||profileVisibility===privacy?.profileVisibility)return;
    const before=privacy;setPrivacy({profileVisibility});
    void persist({visibilityChange:{observed:before?.profileVisibility??'unknown',value:profileVisibility}},()=>setPrivacy(before));
  };
  const setCookie = (key: 'analytics' | 'marketing', value: boolean) => {
    if(!deviceReady)return;
    const next = { ...cookies, [key]: value };
    setCookies(next);
    const applied=saveCookieConsent(next.analytics,next.marketing);
    const stored=readCookieConsent();
    const persisted=stored?.timestamp===applied.timestamp&&stored.analytics===applied.analytics&&stored.marketing===applied.marketing;
    setDeviceStatus(persisted?t('Çerez tercihi bu tarayıcıda kaydedildi.','Cookie preference saved on this browser.'):t('Tarayıcı depolaması kullanılamıyor. Tercih yalnızca bu sayfa için geçerli.','Browser storage is unavailable. The preference applies only to this page.'));
  };


  return (
    <div className="ef-preferences-workspace max-w-3xl mx-auto w-full min-w-0 py-3 space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-fg font-heading">{t("Tercihler","Preferences")}</h1>
        <p className="text-sm text-fg-3">
          {t("Bildirimlerinizi, gizliliğinizi ve çerezleri buradan yönetin. Hesap ve cihaz tercihleri ayrı saklanır.","Manage notifications, privacy and cookies here. Account and device preferences are saved separately.")}
          {user && <> {t("Kullanıcı adı, biyografi ve fotoğraf için:","For your username, biography and photo:")} <Link href="/profile" className="font-semibold text-indigo-400 light:text-indigo-700 underline">{t("Profil","Profile")}</Link>.</>}
        </p>
      </header>

      <p
        role="status"
        className={`text-sm font-semibold min-h-[1.25rem] ${status?.type==='saved'?'text-emerald-400 light:text-emerald-700':'text-fg-3'}`}
      >{status?.type!=='error'?status?.text:''}</p>
      {status?.type==='error'&&<p role="alert" className="text-sm font-semibold text-rose-400 light:text-rose-700">{status.text}</p>}
      {user&&readOnly&&<p className="ef-preview-note">{t('Önizlemede hesap bildirim ve gizlilik tercihleri değiştirilemez. Cihaz ayarlarını yerel olarak deneyebilirsiniz.','Account notification and privacy preferences are read-only in preview. Device settings can be tested locally.')}</p>}
      {user&&loadError&&<div className="ef-resource-notice" role="alert"><p>{t('Hesap tercihleri alınamadı. Varsayılan değerler gerçek tercihleriniz gibi gösterilmiyor.','Account preferences could not be loaded. Defaults are not shown as your actual settings.')}</p><button type="button" className="ef-secondary mt-2" onClick={()=>setLoadRevision(v=>v+1)}><RefreshCw size={16} aria-hidden="true"/>{t('Tekrar dene','Retry')}</button></div>}

      {!authLoading && !user && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-md border border-line bg-surface-raised text-sm text-fg-3">
          <span>{t("Bildirim ve gizlilik tercihleri için giriş yapın. Çerez tercihlerinizi aşağıdan girişsiz değiştirebilirsiniz.","Sign in for notification and privacy preferences. You can change cookie preferences without an account.")}</span>
          <Link href="/login?returnTo=%2Ftercihler" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">
            <LogIn size={15} aria-hidden="true" /> {t("Giriş yap","Sign in")}
          </Link>
        </div>
      )}

      {user && (
        <Section id="pref-notifications" icon={<Bell size={18} />} title={t("Bildirimler","Notifications")}>
          <p className="text-xs text-fg-4">{t("Hangi durumlarda bildirim zilinize bildirim gelsin?","Choose which activity should trigger notifications.")}</p>
          {!accountReady ? (
            loadError?<p className="ef-subtle">{t('Bildirim tercihleri yüklenemedi.','Notification preferences are unavailable.')}</p>:<Loader2 className="animate-spin text-fg-4" size={18} aria-label={t("Yükleniyor","Loading")} />
          ) : (
            <div className="space-y-2">
              {NOTIFICATION_TYPES.map((type) => (
                <SwitchRow
                  key={type}
                  title={t(NOTIFICATION_LABELS[type].title,notificationEnglish[type].title)}
                  description={t(NOTIFICATION_LABELS[type].desc,notificationEnglish[type].desc)}
                  checked={notifications.types[type]}
                  onChange={(v) => toggleNotification(type, v)}
                  disabled={readOnly||accountBusy}
                />
              ))}
            </div>
          )}
        </Section>
      )}

      {personalAccount&&user&&<PersonalFeedPreferences key={user.id} accountId={user.id}/>} 
      {user && (
        <Section id="pref-privacy" icon={<Shield size={18} />} title={t("Gizlilik","Privacy")}>
          {accountReady?<div className="space-y-2">
            <span id="profile-visibility-label" className="block text-sm font-bold text-fg">{t("Profilimi kimler görebilir?","Who can see my profile?")}</span>
            {privacy===null&&<div role="status" className="ef-resource-notice"><p>{privacyEditable?t('Mevcut profil görünürlüğünüz doğrulanamadı. Herkese açık olduğu varsayılmıyor. Bir görünürlük seçeneğini açıkça seçin.','Your current profile visibility could not be verified. Public visibility is not assumed. Explicitly choose a visibility option.'):t('Profil gizlilik verisi doğrulanamadı; değiştirilmeden korunuyor. Yeniden yükleyebilirsiniz.','Profile privacy data could not be verified; it is preserved unchanged. You can reload it.')}</p>{!privacyEditable&&<button type="button" className="ef-secondary mt-2" onClick={()=>setLoadRevision(v=>v+1)}>{t('Yeniden yükle','Reload')}</button>}</div>}
            <div role="group" aria-labelledby="profile-visibility-label" className="grid gap-2 sm:grid-cols-2">
              {VISIBILITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={privacy?.profileVisibility === opt.id}
                  disabled={readOnly||accountBusy||!privacyEditable}
                  onClick={() => chooseVisibility(opt.id)}
                  className={`text-left p-4 rounded-md border min-h-[44px] cursor-pointer disabled:cursor-not-allowed ${
                    privacy?.profileVisibility === opt.id ? 'ef-pref-selected' : 'border-line bg-surface hover:border-line-strong'
                  }`}
                >
                  <span className="block text-sm font-bold text-fg">{t(opt.label,opt.id==='everyone'?'Everyone':'Members only')}</span>
                  <span className="block text-xs text-fg-4 mt-0.5">{t(opt.desc,opt.id==='everyone'?'Anyone can view your profile, including signed-out visitors.':'Signed-out visitors see only your username on your profile page; your profile details and profile topic list are hidden. Forum post visibility is separate.')}</span>
                </button>
              ))}
            </div>
          </div>:<p role="status" className="ef-subtle">{loadError?t('Gizlilik tercihleri yüklenemedi.','Privacy preferences are unavailable.'):t('Gizlilik tercihleri yükleniyor…','Loading privacy preferences…')}</p>}
          <SwitchRow
            title={t("Okuduğum konularda adımı göster","Show my name in topics I read")}
            description={t("Kapalıysa konuların altındaki 'okuyanlar' listesinde adınız yerine 'gizli üye' yazar.","When off, you appear as a hidden member in the readers list.")}
            checked={showReadingPresence}
            onChange={(v) => {
              updateSettings({ showReadingPresence: v });
              setReadingStatus(readOnly?t("Okuma tercihi yerel olarak değiştirildi.","Reading preference changed locally."):t("Okuma tercihi cihazda güncellendi; hesap eşitleme durumu aşağıda.","Reading preference updated on this device; account sync status is below."));
            }}
          />
          <p role="status" className="ef-subtle">{readingStatus}</p>
          {showReadingPresence&&!readingPresenceAllowed&&<p role="status" className="ef-subtle">{t("Hesap seçiminiz doğrulanana kadar okuma adınız gizli kalır.","Your reader name stays hidden until your account choice is verified.")}</p>}
          <p role="status" className="ef-subtle">{readOnly?t('Bu cihaz · Önizleme','This device · Preview'):syncStatus==='loading'?t('Hesap tercihi yükleniyor…','Loading account preference…'):syncStatus==='saving'?t('Hesapla eşitleniyor…','Syncing to account…'):syncStatus==='synced'?t('Hesapla eşitlendi','Synced to account'):syncStatus==='error'?t('Hesap eşitlemesi başarısız. Cihaz tercihi korunuyor.','Account sync failed. Device preference is retained.'):t('Bu cihaz','This device')}{!readOnly&&syncStatus==='error'&&<button type="button" className="ef-secondary ml-2" onClick={retrySync}>{t('Tekrar eşitle','Retry sync')}</button>}</p>
        </Section>
      )}

      <Section id="pref-cookies" icon={<Cookie size={18} />} title={t("Çerezler","Cookies")}>
        <p className="text-xs text-fg-4">
          {t("Çerez tercihiniz yalnızca bu tarayıcıda saklanır. Ayrıntılar:","Cookie preferences are stored in this browser. Details:")} <Link href="/privacy" className="underline">{t("Gizlilik Politikası","Privacy policy")}</Link>.
        </p>
        <p role="status" className="ef-subtle">{deviceReady?deviceStatus:t('Cihaz tercihleri yükleniyor…','Loading device preferences…')}</p>
        <div className="space-y-2">
          <SwitchRow title={t("Zorunlu çerezler","Essential cookies")} description={t("Oturum açma ve güvenlik için gereklidir; kapatılamaz.","Required for sign-in and security; cannot be disabled.")} checked onChange={() => {}} disabled />
          {deviceReady&&<><SwitchRow title={t("Analitik çerezler","Analytics cookies")} description={t("Hangi sayfaların kullanıldığını anonim olarak ölçmemize yardım eder (Google Analytics).","Help us measure which pages are used (Google Analytics).")} checked={cookies.analytics} onChange={(v) => setCookie('analytics', v)} />
          <SwitchRow title={t("Reklam çerezleri","Advertising cookies")} description={t("Kişiselleştirilmiş reklamlar için kullanılır (Google).","Used for personalised advertising (Google).")} checked={cookies.marketing} onChange={(v) => setCookie('marketing', v)} /></>}
        </div>
      </Section>

      <Section id="pref-accessibility" icon={<Accessibility size={18} />} title={t("Erişilebilirlik ve görünüm","Accessibility and appearance")}>
        <p className="text-sm text-fg-3">
          {t("Tema, yazı boyutu, okuma fontu ve kontrast ayarlarını erişilebilirlik panelinden yönetebilirsiniz.","Manage themes, text size, reading fonts and contrast in the accessibility panel.")}
        </p>
        <Link href="/accessibility-settings" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md border border-line bg-surface-hover hover:bg-surface-active text-fg text-xs font-bold">
          {t("Tüm erişilebilirlik ayarları","All accessibility settings")}
        </Link>
      </Section>
    </div>
  );
}
