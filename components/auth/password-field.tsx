'use client';

import {useState} from 'react';
import {Eye,EyeOff,Lock} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {authInputClass} from './auth-card';

export function PasswordField({id,value,onChange,autoComplete,minLength,disabled,describedBy,invalid=false}:{id:string;value:string;onChange:(value:string)=>void;autoComplete:'current-password'|'new-password';minLength?:number;disabled?:boolean;describedBy?:string;invalid?:boolean}){
 const t=useTranslations('auth.resetPassword');const [shown,setShown]=useState(false);
 return <div className="ef-auth-password"><Lock size={18} aria-hidden="true" className="ef-auth-field-icon"/>
  <input id={id} type={shown?'text':'password'} value={value} onChange={e=>onChange(e.target.value)} className={authInputClass+' ef-auth-password-input'} required autoComplete={autoComplete} minLength={minLength} disabled={disabled} aria-describedby={describedBy} aria-invalid={invalid||undefined}/>
  <button type="button" className="ef-auth-reveal" aria-label={shown?t('hidePassword'):t('showPassword')} aria-pressed={shown} onClick={()=>setShown(v=>!v)} disabled={disabled}>{shown?<EyeOff size={20} aria-hidden="true"/>:<Eye size={20} aria-hidden="true"/>}</button>
 </div>;
}
