'use client';

import React,{useState,useEffect,useLayoutEffect,useRef,Suspense} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import {useTranslations} from 'next-intl';
import {supabase} from '@/lib/supabase';
import {useAuth} from '@/components/providers/auth-provider';
import {useFormatAuthError} from '@/components/auth/use-auth-error';
import {VerifyEmailNotice} from '@/components/auth/verify-email-notice';
import {PasswordField} from '@/components/auth/password-field';
import {AuthCard,AuthAlert,authInputClass,authLabelClass,authPrimaryButtonClass,authSecondaryLinkClass} from '@/components/auth/auth-card';
import {PASSWORD_MIN_LENGTH,validatePasswordStrength,sanitizeRedirectPath} from '@/lib/auth-utils';
import Link from 'next/link';
import { UserPlus,Mail,User,Loader2,CheckCircle2,Circle } from 'lucide-react';

export default function RegisterPage(){return <Suspense fallback={<div className="ef-state" role="status">…</div>}><RegisterForm/></Suspense>;}
function RegisterForm(){
 const t=useTranslations('auth.register'),shared=useTranslations('auth.shared'),rulesT=useTranslations('auth.resetPassword'),errors=useTranslations('auth.errors'),formatAuthError=useFormatAuthError();
 const {user,loading:authLoading,readOnly}=useAuth(),router=useRouter(),params=useSearchParams();
 const destination=sanitizeRedirectPath(params.get('returnTo')||params.get('redirect')||params.get('redirectTo'),'/discussions');
 const [username,setUsername]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[terms,setTerms]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[pendingEmail,setPendingEmail]=useState<string|null>(null);
 const busy=useRef(false),mounted=useRef(true);
 const errorFeedback=useRef<HTMLDivElement>(null),verificationFeedback=useRef<HTMLElement>(null);
 const pendingFeedback=useRef<{kind:'error'|'verification';origin:HTMLElement|null}|null>(null);
 const cleanUsername=username.trim().toLowerCase().replace(/[^a-z0-9_]/g,'');
 const strength=validatePasswordStrength(password);
 const invalidUsername=Boolean(username&&username.trim()!==cleanUsername);
 useLayoutEffect(()=>{mounted.current=true;return()=>{mounted.current=false;pendingFeedback.current=null;};},[]);
 useLayoutEffect(()=>{
  const request=pendingFeedback.current;
  if(!request||loading||authLoading)return;
  pendingFeedback.current=null;
  if(user)return;
  if(document.activeElement!==document.body&&document.activeElement!==request.origin)return;
  (request.kind==='verification'?verificationFeedback.current:errorFeedback.current)?.focus();
 },[loading,error,pendingEmail,user,authLoading]);
 useEffect(()=>{if(!authLoading&&user)router.replace(destination);},[user,authLoading,router,destination]);
 const register=async(e:React.FormEvent)=>{
  e.preventDefault();if(readOnly||busy.current)return;
  const origin=document.activeElement instanceof HTMLElement?document.activeElement:null;
  pendingFeedback.current=null;setError('');
  const fail=(message:string)=>{
   pendingFeedback.current={kind:'error',origin};
   setError(message);
   // Repeated synchronous validation may produce the same rendered error.
   if(error===message&&errorFeedback.current&&document.activeElement===origin){
    pendingFeedback.current=null;errorFeedback.current.focus();
   }
  };
  if(!terms){fail(t('termsRequired'));return;}
  if(cleanUsername.length<3){fail(t('usernameTooShort'));return;}
  if(invalidUsername){fail(t('usernameFormat'));return;}
  if(!strength.isValid){fail([!strength.hasLength?errors('passwordTooShort',{min:PASSWORD_MIN_LENGTH}):'',!strength.hasNumberOrSpecial?errors('passwordNeedsNumberOrSpecial'):''].filter(Boolean).join(' '));return;}
  busy.current=true;setLoading(true);
  try{
   const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:`${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,data:{username:cleanUsername,full_name:username.trim()}}});
   if(!mounted.current)return;
   if(error)throw error;
   setPassword('');
   if(data.session)router.replace(destination);
   else{pendingFeedback.current={kind:'verification',origin};setPendingEmail(email.trim());}
  }catch(err){if(mounted.current)fail(t('failure',{reason:formatAuthError(err,t('failureDefault'))}));}
  finally{busy.current=false;if(mounted.current)setLoading(false);}
 };
 return <AuthCard crumb={t('breadcrumb')} icon={UserPlus} title={t('heading')} subtitle={t('subtitle')}>
  {pendingEmail?<VerifyEmailNotice email={pendingEmail} destination={destination} focusRef={verificationFeedback}/>:<form className="space-y-4" onSubmit={register} aria-busy={loading}>
   {readOnly&&<p className="ef-preview-note">{shared('previewReadOnly')}</p>}
   {error&&<AuthAlert type="error" id="register-error" focusRef={errorFeedback}>{error}</AuthAlert>}
   <div className="space-y-2"><label htmlFor="reg-username" className={authLabelClass}>{t('usernameLabel')} <span aria-hidden="true">*</span></label><div className="relative"><User className="ef-auth-field-icon" size={18} aria-hidden="true"/><input id="reg-username" type="text" value={username} onChange={e=>{setUsername(e.target.value);setError('');}} autoComplete="username" required minLength={3} maxLength={30} className={authInputClass} placeholder={t('usernamePlaceholder')} aria-describedby="username-hint" aria-invalid={invalidUsername||undefined} disabled={loading}/></div><p id="username-hint" className="text-sm text-fg-4">{t('usernameFormat')}</p></div>
   <div className="space-y-2"><label htmlFor="reg-email" className={authLabelClass}>{shared('emailLabel')} <span aria-hidden="true">*</span></label><div className="relative"><Mail className="ef-auth-field-icon" size={18} aria-hidden="true"/><input id="reg-email" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder={t('emailPlaceholder')} autoComplete="email" required className={authInputClass} disabled={loading}/></div></div>
   <div className="space-y-2"><label htmlFor="reg-password" className={authLabelClass}>{shared('passwordLabel')} <span aria-hidden="true">*</span></label><PasswordField id="reg-password" value={password} onChange={setPassword} minLength={PASSWORD_MIN_LENGTH} autoComplete="new-password" describedBy="registration-rules" disabled={loading}/>
    <ul id="registration-rules" className="ef-auth-rules" aria-label={rulesT('rulesAria')}>{[{ok:strength.hasLength,text:rulesT('ruleMinLength',{min:PASSWORD_MIN_LENGTH})},{ok:strength.hasNumberOrSpecial,text:rulesT('ruleNumberOrSpecial')}].map(r=><li key={r.text} data-met={r.ok}>{r.ok?<CheckCircle2 size={17} aria-hidden="true"/>:<Circle size={17} aria-hidden="true"/>}<span>{r.text}<span className="sr-only"> {r.ok?rulesT('ruleMet'):rulesT('ruleUnmet')}</span></span></li>)}</ul>
   </div>
   <div className="space-y-2">
    <div className="ef-auth-check"><input type="checkbox" id="terms" checked={terms} onChange={e=>setTerms(e.target.checked)} required disabled={loading} aria-describedby="registration-policy-note"/><label htmlFor="terms">{t.rich('terms',{terms:chunks=><>{chunks}</>,privacy:chunks=><>{chunks}</>})}</label></div>
    <p id="registration-policy-note" className="text-sm text-fg-4">{t('policyNote')}</p>
    <div className="flex flex-wrap gap-2"><Link href="/terms" target="_blank" rel="noopener noreferrer" className="ef-secondary">{t('termsLink')} <span aria-hidden="true">↗</span><span className="sr-only"> {t('newTab')}</span></Link><Link href="/privacy" target="_blank" rel="noopener noreferrer" className="ef-secondary">{t('privacyLink')} <span aria-hidden="true">↗</span><span className="sr-only"> {t('newTab')}</span></Link></div>
   </div>
   <button type="submit" className={authPrimaryButtonClass} disabled={readOnly||loading||authLoading}>{loading?<Loader2 size={18} className="animate-spin" aria-hidden="true"/>:<UserPlus size={18} aria-hidden="true"/>}{loading?t('submitting'):t('submit')}</button>
  </form>}
  <p className="text-center text-sm text-fg-3">{t('hasAccount')} <Link href={'/login?returnTo='+encodeURIComponent(destination)} className={authSecondaryLinkClass}>{t('signIn')}</Link></p>
 </AuthCard>;
}
