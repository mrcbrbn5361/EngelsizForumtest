'use client';

import React, { useEffect, useState } from 'react';
import { MailCheck, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/providers/auth-provider';
import { sanitizeRedirectPath } from '@/lib/auth-utils';
import { useFormatAuthError } from '@/components/auth/use-auth-error';

/** Supabase allows one confirmation email per address per minute. */
const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Tells the visitor to confirm their email address and lets them request a new confirmation email.
 * Shown after sign-up and when someone tries to log in before confirming.
 */
export function VerifyEmailNotice({ email, startWithCooldown = true, destination='/discussions', focusRef }: { email: string; startWithCooldown?: boolean; destination?:string; focusRef?:React.RefObject<HTMLElement|null> }) {
  const t = useTranslations('auth.verifyEmail');
  const shared=useTranslations('auth.shared');
  const {readOnly}=useAuth();
  const formatAuthError = useFormatAuthError();
  const [cooldown, setCooldown] = useState(startWithCooldown ? RESEND_COOLDOWN_SECONDS : 0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const resend = async () => {
    if(readOnly||busy||cooldown>0)return;
    setBusy(true);
    setStatus(null);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(sanitizeRedirectPath(destination,'/discussions'))}` },
      });
      if (error) throw error;
      setStatus({ type: 'success', text: t('resent') });
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setStatus({ type: 'error', text: formatAuthError(err, t('resendFailureDefault')) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section ref={focusRef} tabIndex={focusRef?-1:undefined} aria-labelledby="verify-email-title" className="space-y-4 text-sm text-fg-3">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-md bg-emerald-500/15 text-emerald-400 light:text-emerald-700 border border-emerald-500/30 flex items-center justify-center shrink-0">
          <MailCheck size={20} aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 id="verify-email-title"           className="text-base font-bold text-fg font-heading">{t('title')}</h2>
          <p>
                      {t.rich('sent', {
                        email,
                        addr: (chunks) => <strong className="text-fg break-all">{chunks}</strong>,
                        bold: (chunks) => <strong className="text-fg">{chunks}</strong>,
                      })}
          </p>
        </div>
      </div>
      <ul className="list-disc pl-5 space-y-1 text-xs text-fg-4">
                  <li>{t.rich('tipSpam', { bold: (chunks) => <strong>{chunks}</strong> })}</li>
                  <li>{t('tipDevice')}</li>
      </ul>
      {status && (
        <p role={status.type === 'error' ? 'alert' : 'status'} className={`text-xs font-bold ${status.type === 'error' ? 'text-rose-400 light:text-rose-700' : 'text-emerald-400 light:text-emerald-700'}`}>
          {status.text}
        </p>
      )}
      {readOnly&&<p className="ef-preview-note">{shared('previewReadOnly')}</p>}
      <button
        type="button"
        onClick={resend}
        disabled={readOnly || busy || cooldown > 0}
        className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-md border border-line bg-surface-hover hover:bg-surface-active text-fg text-xs font-bold disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
        {cooldown > 0 ? t('cooldown', { seconds: cooldown }) : t('resend')}
      </button>
    </section>
  );
}
