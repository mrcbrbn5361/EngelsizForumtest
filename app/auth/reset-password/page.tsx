'use client';

import React, { useState, useEffect, useId, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, Circle, Loader2, ArrowLeft, ShieldCheck } from 'lucide-react';
import { AuthCard, AuthAlert, authInputClass, authLabelClass, authPrimaryButtonClass, authSecondaryLinkClass } from '@/components/auth/auth-card';
import Link from 'next/link';
import { PASSWORD_MIN_LENGTH, validatePasswordStrength } from '@/lib/auth-utils';
import { useTranslations } from 'next-intl';
import { useFormatAuthError } from '@/components/auth/use-auth-error';
import { observeResetIdentity,resetActorMatches,type ResetIdentity } from '@/lib/reset-password-identity';

export default function ResetPasswordPage() {
  const t = useTranslations('auth.resetPassword');
  const tShared = useTranslations('auth.shared');
  const formatAuthError = useFormatAuthError();
  const {readOnly}=useAuth();
  const router=useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [identity,setIdentity]=useState<ResetIdentity>({phase:'checking'});
  const identityRef=useRef<ResetIdentity>({phase:'checking'});
  const lifecycle=useRef(0),busy=useRef(false);
  const readOnlyRef=useRef(readOnly);readOnlyRef.current=readOnly;
  const clearDraft=()=>{setPassword('');setConfirmPassword('');setShowPassword(false);};
  const commitIdentity=(next:ResetIdentity)=>{
    identityRef.current=next;setIdentity(next);
    if(next.phase==='invalidated'||next.phase==='signing-out'||next.phase==='signed-out'||next.phase==='saved-signout-error')clearDraft();
  };
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const passwordId = useId();
  const confirmPasswordId = useId();
  const rulesId = useId();

  useEffect(() => {
    const ticket=++lifecycle.current;
    let sawEvent=false;
    const active=()=>lifecycle.current===ticket;
    const observe=(actorId:string|null,event:string)=>{
      if(active())commitIdentity(observeResetIdentity(identityRef.current,actorId,event));
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if(!active())return;
      sawEvent=true;
      observe(session?.user?.id||null,event);
    });
    // The initial session snapshot may resolve after a newer auth event.
    void supabase.auth.getSession().then(({data:{session},error})=>{
      if(active()&&!sawEvent)observe(error?null:session?.user?.id||null,'INITIAL_SESSION');
    }).catch(()=>{if(active()&&!sawEvent)observe(null,'INITIAL_SESSION');});
    return ()=>{
      lifecycle.current++;busy.current=false;
      subscription.unsubscribe();
    };
  }, []);

  const { hasLength, hasNumberOrSpecial } = validatePasswordStrength(password);
  const isMatching = password.length > 0 && password === confirmPassword;

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const context=identityRef.current;
    if(readOnly||busy.current||context.phase!=='ready')return;
    const actor=context.actorId,ticket=lifecycle.current;
    const mounted=()=>lifecycle.current===ticket;
    const active=()=>mounted()&&!readOnlyRef.current&&resetActorMatches(identityRef.current,actor);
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

    busy.current=true;setLoading(true);

    try {
      // Recheck the current authenticated actor immediately before writing.
      // The SDK uses its current session, so a prior render is not enough.
      const before=await supabase.auth.getUser();
      if(!active())return;
      if(before.error||before.data.user?.id!==actor){commitIdentity({phase:'invalidated'});return;}
      const changed=await supabase.auth.updateUser({ password });
      if(!active())return;
      if(changed.error)throw changed.error;
      if(changed.data.user?.id!==actor){commitIdentity({phase:'invalidated'});return;}

      // A successful password update is not permission to sign out a later
      // account. Check the actor again before starting existing sign-out flow.
      const after=await supabase.auth.getUser().catch(()=>null);
      if(!active())return;
      if(!after||after.error){commitIdentity({phase:'saved-signout-error',actorId:actor});return;}
      if(after.data.user?.id!==actor){commitIdentity({phase:'invalidated'});return;}
      commitIdentity({phase:'signing-out',actorId:actor});
      try {
        const result=await supabase.auth.signOut();
        if(!mounted()||readOnlyRef.current)return;
        const phase=identityRef.current.phase;
        if(phase==='invalidated')return;
        if(result.error||phase!=='signed-out'){
          commitIdentity({phase:'saved-signout-error',actorId:actor});
          return;
        }
      }catch{
        if(mounted()&&identityRef.current.phase!=='invalidated')commitIdentity({phase:'saved-signout-error',actorId:actor});
        return;
      }

      try { sessionStorage.removeItem('password_recovery_active'); } catch {}
      router.replace('/login?success=password-reset');
    } catch (err: any) {
      if(!active())return;
      setMessage({ 
        type: 'error', 
        text: formatAuthError(err, t('failureDefault'))
      });
    } finally {
      if(mounted()){busy.current=false;setLoading(false);}
    }
  };

  if (identity.phase==='checking') {
    return (
      <AuthCard crumb={t('crumb')} icon={Loader2} iconClassName="animate-spin" title={t('verifying')} subtitle={t('pleaseWait')} />
    );
  }

  if(identity.phase==='signing-out'||identity.phase==='signed-out'){
    return <div role="status"><AuthCard crumb={t('crumb')} icon={Loader2} iconClassName="animate-spin" title={t('saving')} subtitle={t('pleaseWait')}/></div>;
  }
  if(identity.phase==='saved-signout-error'){
    return <AuthCard crumb={t('crumb')} icon={AlertCircle} tone="error" title={t('savedSignoutTitle')} subtitle={t('savedSignoutError')}>
      <Link href="/login" className={authPrimaryButtonClass}>{tShared('backToLogin')}</Link>
    </AuthCard>;
  }
  if (identity.phase!=='ready') {
    return (
      <AuthCard
        crumb={t('crumb')}
        icon={AlertCircle}
        tone="error"
        title={t(identity.phase==='invalidated'?'sessionChangedTitle':'invalidTitle')}
        subtitle={t(identity.phase==='invalidated'?'sessionChangedSubtitle':'invalidSubtitle')}
      >
        <p className="text-xs text-fg-3 leading-relaxed">
          {t(identity.phase==='invalidated'?'sessionChangedBody':'invalidBody')}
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

