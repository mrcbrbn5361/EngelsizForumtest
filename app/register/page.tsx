'use client';

import { PASSWORD_MIN_LENGTH, validatePasswordStrength } from '@/lib/auth-utils';
import { useFormatAuthError } from '@/components/auth/use-auth-error';
import { VerifyEmailNotice } from '@/components/auth/verify-email-notice';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/providers/auth-provider';
import Link from 'next/link';
import { toast } from 'sonner';
import { Home, UserPlus, Mail, Lock, User, Loader2, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function RegisterPage() {
  const t = useTranslations('auth.register');
  const tShared = useTranslations('auth.shared');
  const tErrors = useTranslations('auth.errors');
  const formatAuthError = useFormatAuthError();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && user) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsAccepted) {
      toast.error(t('termsRequired'));
      return;
    }

    setLoading(true);
    try {
      const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (cleanUsername.length < 3) {
        throw new Error(t('usernameTooShort'));
      }
      const passwordCheck = validatePasswordStrength(password);
      if (!passwordCheck.isValid) {
        const passwordErrors: string[] = [];
        if (!passwordCheck.hasLength) passwordErrors.push(tErrors('passwordTooShort', { min: PASSWORD_MIN_LENGTH }));
        if (!passwordCheck.hasNumberOrSpecial) passwordErrors.push(tErrors('passwordNeedsNumberOrSpecial'));
        throw new Error(passwordErrors.join(' '));
      }

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({ 
        email: email.trim(), 
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/discussions`,
          data: {
            username: cleanUsername,
            full_name: username.trim()
          }
        }
      });

      if (signUpError) throw signUpError;

      if (signUpData.session) {
        toast.success(t('success'));
        router.push('/discussions');
      } else {
        setPendingEmail(email.trim());
      }
    } catch (err: any) {
      toast.error(t('failure', { reason: formatAuthError(err, t('failureDefault')) }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-lg mx-auto w-full py-6 sm:py-10 px-4">
      {/* Breadcrumb Navigation */}
      <div className="bg-surface-raised border border-line px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs text-fg-4 rounded-md font-mono">
        <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 flex items-center gap-1.5 font-sans font-medium transition-colors">
          <Home size={13} />
          <span>{tShared('home')}</span>
        </Link>
        <span className="text-fg-6">/</span>
        <span className="font-semibold text-fg-2 font-sans">{t('breadcrumb')}</span>
      </div>

      {/* Main Register Card */}
      <div className="bg-surface-raised border border-line rounded-lg overflow-hidden shadow-xl">
        {/* Card Header */}
        <div className="bg-surface-hover text-fg p-5 sm:p-6 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-indigo-500/20 text-indigo-400 light:text-indigo-700 border border-indigo-500/30 flex items-center justify-center shrink-0">
              <UserPlus size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-fg font-heading">
                {t('heading')}
              </h1>
              <p className="text-xs text-fg-4 font-normal">
                {t('subtitle')}
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex text-[11px] font-mono font-medium text-indigo-300 light:text-indigo-700 bg-indigo-950/60 light:bg-indigo-50/60 border border-indigo-800/60 px-2 py-0.5 rounded">
            {t('badge')}
          </span>
        </div>
        
        {/* Card Body */}
        <div className="p-6 sm:p-7 space-y-6">
          {pendingEmail ? (
            <VerifyEmailNotice email={pendingEmail} />
          ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label 
                htmlFor="reg-username" 
                className="block text-xs font-semibold text-fg-3 uppercase tracking-wider"
              >
                {t('usernameLabel')} <span className="text-rose-400 light:text-rose-700">*</span>
              </label>
              <div className="relative">
                <input 
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-3.5 h-11 text-xs sm:text-sm font-medium bg-surface-hover border border-line rounded-md text-fg placeholder-fg-5 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 transition-colors"
                  placeholder={t('usernamePlaceholder')}
                  autoComplete="username"
                  required
                />
                <User size={16} className="absolute left-3.5 top-3.5 text-fg-4 pointer-events-none" />
              </div>
              <p className="text-[11px] text-fg-5 font-normal">
                {t('usernameHint')}
              </p>
            </div>

            <div className="space-y-1.5">
              <label 
                htmlFor="reg-email" 
                className="block text-xs font-semibold text-fg-3 uppercase tracking-wider"
              >
                {tShared('emailLabel')} <span className="text-rose-400 light:text-rose-700">*</span>
              </label>
              <div className="relative">
                <input 
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 h-11 text-xs sm:text-sm font-medium bg-surface-hover border border-line rounded-md text-fg placeholder-fg-5 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 transition-colors"
                  placeholder={t('emailPlaceholder')}
                  autoComplete="email"
                  required
                />
                <Mail size={16} className="absolute left-3.5 top-3.5 text-fg-4 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label 
                htmlFor="reg-password" 
                className="block text-xs font-semibold text-fg-3 uppercase tracking-wider"
              >
                {t('passwordLabel', { min: PASSWORD_MIN_LENGTH })} <span className="text-rose-400 light:text-rose-700">*</span>
              </label>
              <div className="relative">
                <input 
                  id="reg-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 h-11 text-xs sm:text-sm font-medium bg-surface-hover border border-line rounded-md text-fg placeholder-fg-5 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 transition-colors"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  minLength={PASSWORD_MIN_LENGTH}
                  required
                />
                <Lock size={16} className="absolute left-3.5 top-3.5 text-fg-4 pointer-events-none" />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-2">
              <input 
                type="checkbox" 
                id="terms" 
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-line bg-surface-hover text-indigo-600 focus:ring-indigo-500 focus:ring-offset-0 cursor-pointer" 
                required 
              />
              <label htmlFor="terms" className="text-xs text-fg-3 leading-snug cursor-pointer select-none">
                {t.rich('terms', {
                  terms: (chunks) => <Link href="/terms" className="text-indigo-400 light:text-indigo-700 underline hover:decoration-2">{chunks}</Link>,
                  privacy: (chunks) => <Link href="/privacy" className="text-indigo-400 light:text-indigo-700 underline hover:decoration-2">{chunks}</Link>,
                })}
              </label>
            </div>

            <div className="pt-2">
              <button 
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{t('submitting')}</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={16} />
                    <span>{t('submit')}</span>
                  </>
                )}
              </button>
            </div>

            <div className="text-center pt-2">
              <Link 
                href="/login" 
                className="text-xs font-medium text-fg-4 hover:text-fg transition-colors"
              >
                {t('hasAccount')} <span className="text-indigo-400 light:text-indigo-700 font-semibold underline underline-offset-4">{t('signIn')}</span>
              </Link>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}
