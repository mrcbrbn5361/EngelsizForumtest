'use client';

import React,{useState,useEffect,useLayoutEffect,useRef,Suspense} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import {useTranslations} from 'next-intl';
import {supabase} from '@/lib/supabase';
import {sanitizeRedirectPath} from '@/lib/auth-utils';
import {rememberCookieString} from '@/lib/session-persistence';
import {useFormatAuthError} from '@/components/auth/use-auth-error';
import {VerifyEmailNotice} from '@/components/auth/verify-email-notice';
import {AuthCard,AuthAlert,authInputClass,authLabelClass,authPrimaryButtonClass,authSecondaryLinkClass} from '@/components/auth/auth-card';
import {PasswordField} from '@/components/auth/password-field';
import {useAuth} from '@/components/providers/auth-provider';
import Link from 'next/link';
import {LogIn,Mail,Loader2,ShieldCheck} from 'lucide-react';

export default function LoginPage(){const t=useTranslations('auth.login');return <Suspense fallback={<div className="ef-state" role="status">{t('preparing')}</div>}><LoginForm/></Suspense>;}
function LoginForm(){
 const t=useTranslations('auth.login'),shared=useTranslations('auth.shared'),resetText=useTranslations('auth.resetPassword'),formatAuthError=useFormatAuthError();
 const {user,loading:authLoading}=useAuth(),router=useRouter(),params=useSearchParams();
 const destination=sanitizeRedirectPath(params.get('returnTo')||params.get('redirect')||params.get('redirectTo'),'/');
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[remember,setRemember]=useState(true),[busy,setBusy]=useState<'password'|'google'|null>(null),[error,setError]=useState(''),[unconfirmedEmail,setUnconfirmedEmail]=useState<string|null>(null);
 const pending=useRef(false);
 const errorFeedbackRef=useRef<HTMLDivElement>(null),verificationFeedbackRef=useRef<HTMLElement>(null);
 const pendingFeedback=useRef<{kind:'error'|'verification';origin:HTMLElement|null}|null>(null);
 // Native disabled controls lose focus during authentication. Restore keyboard
 // orientation to the actual feedback once it is rendered, unless the user
 // deliberately moved to another control while the request was pending.
 useLayoutEffect(()=>{
  const request=pendingFeedback.current;
  if(busy||!request)return;
  pendingFeedback.current=null;
  if(authLoading||user)return;
  if(document.activeElement!==document.body&&document.activeElement!==request.origin)return;
  (request.kind==='verification'?verificationFeedbackRef.current:errorFeedbackRef.current)?.focus();
 },[busy,error,unconfirmedEmail,user,authLoading]);
 const callbackError=Boolean(params.get('error')),success=params.get('success')==='password-reset';
 useEffect(()=>{if(!authLoading&&user)router.replace(destination);},[user,authLoading,router,destination]);
 const saveRemember=()=>{document.cookie=rememberCookieString(remember,window.location.protocol==='https:');};
 const handleLogin=async(e:React.FormEvent)=>{
  e.preventDefault();if(pending.current)return;
  const origin=document.activeElement instanceof HTMLElement?document.activeElement:null;
  pending.current=true;pendingFeedback.current=null;setBusy('password');setError('');setUnconfirmedEmail(null);
  try{saveRemember();const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;router.replace(destination);}
  catch(err:any){
    if(err?.code==='email_not_confirmed'||/email not confirmed/i.test(err?.message||'')){
      pendingFeedback.current={kind:'verification',origin};setUnconfirmedEmail(email.trim());
    }else{
      pendingFeedback.current={kind:'error',origin};
      const reason=formatAuthError(err?.code==='invalid_credentials'?'Invalid login credentials':err,t('failureDefault'));
      setError(t('failure',{reason}));
    }
  }
  finally{pending.current=false;setBusy(null);}
 };
 const google=async()=>{
  if(pending.current)return;
  const origin=document.activeElement instanceof HTMLElement?document.activeElement:null;
  pending.current=true;pendingFeedback.current=null;setBusy('google');setError('');
  try{saveRemember();const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:`${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`}});if(error)throw error;}
  catch(err){pendingFeedback.current={kind:'error',origin};setError(t('googleFailure',{reason:formatAuthError(err,t('googleFailureDefault'))}));}
  finally{pending.current=false;setBusy(null);}
 };
 const registrationHref='/register?returnTo='+encodeURIComponent(destination);
 return <AuthCard crumb={t('breadcrumb')} icon={LogIn} title={t('heading')} subtitle={t('subtitle')}>
  {success&&!error&&<AuthAlert type="success">{resetText('successNotice')}</AuthAlert>}
  {(error||callbackError)&&<AuthAlert type="error" id="login-error" focusRef={errorFeedbackRef}>{error||t('callbackError')}</AuthAlert>}
  {unconfirmedEmail&&<VerifyEmailNotice email={unconfirmedEmail} startWithCooldown={false} destination={destination} focusRef={verificationFeedbackRef}/>}
  <form onSubmit={handleLogin} aria-busy={busy==='password'} className="space-y-4">
   <div className="space-y-2"><label htmlFor="login-email" className={authLabelClass}>{shared('emailLabel')} <span aria-hidden="true">*</span></label><div className="relative"><Mail size={18} aria-hidden="true" className="ef-auth-field-icon"/><input id="login-email" type="email" autoComplete="email" value={email} onChange={e=>{setEmail(e.target.value);setError('');setUnconfirmedEmail(null);}} className={authInputClass} placeholder={shared('emailPlaceholder')} required disabled={Boolean(busy)} aria-describedby={error?'login-error':undefined}/></div></div>
   <div className="space-y-2"><div className="ef-auth-labelrow"><label htmlFor="login-password" className={authLabelClass}>{shared('passwordLabel')} <span aria-hidden="true">*</span></label><Link className="ef-text-link" href="/auth/forgot-password">{t('forgotPassword')}</Link></div><PasswordField id="login-password" value={password} onChange={v=>{setPassword(v);setError('');}} autoComplete="current-password" disabled={Boolean(busy)} describedBy={error?'login-error':undefined}/></div>
   <label className="ef-auth-check"><input type="checkbox" id="remember" checked={remember} onChange={e=>setRemember(e.target.checked)} aria-describedby="remember-hint" disabled={Boolean(busy)}/><span>{t('remember')}</span></label>
   <p id="remember-hint" className="text-sm text-fg-4">{t('rememberHint')}</p>
   <button type="submit" disabled={Boolean(busy)||authLoading} className={authPrimaryButtonClass}>{busy==='password'?<Loader2 size={18} className="animate-spin" aria-hidden="true"/>:<LogIn size={18} aria-hidden="true"/>}{busy==='password'?t('submitting'):t('submit')}</button>
  </form>
  <div className="ef-auth-divider"><span>{t('alternative')}</span></div>
  <button type="button" className="ef-secondary w-full" onClick={google} disabled={Boolean(busy)||authLoading}>{busy==='google'?<Loader2 size={18} className="animate-spin" aria-hidden="true"/>:<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.87 0-5.3-1.94-6.17-4.54H2.18v2.85A11 11 0 0012 23z"/><path fill="#FBBC05" d="M5.83 14.1a6.6 6.6 0 010-4.2V7.05H2.18a11 11 0 000 9.9l3.65-2.85z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.64l3.15-3.15C17.46 2.08 14.96 1 12 1A11 11 0 002.18 7.05L5.83 9.9A6.52 6.52 0 0112 5.38z"/></svg>}{t('google')}</button>
  <p className="text-center text-sm text-fg-3">{t('noAccount')} <Link href={registrationHref} className={authSecondaryLinkClass}>{t('signUpNow')}</Link></p>
  <p className="ef-auth-security"><ShieldCheck size={18} aria-hidden="true"/>{t('securityHint')}</p>
 </AuthCard>;
}
