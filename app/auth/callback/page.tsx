'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { supabase } from '@/lib/supabase';
import { AuthCard } from '@/components/auth/auth-card';
import { useFormatAuthError } from '@/components/auth/use-auth-error';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { sanitizeRedirectPath as sanitizeRedirectUrl } from '@/lib/auth-utils';

export default function AuthCallbackPage() {
  const router = useRouter();
  const t = useTranslations('auth.callback');
  const formatAuthError = useFormatAuthError();
  const [message, setMessage] = useState(() => t('verifying'));
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  // The auth flow runs once; it reads the latest translators through refs instead of re-running.
  const tRef = useRef(t);
  const formatAuthErrorRef = useRef(formatAuthError);
  tRef.current = t;
  formatAuthErrorRef.current = formatAuthError;

  useEffect(() => {
    let mounted = true;
    let finished = false;
    const CROSS_DEVICE_RECOVERY_ERROR = tRef.current('crossDeviceRecoveryError');

    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash || '';
    // Password reset links carry type=recovery (in the query for PKCE, in the hash for the implicit flow).
    // Every successful path below must then go to the reset page, never into the site as a normal sign-in.
    const isRecovery = params.get('type') === 'recovery' || /type=(password_)?recovery/.test(hash);
    const successPath = isRecovery ? '/auth/reset-password' : sanitizeRedirectUrl(params.get('next'));

    const finish = (path: string, text: string, state: 'success' | 'error' = 'success') => {
      if (!mounted || finished) return;
      finished = true;
      setStatus(state);
      setMessage(text);
      router.replace(path);
    };
    const succeed = () =>
      finish(successPath, isRecovery ? tRef.current('redirectingToReset') : tRef.current('signedIn'));

    const processAuthCallback = async () => {
      try {
        const hashParams = new URLSearchParams(hash.substring(1));
        const errorDesc = params.get('error_description') || hashParams.get('error_description') ||
                          params.get('error') || hashParams.get('error');

        if (errorDesc) {
          const cleanErr = decodeURIComponent(errorDesc).replace(/\+/g, ' ');
          if (isRecovery) {
            finish(`/auth/forgot-password?error=${encodeURIComponent(CROSS_DEVICE_RECOVERY_ERROR)}`, CROSS_DEVICE_RECOVERY_ERROR, 'error');
            return;
          }
          if (mounted) {
            setStatus('error');
            setMessage(formatAuthErrorRef.current(cleanErr, tRef.current('loginFailedDefault')));
          }
          setTimeout(() => finish(`/login?error=${encodeURIComponent(tRef.current('loginFailedShort'))}`, tRef.current('redirectingToLogin'), 'error'), 2500);
          return;
        }

        // getSession waits for the client to start. In the browser that requested the link the client
        // has already exchanged the ?code= itself at that point, so exchanging it again would fail.
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          succeed();
          return;
        }

        const code = params.get('code');
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (!exchangeError) {
            succeed();
            return;
          }
          console.error('Auth code exchange failed.');
          if (isRecovery) {
            finish(`/auth/forgot-password?error=${encodeURIComponent(CROSS_DEVICE_RECOVERY_ERROR)}`, CROSS_DEVICE_RECOVERY_ERROR, 'error');
          }
        }
      } catch {
        console.error('Auth callback processing failed.');
      }
    };

    // The client reports a session found in the URL through these events.
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        finish('/auth/reset-password', tRef.current('redirectingToReset'));
      } else if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session) {
        succeed();
      }
    });

    processAuthCallback();

    // Fallback if neither path above has finished.
    const fallbackTimeout = setTimeout(async () => {
      if (!mounted || finished) return;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!mounted || finished) return;
        if (session) {
          succeed();
          return;
        }
      } catch {
        // A rejected verification is not a verified session. Do not leave the
        // callback waiting indefinitely or surface the provider's raw error.
        if (!mounted || finished) return;
        console.error('Auth callback fallback verification failed.');
      }
      if (!mounted || finished) return;
      if (isRecovery) {
        finish(`/auth/forgot-password?error=${encodeURIComponent(CROSS_DEVICE_RECOVERY_ERROR)}`, CROSS_DEVICE_RECOVERY_ERROR, 'error');
      } else {
        if (mounted) {
          setStatus('error');
          setMessage(tRef.current('sessionNotVerified'));
        }
        setTimeout(() => finish('/login?error=' + encodeURIComponent(tRef.current('sessionNotVerifiedRetry')), tRef.current('sessionNotVerifiedShort'), 'error'), 1500);
      }
    }, 3500);

    return () => {
      mounted = false;
      clearTimeout(fallbackTimeout);
      authListener.subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div role="status" aria-live="polite">
      <AuthCard
        crumb={t('crumb')}
        icon={status === 'error' ? AlertCircle : status === 'success' ? CheckCircle2 : Loader2}
        iconClassName={status === 'loading' ? 'animate-spin' : undefined}
        tone={status === 'error' ? 'error' : status === 'success' ? 'success' : 'default'}
        title={message}
        subtitle={t('subtitle')}
      />
    </div>
  );
}

