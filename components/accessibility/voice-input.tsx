'use client';

import {useLayoutEffect,useRef,useState} from 'react';
import {Mic,MicOff} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';
import {useIntlLocale} from '@/hooks/use-locale-format';
interface VoiceInputProps{onTranscript:(text:string)=>void;lang?:string;label?:string;disabled?:boolean}
type Phase='idle'|'starting'|'listening'|'stopping';
type RecognitionSession={instance:any;phase:Exclude<Phase,'idle'>};
/** Explicit, one-shot browser recognition; each attempt owns its native callbacks until end. */
export function VoiceInput({onTranscript,lang,label,disabled=false}:VoiceInputProps){
 const tx=useUiText(),locale=useIntlLocale(),title=label||tx('Sesle yaz','Dictate text');
 const [supported,setSupported]=useState<boolean|null>(null),[phase,setPhase]=useState<Phase>('idle'),[left,setLeft]=useState(30),[feedback,setFeedback]=useState('');
 const ref=useRef<RecognitionSession|null>(null),callback=useRef(onTranscript),timer=useRef<ReturnType<typeof setInterval>|null>(null),buttonRef=useRef<HTMLButtonElement>(null),cancelRef=useRef<HTMLButtonElement>(null);
 callback.current=onTranscript;
 const listening=phase==='listening',pending=phase==='starting'||phase==='stopping';
 const clearTimer=()=>{if(timer.current){clearInterval(timer.current);timer.current=null;}};
 const active=(session:RecognitionSession)=>ref.current===session;
 const release=(session:RecognitionSession)=>{
  if(!active(session))return false;
  ref.current=null;clearTimer();
  if(document.activeElement===cancelRef.current)buttonRef.current?.focus();
  setPhase('idle');return true;
 };
 const abort=(session:RecognitionSession)=>{try{session.instance.abort()}catch{}};
 useLayoutEffect(()=>{
  setSupported(Boolean((window as any).SpeechRecognition||(window as any).webkitSpeechRecognition));
  setPhase('idle');setFeedback('');
  return()=>{const session=ref.current;ref.current=null;clearTimer();if(session)abort(session);};
 // Changing permissions/locale retires the existing instance before any further callback.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[lang,locale,disabled]);
 const cancelPending=()=>{
  const session=ref.current;
  if(disabled||!session||session.phase==='listening'||!release(session))return;
  abort(session);setFeedback(tx('Sesle yazma iptal edildi.','Dictation cancelled.'));
 };
 const stop=(session:RecognitionSession,limit=false)=>{
  if(!active(session)||session.phase==='stopping')return;
  if(session.phase==='starting'){
   if(release(session)){abort(session);setFeedback(limit?tx('30 saniyelik süre doldu.','The 30-second limit was reached.'):tx('Sesle yazma iptal edildi.','Dictation cancelled.'));}
   return;
  }
  session.phase='stopping';clearTimer();setPhase('stopping');
  setFeedback(limit?tx('30 saniyelik süre doldu; metin tamamlanıyor.','The 30-second limit was reached; finishing dictation.'):tx('Sesle yazma tamamlanıyor…','Finishing dictation…'));
  // Same native instance can still deliver its final speech result after stop().
  try{session.instance.stop()}catch{
   if(release(session)){abort(session);setFeedback(tx('Sesle yazma tamamlanamadı.','Dictation could not finish.'));}
  }
 };
 const toggle=()=>{
  if(disabled||supported!==true)return;
  const current=ref.current;if(current){if(current.phase==='listening')stop(current);return;}
  const Ctor=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  if(!Ctor)return;
  let session:RecognitionSession|null=null;setFeedback('');
  try{
   const instance=new Ctor();session={instance,phase:'starting'};const owned=session;ref.current=owned;
   instance.continuous=false;instance.interimResults=false;instance.lang=lang||locale;
   setPhase('starting');setLeft(30);setFeedback(tx('Sesle yazma başlatılıyor…','Starting dictation…'));
   instance.onstart=()=>{
    if(active(owned)&&owned.phase==='starting'){owned.phase='listening';setPhase('listening');}
   };
   instance.onresult=(e:any)=>{
    if(!active(owned)||owned.phase==='starting')return;
    const text=e.results?.[0]?.[0]?.transcript;
    if(text){callback.current(text);setFeedback(tx('Ses metne dönüştürüldü.','Speech converted to text.'));}
    // One-shot recognition is ending, but native onend has not happened yet.
    // Do not invite another start or discard a legitimate final callback.
    owned.phase='stopping';clearTimer();setPhase('stopping');
   };
   instance.onerror=(e:any)=>{
    if(!release(owned))return;
    abort(owned);
    setFeedback(e.error==='aborted'?'':e.error==='not-allowed'?tx('Mikrofon erişimi reddedildi.','Microphone access denied.'):tx('Ses algılanamadı. Tekrar deneyin.','Speech was not recognized. Try again.'));
   };
   instance.onend=()=>{
    if(!release(owned))return;
    setFeedback(previous=>{
     if(previous===tx('30 saniyelik süre doldu; metin tamamlanıyor.','The 30-second limit was reached; finishing dictation.'))return tx('30 saniyelik süre doldu.','The 30-second limit was reached.');
     if(previous===tx('Sesle yazma tamamlanıyor…','Finishing dictation…')||previous===tx('Sesle yazma başlatılıyor…','Starting dictation…'))return tx('Dinleme sona erdi.','Dictation stopped.');
     return previous;
    });
   };
   instance.start();
   // Keep the existing 30 seconds from the explicit start request, including
   // any engine startup delay; a pending recognizer is cancellable throughout.
   if(active(owned)&&owned.phase!=='stopping'){
    const end=Date.now()+30000;timer.current=setInterval(()=>{
     if(!active(owned)||owned.phase==='stopping')return;
     const remaining=Math.max(0,Math.ceil((end-Date.now())/1000));setLeft(remaining);if(!remaining)stop(owned,true);
    },1000);
   }
  }catch{
   if(session&&release(session))abort(session);
   setFeedback(tx('Sesle yazma başlatılamadı.','Could not start dictation.'));
  }
 };
 const pendingText=phase==='starting'?tx('Başlatılıyor…','Starting…'):tx('Tamamlanıyor…','Finishing…');
 const buttonText=pending?pendingText:listening?tx('Durdur','Stop')+ ` (${left}s)`:title;
 return <div className="ef-voice-dictation">
  <button ref={buttonRef} type="button" className="ef-profile-secondary" disabled={disabled||supported!==true} aria-disabled={pending||undefined} aria-busy={pending||undefined} aria-pressed={listening} aria-label={pending?pendingText:listening?tx('Dinlemeyi durdur','Stop dictation'):title} onClick={toggle}>{listening?<MicOff size={18} aria-hidden="true"/>:<Mic size={18} aria-hidden="true"/>}<span>{buttonText}</span></button>
  {pending&&!disabled&&<button ref={cancelRef} type="button" className="ef-profile-secondary" onClick={cancelPending}>{tx('Sesle yazmayı iptal et','Cancel dictation')}</button>}
  {supported===false&&!disabled&&<small>{tx('Bu tarayıcı konuşmayı metne çevirmeyi desteklemiyor.','This browser does not support speech recognition.')}</small>}
  <span className={listening?'sr-only':'ef-subtle'} role="status">{listening?tx('Dinleniyor.','Listening.'):feedback}</span>
 </div>
}
