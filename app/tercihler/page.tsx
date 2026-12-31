'use client';

import React, { useEffect, useState } from 'react';
import { useUiText } from '@/hooks/use-ui-text';
import Link from 'next/link';
import { Bell, Shield, Cookie, Accessibility, Loader2, LogIn } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { useAccessibility } from '@/components/providers/accessibility-provider';
import { SwitchRow } from '@/components/ui/switch-row';
import { getPreferencesAction, updatePreferencesAction } from '@/app/actions';
import {
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_PRIVACY_PREFS,
  NOTIFICATION_LABELS,
  NOTIFICATION_TYPES,
  type NotificationPrefs,
  type NotificationType,
  type PrivacyPrefs,
  type ProfileVisibility,
} from '@/lib/preferences';
import { COOKIE_CONSENT_CHANGED_EVENT, readCookieConsent, saveCookieConsent } from '@/lib/cookie-consent';

type Status = { type: 'saving' | 'saved' | 'error'; text: string } | null;

const VISIBILITY_OPTIONS: { id: ProfileVisibility; label: string; desc: string }[] = [
  { id: 'everyone', label: 'Herkes', desc: 'Giriş yapmamış ziyaretçiler dahil herkes profilinizi görebilir.' },
  { id: 'members', label: 'Yalnızca üyeler', desc: 'Ziyaretçiler yalnızca kullanıcı adınızı görür; biyografi, istatistikler ve konularınız gizlenir.' },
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
  const { user, loading: authLoading } = useAuth();
  const { showReadingPresence, updateSettings } = useAccessibility();
  const [notifications, setNotifications] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [privacy, setPrivacy] = useState<PrivacyPrefs>(DEFAULT_PRIVACY_PREFS);
  const [loaded, setLoaded] = useState(false);
  const [cookies, setCookies] = useState({ analytics: false, marketing: false });
  const [status, setStatus] = useState<Status>(null);

  useEffect(() => {
    const sync = () => {
      const saved = readCookieConsent();
      setCookies({ analytics: saved?.analytics ?? false, marketing: saved?.marketing ?? false });
    };
    sync();
    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, sync);
    return () => window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!user) return;
    getPreferencesAction().then((res) => {
      if (res.success) {
        setNotifications(res.notifications);
        setPrivacy(res.privacy);
      }
      setLoaded(true);
    });
  }, [user]);

  const persist = async (input: { notifications?: NotificationPrefs; privacy?: PrivacyPrefs }, rollback: () => void) => {
    setStatus({ type: 'saving', text: t("Kaydediliyor...","Saving…") });
    const res = await updatePreferencesAction(input);
    if (res.success) {
      setStatus({ type: 'saved', text: t("Tercihiniz kaydedildi.","Preference saved.") });
    } else {
      rollback();
      setStatus({ type: 'error', text: res.error || t("Tercih kaydedilemedi.","Could not save the preference.") });
    }
  };

  const toggleNotification = (type: NotificationType, value: boolean) => {
    const before = notifications;
    const next = { types: { ...notifications.types, [type]: value } };
    setNotifications(next);
    persist({ notifications: next }, () => setNotifications(before));
  };

  const chooseVisibility = (profileVisibility: ProfileVisibility) => {
    if (profileVisibility === privacy.profileVisibility) return;
    const before = privacy;
    const next = { ...privacy, profileVisibility };
    setPrivacy(next);
    persist({ privacy: next }, () => setPrivacy(before));
  };

  const setCookie = (key: 'analytics' | 'marketing', value: boolean) => {
    const next = { ...cookies, [key]: value };
    setCookies(next);
    saveCookieConsent(next.analytics, next.marketing);
    setStatus({ type: 'saved', text: t("Çerez tercihiniz kaydedildi.","Cookie preference saved.") });
  };

  const accountReady = Boolean(user) && loaded;

  return (
    <div className="max-w-3xl mx-auto w-full py-6 sm:py-10 px-1 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-fg font-heading">{t("Tercihler","Preferences")}</h1>
        <p className="text-sm text-fg-3">
          {t("Bildirimlerinizi, gizliliğinizi ve çerezleri buradan yönetin. Değişiklikler hemen kaydedilir.","Manage notifications, privacy and cookies here. Changes are saved immediately.")}
          {user && <> {t("Kullanıcı adı, biyografi ve fotoğraf için:","For your username, biography and photo:")} <Link href="/profile" className="font-semibold text-indigo-400 light:text-indigo-700 underline">{t("Profil","Profile")}</Link>.</>}
        </p>
      </header>

      <p
        role={status?.type === 'error' ? 'alert' : 'status'}
        className={`text-sm font-bold min-h-[1.25rem] ${status?.type === 'error' ? 'text-rose-400 light:text-rose-700' : 'text-emerald-400 light:text-emerald-700'}`}
      >
        {status?.text}
      </p>

      {!authLoading && !user && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-md border border-line bg-surface-raised text-sm text-fg-3">
          <span>{t("Bildirim ve gizlilik tercihleri için giriş yapın. Çerez tercihlerinizi aşağıdan girişsiz değiştirebilirsiniz.","Sign in for notification and privacy preferences. You can change cookie preferences without an account.")}</span>
          <Link href="/login?redirect=/tercihler" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">
            <LogIn size={15} aria-hidden="true" /> {t("Giriş yap","Sign in")}
          </Link>
        </div>
      )}

      {user && (
        <Section id="pref-notifications" icon={<Bell size={18} />} title={t("Bildirimler","Notifications")}>
          <p className="text-xs text-fg-4">{t("Hangi durumlarda bildirim zilinize bildirim gelsin?","Choose which activity should trigger notifications.")}</p>
          {!accountReady ? (
            <Loader2 className="animate-spin text-fg-4" size={18} aria-label={t("Yükleniyor","Loading")} />
          ) : (
            <div className="space-y-2">
              {NOTIFICATION_TYPES.map((type) => (
                <SwitchRow
                  key={type}
                  title={t(NOTIFICATION_LABELS[type].title,notificationEnglish[type].title)}
                  description={t(NOTIFICATION_LABELS[type].desc,notificationEnglish[type].desc)}
                  checked={notifications.types[type]}
                  onChange={(v) => toggleNotification(type, v)}
                  disabled={status?.type === 'saving'}
                />
              ))}
            </div>
          )}
        </Section>
      )}

      {user && (
        <Section id="pref-privacy" icon={<Shield size={18} />} title={t("Gizlilik","Privacy")}>
          <div className="space-y-2">
            <span id="profile-visibility-label" className="block text-sm font-bold text-fg">{t("Profilimi kimler görebilir?","Who can see my profile?")}</span>
            <div role="group" aria-labelledby="profile-visibility-label" className="grid gap-2 sm:grid-cols-2">
              {VISIBILITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={privacy.profileVisibility === opt.id}
                  disabled={!accountReady || status?.type === 'saving'}
                  onClick={() => chooseVisibility(opt.id)}
                  className={`text-left p-4 rounded-md border min-h-[44px] cursor-pointer disabled:cursor-not-allowed ${
                    privacy.profileVisibility === opt.id ? 'border-indigo-500 bg-indigo-500/10' : 'border-line bg-surface hover:border-line-strong'
                  }`}
                >
                  <span className="block text-sm font-bold text-fg">{t(opt.label,opt.id==='everyone'?'Everyone':'Members only')}</span>
                  <span className="block text-xs text-fg-4 mt-0.5">{t(opt.desc,opt.id==='everyone'?'Anyone can view your profile, including signed-out visitors.':'Visitors see only your username; your biography, statistics and topics are hidden.')}</span>
                </button>
              ))}
            </div>
          </div>
          <SwitchRow
            title={t("Okuduğum konularda adımı göster","Show my name in topics I read")}
            description={t("Kapalıysa konuların altındaki 'okuyanlar' listesinde adınız yerine 'gizli üye' yazar.","When off, you appear as a hidden member in the readers list.")}
            checked={showReadingPresence}
            onChange={(v) => {
              updateSettings({ showReadingPresence: v });
              setStatus({ type: 'saved', text: t("Tercihiniz kaydedildi.","Preference saved.") });
            }}
          />
        </Section>
      )}

      <Section id="pref-cookies" icon={<Cookie size={18} />} title={t("Çerezler","Cookies")}>
        <p className="text-xs text-fg-4">
          {t("Çerez tercihiniz yalnızca bu tarayıcıda saklanır. Ayrıntılar:","Cookie preferences are stored in this browser. Details:")} <Link href="/privacy" className="underline">{t("Gizlilik Politikası","Privacy policy")}</Link>.
        </p>
        <div className="space-y-2">
          <SwitchRow title={t("Zorunlu çerezler","Essential cookies")} description={t("Oturum açma ve güvenlik için gereklidir; kapatılamaz.","Required for sign-in and security; cannot be disabled.")} checked onChange={() => {}} disabled />
          <SwitchRow title={t("Analitik çerezler","Analytics cookies")} description={t("Hangi sayfaların kullanıldığını anonim olarak ölçmemize yardım eder (Google Analytics).","Help us measure which pages are used (Google Analytics).")} checked={cookies.analytics} onChange={(v) => setCookie('analytics', v)} />
          <SwitchRow title={t("Reklam çerezleri","Advertising cookies")} description={t("Kişiselleştirilmiş reklamlar için kullanılır (Google).","Used for personalised advertising (Google).")} checked={cookies.marketing} onChange={(v) => setCookie('marketing', v)} />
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
