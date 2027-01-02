'use client';

import React,{useState,useEffect,useRef,useId} from 'react';
import {Mic,MicOff,Volume2} from 'lucide-react';
import {useIntlLocale} from '@/hooks/use-locale-format';
import {useUiText} from '@/hooks/use-ui-text';

interface VoiceInputProps{onTranscript:(text:string)=>void;label?:string;className?:string;}
type Phase='idle'|'starting'|'listening'|'stopping';
type RecognitionSession={instance:any;phase:Exclude<Phase,'idle'>};
export function VoiceInput({onTranscript,label,className=''}:VoiceInputProps){
 const ui=useUiText(),locale=useIntlLocale(),labelId=useId(),descriptionId=useId();
 const [supported,setSupported]=useState(false),[phase,setPhase]=useState<Phase>('idle'),[remaining,setRemaining]=useState(30),[status,setStatus]=useState(''),[error,setError]=useState('');
 const recognition=useRef<RecognitionSession|null>(null),timer=useRef<ReturnType<typeof setInterval>|null>(null),buttonRef=useRef<HTMLButtonElement>(null),cancelRef=useRef<HTMLButtonElement>(null);
 const mounted=useRef(true),transcriptRef=useRef(onTranscript);
 transcriptRef.current=onTranscript;
 const listening=phase==='listening',pending=phase==='starting'||phase==='stopping';
 const clearTimer=()=>{if(timer.current)clearInterval(timer.current);timer.current=null;};
 const active=(session:RecognitionSession)=>mounted.current&&recognition.current===session;
 const release=(session:RecognitionSession)=>{
  if(!active(session))return false;
  recognition.current=null;clearTimer();
  if(document.activeElement===cancelRef.current)buttonRef.current?.focus();
  setPhase('idle');return true;
 };
 useEffect(()=>{
   mounted.current=true;setSupported(Boolean((window as any).SpeechRecognition||(window as any).webkitSpeechRecognition));
   return()=>{mounted.current=false;clearTimer();const session=recognition.current;recognition.current=null;try{session?.instance.abort();}catch{};};
 },[]);
 const cancelPending=()=>{
  const session=recognition.current;if(!session||session.phase==='listening'||!release(session))return;
  // Revoke this instance before abort; callbacks emitted by abort are obsolete.
  try{session.instance.abort();}catch{}
  setStatus(ui('Sesle yazma iptal edildi.','Dictation cancelled.'));
 };
 const stopDictation=(session:RecognitionSession)=>{
  if(!active(session)||session.phase!=='listening')return;
  session.phase='stopping';clearTimer();setPhase('stopping');
  setStatus(ui('Sesle yazma tamamlanıyor…','Finishing dictation…'));
  // Native stop may still deliver a final transcript. Keep this exact session
  // current until its end/error, without allowing another start in the meantime.
  try{session.instance.stop();}catch{
   if(release(session)){
    try{session.instance.abort();}catch{}
    setError(ui('Sesle yazma tamamlanamadı.','Dictation could not finish.'));
   }
  }
 };
 const dictate=()=>{
  const current=recognition.current;
  if(current){if(current.phase==='listening')stopDictation(current);return;}
  const API=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  if(!API){setError(ui('Tarayıcı sesle yazmayı desteklemiyor.','Your browser does not support dictation.'));return;}
  setError('');
  let session:RecognitionSession|null=null;
  try{
   const r=new API();session={instance:r,phase:'starting'};const owned=session;recognition.current=owned;
   setPhase('starting');setStatus(ui('Sesle yazma başlatılıyor…','Starting dictation…'));
   r.lang=locale;r.continuous=true;r.interimResults=false;
   r.onstart=()=>{
    if(!active(owned)||owned.phase!=='starting')return;
    owned.phase='listening';setPhase('listening');setRemaining(30);setStatus(ui('Dinleniyor. Konuşabilirsiniz.','Listening. You can speak now.'));
    const end=Date.now()+30000;clearTimer();timer.current=setInterval(()=>{
     if(!active(owned)||owned.phase!=='listening')return;
     const left=Math.max(0,Math.ceil((end-Date.now())/1000));setRemaining(left);if(!left)stopDictation(owned);
    },250);
   };
   r.onresult=(event:any)=>{
    if(!active(owned)||owned.phase==='starting')return;
    let text='';for(let i=event.resultIndex;i<event.results.length;i++)if(event.results[i].isFinal!==false)text+=event.results[i][0].transcript;
    if(text.trim()){transcriptRef.current(text.trim());setStatus(ui('Metin eklendi.','Text added.'));}
   };
   r.onerror=()=>{
    if(!release(owned))return;
    try{r.abort();}catch{}
    setStatus('');setError(ui('Sesle yazma başlatılamadı veya mikrofon izni verilmedi.','Dictation could not start or microphone access was denied.'));
   };
   r.onend=()=>{if(release(owned))setStatus(ui('Dinleme sona erdi.','Dictation stopped.'));};
   r.start();
  }catch{
   if(session&&release(session))try{session.instance.abort();}catch{}
   setStatus('');setError(ui('Sesle yazma kullanılamıyor.','Dictation is unavailable.'));
  }
 };
 const buttonText=phase==='starting'?ui('Başlatılıyor…','Starting…'):phase==='stopping'?ui('Tamamlanıyor…','Finishing…'):listening?ui('Dinlemeyi durdur','Stop dictation'):ui('Sesle yaz','Start dictation');
 return <section className={'ef-voice-input '+className} aria-labelledby={labelId}>
  <div className="ef-voice-title" id={labelId}><Volume2 size={19} aria-hidden="true"/><strong>{label||ui('Sesle yaz','Dictate text')}</strong></div>
  <p id={descriptionId}>{ui('Mikrofon izninizle konuşmayı metne dönüştürün. Metni yayımlamadan önce kontrol edin.','Convert speech to text with your microphone permission. Review the text before publishing.')}</p>
  {status&&<p role="status" className="sr-only">{status}</p>}{error&&<p role="alert" className="ef-resource-notice">{error}</p>}
  <div className="ef-voice-actions"><button ref={buttonRef} type="button" className="ef-secondary" aria-pressed={listening} aria-disabled={pending||undefined} aria-busy={pending||undefined} aria-describedby={descriptionId} onClick={dictate} disabled={!supported}>{listening?<MicOff size={18} aria-hidden="true"/>:<Mic size={18} aria-hidden="true"/>}{buttonText}</button>
   {pending&&<button ref={cancelRef} type="button" className="ef-secondary" onClick={cancelPending}>{ui('Sesle yazmayı iptal et','Cancel dictation')}</button>}
   {listening&&<span className="ef-voice-time">{ui('Kalan süre','Time left')}: {remaining}s</span>}
  </div>
  {!supported&&<p>{ui('Bu tarayıcı sesle yazmayı desteklemiyor. Klavye ile devam edebilirsiniz.','This browser does not support dictation. You can continue typing.')}</p>}
 </section>;
}
