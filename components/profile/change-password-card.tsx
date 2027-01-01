'use client';

import React, { useId, useState, useEffect, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { KeyRound, Loader2, CheckCircle2, AlertCircle, Circle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PasswordField } from '@/components/auth/password-field';
import { useFormatAuthError } from '@/components/auth/use-auth-error';
import { PASSWORD_MIN_LENGTH, validatePasswordStrength } from '@/lib/auth-utils';
import { useUiText } from '@/hooks/use-ui-text';
import {useAuth} from '@/components/providers/auth-provider';

type Status = { type: 'success' | 'error'; text: string } | null;

/**
 * True when the account can sign in with an email + password (as opposed to Google only).
 */
function hasPasswordLogin(user: User): boolean {
  const providers = (user.app_metadata?.providers as string[] | undefined) ?? [user.app_metadata?.provider];
  return providers.includes('email') || Boolean(user.identities?.some((i) => i.provider === 'email'));
}

/**
 * One line of the live password checklist.
 */
function Rule({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  const t=useUiText();
  return (
    <li className={`flex items-center gap-2 ${ok ? 'text-emerald-400 light:text-emerald-700' : 'text-fg-4'}`}>
      {ok ? <CheckCircle2 size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
      <span>{children}</span>
      <span className="sr-only">{ok ? t('(sağlandı)','(met)') : t('(henüz sağlanmadı)','(not met)')}</span>
    </li>
  );
}

/**
 * Profile card for changing the password (re-checks the current password first) or,
 * for Google-only accounts, emailing a link to set one.
 */
export function ChangePasswordCard({ user,readOnly=false }: { user: User;readOnly?:boolean }) {
  const t=useUiText();
  const {user:currentViewer}=useAuth();
  const mounted=useRef(false),active=useRef(false),viewerRef=useRef(currentViewer?.id),readOnlyRef=useRef(readOnly);
  viewerRef.current=currentViewer?.id;readOnlyRef.current=readOnly;
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  const currentAccount=()=>mounted.current&&viewerRef.current===user.id&&!readOnlyRef.current;
  const formatAuthError=useFormatAuthError();
  const ids = { current: useId(), next: useId(), confirm: useId(), rules: useId() };
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  const { hasLength, hasNumberOrSpecial, isValid } = validatePasswordStrength(next);
  const isMatching = next.length > 0 && next === confirm;
  const passwordLogin = hasPasswordLogin(user);

  const handleChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!currentAccount()||busy||active.current||!user.email)return;
    setStatus(null);
    if (!current) return setStatus({ type: 'error', text: t("Lütfen mevcut şifrenizi girin.","Enter your current password.") });
    if (!isValid) return setStatus({ type: 'error', text: t('Yeni şifre belirtilen kuralları karşılamıyor.','Your new password does not meet the listed requirements.') });
    if (!isMatching) return setStatus({ type: 'error', text: t("Yeni şifreler birbiriyle eşleşmiyor.","The new passwords do not match.") });
    if (next === current) return setStatus({ type: 'error', text: t("Yeni şifre mevcut şifrenizle aynı olamaz.","The new password must differ from your current one.") });

    active.current=true;setBusy(true);
    try {
      const {data:verified,error: verifyError} = await supabase.auth.signInWithPassword({ email: user.email!, password: current });
      if(!currentAccount())return;
      if (verifyError||verified.user?.id!==user.id) {
        setStatus({ type: 'error', text: t("Mevcut şifreniz doğru değil.","Current password is incorrect.") });
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: next });
      if(!currentAccount())return;
      if (error) throw error;
      const {error:otherSessionsError}=await supabase.auth.signOut({ scope: 'others' });
      if(!currentAccount())return;
      setCurrent('');
      setNext('');
      setConfirm('');
      setStatus({ type: 'success', text: otherSessionsError?t("Şifreniz değişti. Diğer cihazların oturumu kapatılamadı; güvenlik ayarlarını kontrol edin.","Your password changed, but other sessions could not be signed out. Review your security settings."):t("Şifreniz değiştirildi. Diğer cihazlardaki oturumlarınız kapatıldı.","Your password was changed and other sessions were signed out.") });
    } catch (err) {
      if(currentAccount())setStatus({ type: 'error', text: formatAuthError(err, t("Şifre değiştirilemedi. Lütfen tekrar deneyin.","Could not change password. Please try again.")) });
    } finally {
      active.current=false;if(currentAccount())setBusy(false);
    }
  };

  const handleSendSetupLink = async () => {
    if(!currentAccount()||busy||active.current||!user.email)return;
    setStatus(null);
    active.current=true;setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email!, {
        redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
      });
      if(!currentAccount())return;
      if (error) throw error;
      setStatus({ type: 'success', text: t(`Şifre belirleme bağlantısı ${user.email} adresine gönderildi.`,`A password setup link was sent to ${user.email}.`) });
    } catch (err) {
      if(currentAccount())setStatus({ type: 'error', text: formatAuthError(err, t("Bağlantı gönderilemedi. Lütfen biraz sonra tekrar deneyin.","Could not send link. Please try again.")) });
    } finally {
      active.current=false;if(currentAccount())setBusy(false);
    }
  };


  return (
    <section aria-labelledby={`${ids.current}-title`} className="bg-surface-raised border border-line rounded-md p-6 sm:p-8 shadow-xs space-y-6">
      <h2 id={`${ids.current}-title`} className="flex items-center gap-3 text-xl font-bold text-fg border-b border-line pb-4">
        <KeyRound size={16} aria-hidden="true" />
        {t("Şifre değiştir","Change password")}
      </h2>

      {readOnly&&<p className="ef-preview-note">{t("Şifre işlemleri önizlemede kapalıdır.","Password changes are disabled in preview.")}</p>}
      {status && (
        <div
          role={status.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-3 p-4 rounded-md text-xs font-bold border ${
            status.type === 'error'
              ? 'bg-rose-500/10 text-rose-400 light:text-rose-700 border-rose-500/20'
              : 'bg-emerald-500/10 text-emerald-400 light:text-emerald-700 border-emerald-500/20'
          }`}
        >
          {status.type === 'error' ? <AlertCircle size={16} className="shrink-0" aria-hidden="true" /> : <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />}
          <span>{status.text}</span>
        </div>
      )}

      {passwordLogin ? (
        <form onSubmit={handleChange} className="space-y-5" noValidate>
          <div className="space-y-2">
            <label htmlFor={ids.current} className="text-xs font-bold text-fg-3">{t("Mevcut şifre","Current password")}</label>
            <PasswordField id={ids.current} autoComplete="current-password" value={current} onChange={setCurrent} disabled={busy}/>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label htmlFor={ids.next} className="text-xs font-bold text-fg-3">{t("Yeni şifre","New password")}</label>
              <PasswordField id={ids.next} autoComplete="new-password" value={next} onChange={setNext} describedBy={ids.rules} invalid={next.length>0&&!isValid} disabled={busy}/>
            </div>
            <div className="space-y-2">
              <label htmlFor={ids.confirm} className="text-xs font-bold text-fg-3">{t("Yeni şifre (tekrar)","Confirm new password")}</label>
              <PasswordField id={ids.confirm} autoComplete="new-password" value={confirm} onChange={setConfirm} invalid={confirm.length>0&&!isMatching} disabled={busy}/>
            </div>
          </div>
          <ul id={ids.rules} className="ef-auth-rules">
            <Rule ok={hasLength}>{t("En az","At least")} {PASSWORD_MIN_LENGTH} {t("karakter","characters")}</Rule>
            <Rule ok={hasNumberOrSpecial}>{t("En az bir rakam veya özel karakter","At least one number or special character")}</Rule>
            <Rule ok={isMatching}>{t("İki şifre aynı","Passwords match")}</Rule>
          </ul>
          <button
            type="submit"
            disabled={busy||readOnly||!current||!isValid||!isMatching}
            className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
          >
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {busy ? t("Değiştiriliyor...","Changing…") : t("Şifreyi Değiştir","Change password")}
          </button>
        </form>
      ) : (
        <div className="space-y-4 text-sm text-fg-3">
          <p>{t("Hesabınıza Google ile giriş yapıyorsunuz, bu yüzden değiştirilecek bir şifreniz yok. İsterseniz e-posta ile de giriş yapabilmek için bir şifre belirleyebilirsiniz.","You sign in with Google, so there is no password to change. Set a password if you would also like to sign in with email.")}</p>
          <button
            type="button"
            onClick={handleSendSetupLink}
            disabled={busy||readOnly}
            className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
          >
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {t("Şifre belirleme bağlantısı gönder","Send password setup link")}
          </button>
        </div>
      )}
    </section>
  );
}
