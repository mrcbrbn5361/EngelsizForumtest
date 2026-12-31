'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Bell, Shield, Cookie, Accessibility, Loader2, LogIn } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { useAccessibility } from '@/components/providers/accessibility-provider';
import { SwitchRow } from '@/components/ui/switch-row';
import { getPreferencesAction, updatePreferencesAction } from '@/app/actions';
import {
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_PRIVACY_PREFS,
  NOTIFICATION_TYPES,
  type NotificationPrefs,
  type NotificationType,
  type PrivacyPrefs,
  type ProfileVisibility,
} from '@/lib/preferences';
import { COOKIE_CONSENT_CHANGED_EVENT, readCookieConsent, saveCookieConsent } from '@/lib/cookie-consent';

type Status = { type: 'saving' | 'saved' | 'error'; text: string } | null;

const VISIBILITY_OPTIONS: ProfileVisibility[] = ['everyone', 'members'];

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
  const t = useTranslations('preferences');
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
    setStatus({ type: 'saving',     text: t('status.saving') });
    const res = await updatePreferencesAction(input);
    if (res.success) {
          setStatus({ type: 'saved', text: t('status.saved') });
    } else {
      rollback();
          setStatus({ type: 'error', text: res.error || t('status.saveFailed') });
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
    setStatus({ type: 'saved', text: t('status.cookieSaved') });
  };

  const accountReady = Boolean(user) && loaded;

  return (
    <div className="max-w-3xl mx-auto w-full py-6 sm:py-10 px-1 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-fg font-heading">{t('header.title')}</h1>
        <p className="text-sm text-fg-3">
          {t('header.description')}
          {user && <> {t.rich('header.profileHint', { link: (chunks) => <Link href="/profile" className="font-semibold text-indigo-400 light:text-indigo-700 underline">{chunks}</Link> })}</>}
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
          <span>{t('loginPrompt.text')}</span>
          <Link href="/login?redirect=/tercihler" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">
            <LogIn size={15} aria-hidden="true" /> {t('loginPrompt.button')}
          </Link>
        </div>
      )}

      {user && (
        <Section id="pref-notifications" icon={<Bell size={18} />}         title={t('notifications.title')}>
                  <p className="text-xs text-fg-4">{t('notifications.intro')}</p>
          {!accountReady ? (
                    <Loader2 className="animate-spin text-fg-4" size={18} aria-label={t('notifications.loading')} />
          ) : (
            <div className="space-y-2">
              {NOTIFICATION_TYPES.map((type) => (
                <SwitchRow
                  key={type}
                          title={t(`notifications.types.${type}.title`)}
                          description={t(`notifications.types.${type}.desc`)}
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
        <Section id="pref-privacy" icon={<Shield size={18} />}         title={t('privacy.title')}>
          <div className="space-y-2">
                    <span id="profile-visibility-label" className="block text-sm font-bold text-fg">{t('privacy.visibilityLabel')}</span>
            <div role="radiogroup" aria-labelledby="profile-visibility-label" className="grid gap-2 sm:grid-cols-2">
                      {VISIBILITY_OPTIONS.map((id) => (
                <button
                          key={id}
                  type="button"
                  role="radio"
                          aria-checked={privacy.profileVisibility === id}
                  disabled={!accountReady || status?.type === 'saving'}
                          onClick={() => chooseVisibility(id)}
                  className={`text-left p-4 rounded-md border min-h-[44px] cursor-pointer disabled:cursor-not-allowed ${
                            privacy.profileVisibility === id ? 'border-indigo-500 bg-indigo-500/10' : 'border-line bg-surface hover:border-line-strong'
                  }`}
                >
                          <span className="block text-sm font-bold text-fg">{t(`privacy.visibility.${id}.label`)}</span>
                          <span className="block text-xs text-fg-4 mt-0.5">{t(`privacy.visibility.${id}.desc`)}</span>
                </button>
              ))}
            </div>
          </div>
          <SwitchRow
                    title={t('privacy.readingPresence.title')}
                    description={t('privacy.readingPresence.desc')}
            checked={showReadingPresence}
            onChange={(v) => {
              updateSettings({ showReadingPresence: v });
                      setStatus({ type: 'saved', text: t('status.saved') });
            }}
          />
        </Section>
      )}

      <Section id="pref-cookies" icon={<Cookie size={18} />}       title={t('cookies.title')}>
        <p className="text-xs text-fg-4">
                {t.rich('cookies.intro', { link: (chunks) => <Link href="/privacy" className="underline">{chunks}</Link> })}
        </p>
        <div className="space-y-2">
                <SwitchRow title={t('cookies.necessary.title')} description={t('cookies.necessary.desc')} checked onChange={() => {}} disabled />
                <SwitchRow title={t('cookies.analytics.title')} description={t('cookies.analytics.desc')} checked={cookies.analytics} onChange={(v) => setCookie('analytics', v)} />
                <SwitchRow title={t('cookies.marketing.title')} description={t('cookies.marketing.desc')} checked={cookies.marketing} onChange={(v) => setCookie('marketing', v)} />
        </div>
      </Section>

            <Section id="pref-accessibility" icon={<Accessibility size={18} />} title={t('accessibility.title')}>
        <p className="text-sm text-fg-3">
                {t.rich('accessibility.description', { strong: (chunks) => <strong>{chunks}</strong> })}
        </p>
        <Link href="/accessibility-settings" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md border border-line bg-surface-hover hover:bg-surface-active text-fg text-xs font-bold">
                {t('accessibility.allSettings')}
        </Link>
      </Section>
    </div>
  );
}
