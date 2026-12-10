'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Mail, ArrowLeft, Loader2, KeyRound } from 'lucide-react';
import { AuthCard, AuthAlert, authInputClass, authLabelClass, authPrimaryButtonClass, authSecondaryLinkClass } from '@/components/auth/auth-card';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useFormatAuthError } from '@/components/auth/use-auth-error';

export default function ForgotPasswordPage() {
  const t = useTranslations('auth.forgotPassword');
  const tShared = useTranslations('auth.shared');
  const formatAuthError = useFormatAuthError();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const linkError = new URLSearchParams(window.location.search).get('error');
    if (linkError) setMessage({ type: 'error', text: linkError });
  }, []);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    const cleanEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setMessage({ type: 'error', text: t('invalidEmail') });
      return;
    }

    if (sentCount >= 3) {
      setMessage({ type: 'error', text: t('tooManyRequests') });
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
      setMessage({ 
        type: 'success', 
        text: t('sent')
      });
    } catch (err: any) {
      console.error('Password reset error:', err);
      setMessage({ 
        type: 'error', 
        text: formatAuthError(err, t('failureDefault'))
      });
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
              onChange={(e) => setEmail(e.target.value)}
              className={authInputClass}
              placeholder={tShared('emailPlaceholder')}
              disabled={loading}
              aria-describedby={message ? 'status-message' : undefined}
            />
            <Mail size={16} className="absolute left-3.5 top-3.5 text-fg-4 pointer-events-none" aria-hidden="true" />
          </div>
        </div>

        {message && <AuthAlert type={message.type} id="status-message">{message.text}</AuthAlert>}

        <button type="submit" disabled={loading || !email.trim()} className={authPrimaryButtonClass}>
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={16} aria-hidden="true" />
              <span>{t('sending')}</span>
            </>
          ) : (
            <>
              <Mail size={16} aria-hidden="true" />
              <span>{t('submit')}</span>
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
