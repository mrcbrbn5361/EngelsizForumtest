'use client';

import React, { useState, useEffect, useId } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, Circle, Loader2, ArrowLeft, ShieldCheck } from 'lucide-react';
import { AuthCard, AuthAlert, authInputClass, authLabelClass, authPrimaryButtonClass, authSecondaryLinkClass } from '@/components/auth/auth-card';
import Link from 'next/link';
import { PASSWORD_MIN_LENGTH, validatePasswordStrength } from '@/lib/auth-utils';
import { useTranslations } from 'next-intl';
import { useFormatAuthError } from '@/components/auth/use-auth-error';

export default function ResetPasswordPage() {
  const t = useTranslations('auth.resetPassword');
  const tShared = useTranslations('auth.shared');
  const formatAuthError = useFormatAuthError();
  const {readOnly}=useAuth();
  const router=useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [isRecovery, setIsRecovery] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const passwordId = useId();
  const confirmPasswordId = useId();
  const rulesId = useId();

  useEffect(() => {
    let mounted = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY' || (session && event === 'SIGNED_IN')) {
        setIsRecovery(true);
        setVerifying(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      if (session) {
        setIsRecovery(true);
      }
      setVerifying(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const { hasLength, hasNumberOrSpecial } = validatePasswordStrength(password);
  const isMatching = password.length > 0 && password === confirmPassword;

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if(readOnly||loading)return;
    setMessage(null);

    if (!hasLength) {
      setMessage({ type: 'error', text: t('tooShort', { min: PASSWORD_MIN_LENGTH }) });
      return;
    }

    if (!hasNumberOrSpecial) {
      setMessage({ type: 'error', text: t('needsNumberOrSpecial') });
      return;
    }

    if (password !== confirmPassword) {
      setMessage({ type: 'error', text: t('mismatch') });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      try {
        sessionStorage.removeItem('password_recovery_active');
      } catch (e) {}

      await supabase.auth.signOut();

      setMessage({ 
        type: 'success', 
        text: t('success')
      });
      
      router.replace('/login?success=password-reset');
    } catch (err: any) {
      console.error('Reset password error:', err);
      setMessage({ 
        type: 'error', 
        text: formatAuthError(err, t('failureDefault'))
      });
    } finally {
      setLoading(false);
    }
  };

  if (verifying) {
    return (
      <AuthCard crumb={t('crumb')} icon={Loader2} iconClassName="animate-spin" title={t('verifying')} subtitle={t('pleaseWait')} />
    );
  }

  if (!isRecovery) {
    return (
      <AuthCard
        crumb={t('crumb')}
        icon={AlertCircle}
        tone="error"
        title={t('invalidTitle')}
        subtitle={t('invalidSubtitle')}
      >
        <p className="text-xs text-fg-3 leading-relaxed">
          {t('invalidBody')}
        </p>
        <Link href="/auth/forgot-password" className={authPrimaryButtonClass}>
          {t('requestNewLink')}
        </Link>
        <div className="pt-4 border-t border-line text-center">
          <Link href="/login" className={authSecondaryLinkClass}>
            <ArrowLeft size={14} aria-hidden="true" /> {tShared('backToLogin')}
          </Link>
        </div>
      </AuthCard>
    );
  }

  const rules = [
    { ok: hasLength, text: t('ruleMinLength', { min: PASSWORD_MIN_LENGTH }) },
    { ok: hasNumberOrSpecial, text: t('ruleNumberOrSpecial') },
    { ok: isMatching, text: t('ruleMatch') },
  ];

  return (
    <AuthCard
      crumb={t('crumb')}
      icon={ShieldCheck}
      title={t('title')}
      subtitle={t('subtitle')}
    >
      {readOnly&&<p className="ef-preview-note">{tShared('previewReadOnly')}</p>}
      <form onSubmit={handleReset} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor={passwordId} className={authLabelClass}>{t('newPasswordLabel')}</label>
          <div className="relative">
            <input
              id={passwordId}
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${authInputClass} ef-auth-password-input`}
              placeholder={t('newPasswordPlaceholder')}
              disabled={loading}
              aria-describedby={rulesId}
              aria-invalid={password.length > 0 && (!hasLength || !hasNumberOrSpecial)}
            />
            <Lock size={16} className="absolute left-3.5 top-3.5 text-fg-4 pointer-events-none" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="ef-auth-reveal"
              aria-label={showPassword ? t('hidePassword') : t('showPassword')}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={confirmPasswordId} className={authLabelClass}>{t('confirmLabel')}</label>
          <div className="relative">
            <input
              id={confirmPasswordId}
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={authInputClass}
              placeholder={t('confirmPlaceholder')}
              disabled={loading}
              aria-invalid={confirmPassword.length > 0 && !isMatching}
            />
            <Lock size={16} className="absolute left-3.5 top-3.5 text-fg-4 pointer-events-none" aria-hidden="true" />
          </div>
        </div>

        <ul id={rulesId} className="p-3.5 rounded-md bg-surface-hover border border-line space-y-1.5 text-[11px]" aria-label={t('rulesAria')}>
          {rules.map((r) => (
            <li key={r.text} className={`flex items-center gap-2 ${r.ok ? 'text-emerald-400 light:text-emerald-700' : 'text-fg-4'}`}>
              {r.ok ? <CheckCircle2 size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
              <span>{r.text}</span>
              <span className="sr-only">{r.ok ? t('ruleMet') : t('ruleUnmet')}</span>
            </li>
          ))}
        </ul>

        {message && <AuthAlert type={message.type}>{message.text}</AuthAlert>}

        <button
          type="submit"
          disabled={readOnly || loading || !hasLength || !hasNumberOrSpecial || !isMatching}
          className={authPrimaryButtonClass}
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={16} aria-hidden="true" />
              <span>{t('saving')}</span>
            </>
          ) : (
            <>
              <ShieldCheck size={16} aria-hidden="true" />
              <span>{t('save')}</span>
            </>
          )}
        </button>
      </form>
    </AuthCard>
  );
}

