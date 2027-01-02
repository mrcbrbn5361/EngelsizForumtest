'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { Mail, ArrowLeft, Loader2, KeyRound } from 'lucide-react';
import { AuthCard, AuthAlert, authInputClass, authLabelClass, authPrimaryButtonClass, authSecondaryLinkClass } from '@/components/auth/auth-card';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { classifyAuthError, type AuthErrorCode } from '@/components/auth/use-auth-error';
import { PASSWORD_MIN_LENGTH } from '@/lib/auth-utils';

type Feedback = { type: 'success' | 'error'; email: string | null } &
  ({ key: 'linkError' | 'invalidEmail' | 'tooManyRequests' | 'sent' | 'failureDefault' } | { code: AuthErrorCode });

export default function ForgotPasswordPage() {
  const t = useTranslations('auth.forgotPassword');
  const tShared = useTranslations('auth.shared');
  const tError = useTranslations('auth.errors');
  const {readOnly}=useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  const [cooldown,setCooldown]=useState(0);
  const [message, setMessage] = useState<Feedback | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const feedbackOrigin = useRef<Element | null>(null);
  const visibleMessage = message && (message.email === null || message.email === email.trim()) ? message : null;
  const messageText = visibleMessage ? ('code' in visibleMessage
    ? tError(visibleMessage.code, visibleMessage.code === 'weakPassword' ? { min: PASSWORD_MIN_LENGTH } : undefined)
    : t(visibleMessage.key)) : '';

  useEffect(() => {
    if (loading || !message || !feedbackOrigin.current) return;
    const origin = feedbackOrigin.current;
    feedbackOrigin.current = null;
    if (visibleMessage && (document.activeElement === origin || document.activeElement === document.body)) feedbackRef.current?.focus();
  }, [loading, message, visibleMessage]);

  useEffect(() => {
    const linkError = new URLSearchParams(window.location.search).get('error');
    if (linkError) setMessage({ type: 'error', key: 'linkError', email: null });
  }, []);

  useEffect(()=>{if(cooldown<=0)return;const timer=setTimeout(()=>setCooldown(v=>v-1),1000);return()=>clearTimeout(timer);},[cooldown]);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if(readOnly||loading||cooldown>0)return;
    feedbackOrigin.current = document.activeElement;
    setMessage(null);

    const cleanEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setMessage({ type: 'error', key: 'invalidEmail', email: cleanEmail });
      return;
    }

    if (sentCount >= 3) {
      setMessage({ type: 'error', key: 'tooManyRequests', email: cleanEmail });
      return;
    }

    setLoading(true);

    try {
      const redirectTo = `${window.location.origin}/auth/callback?type=recovery`;
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo,
      });

      if (error) throw error;

      setSentCount(prev => prev + 1);
      setCooldown(60);
      setMessage({ type: 'success', key: 'sent', email: cleanEmail });
    } catch (err: any) {
      console.error('Password reset request failed.');
      const code = classifyAuthError(err);
      setMessage(code ? { type: 'error', code, email: cleanEmail } : { type: 'error', key: 'failureDefault', email: cleanEmail });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      crumb={t('title')}
      icon={KeyRound}
      title={t('title')}
      subtitle={t('subtitle')}
    >
      {readOnly&&<p className="ef-preview-note">{tShared('previewReadOnly')}</p>}
      <form onSubmit={handleReset} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="reset-email" className={authLabelClass}>
            {tShared('emailLabel')} <span className="text-rose-400 light:text-rose-700">*</span>
          </label>
          <div className="relative">
            <input
              id="reset-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                const value = e.target.value;
                setEmail(value);
                setMessage(current => current && current.email !== null && current.email !== value.trim() ? null : current);
              }}
              className={authInputClass}
              placeholder={tShared('emailPlaceholder')}
              disabled={loading}
              aria-describedby={visibleMessage ? 'status-message' : undefined}
            />
            <Mail size={16} className="absolute left-3.5 top-3.5 text-fg-4 pointer-events-none" aria-hidden="true" />
          </div>
        </div>

        {visibleMessage && <AuthAlert type={visibleMessage.type} id="status-message" focusRef={feedbackRef}>{messageText}</AuthAlert>}

        <button type="submit" disabled={readOnly || loading || cooldown>0 || !email.trim()} className={authPrimaryButtonClass}>
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={16} aria-hidden="true" />
              <span>{t('sending')}</span>
            </>
          ) : (
            <>
              <Mail size={16} aria-hidden="true" />
              <span>{cooldown>0?t('cooldown',{seconds:cooldown}):t('submit')}</span>
            </>
          )}
        </button>
      </form>

      <div className="pt-4 border-t border-line text-center">
        <Link href="/login" className={authSecondaryLinkClass}>
          <ArrowLeft size={14} aria-hidden="true" /> {tShared('backToLogin')}
        </Link>
      </div>
    </AuthCard>
  );
}
