'use client';

import { useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { PASSWORD_MIN_LENGTH } from '@/lib/auth-utils';

const EMPTY_MESSAGES = new Set(['', '[]', '{}', 'null', 'undefined', '[object Object]']);

/**
 * Pulls a readable message out of the many shapes a Supabase/network error can have.
 * Returns an empty string when nothing usable is found.
 */
function extractRawMessage(err: any): string {
  if (!err) return '';
  if (typeof err === 'string') return err.trim();

  let rawMsg: any = err.message || err.error_description || err.msg || err.details;

  if (Array.isArray(rawMsg)) {
    rawMsg = rawMsg.filter(Boolean).map((item) => (typeof item === 'object' ? JSON.stringify(item) : String(item))).join(', ');
  } else if (typeof rawMsg === 'object' && rawMsg !== null) {
    try {
      rawMsg = JSON.stringify(rawMsg);
    } catch {
      rawMsg = '';
    }
  }

  return String(rawMsg || '').trim();
}

/**
 * Recognized error mapping; the user-facing text comes from the
 * active language's `auth.errors` messages instead of fixed Turkish strings.
 */
export function useFormatAuthError() {
  const t = useTranslations('auth.errors');

  return useCallback(
    (err: any, fallbackMessage?: string): string => {
      const fallback = fallbackMessage ?? t('default');
      const msg = extractRawMessage(err);
      if (EMPTY_MESSAGES.has(msg)) return fallback;

      const lower = msg.toLowerCase();

      if (lower.includes('invalid login credentials') || lower.includes('invalid_grant')) return t('invalidCredentials');
      if (lower.includes('email not confirmed')) return t('emailNotConfirmed');
      if (lower.includes('user already registered') || lower.includes('already exists') || lower.includes('unique constraint') || lower.includes('user_already_exists')) {
        return t('alreadyRegistered');
      }
      if (lower.includes('password should be at least') || lower.includes('weak_password')) {
        return t('weakPassword', { min: PASSWORD_MIN_LENGTH });
      }
      if (lower.includes('signup requires a valid password')) return t('passwordRequired');
      if (lower.includes('unable to validate email address') || lower.includes('invalid email') || lower.includes('email is invalid')) {
        return t('invalidEmail');
      }
      if (lower.includes('database error saving new user') || lower.includes('profile creation failed')) return t('profileCreation');
      if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('over_email_send_rate_limit')) {
        return t('rateLimit');
      }
      if (lower.includes('session expired') || lower.includes('token expired') || lower.includes('refresh_token_not_found') || lower.includes('invalid token')) {
        return t('sessionExpired');
      }
      if (lower.includes('network') || lower.includes('fetch failed') || lower.includes('connection refused')) return t('network');

      // Unrecognized provider/network details are not a user-facing message.
      return fallback;
    },
    [t],
  );
}
