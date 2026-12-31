'use client';

import {useEffect,useRef,useState} from 'react';
import {Mic,MicOff} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';
import {useIntlLocale} from '@/hooks/use-locale-format';
interface VoiceInputProps{onTranscript:(text:string)=>void;lang?:string;label?:string;disabled?:boolean}
/** Explicit browser speech recognition, with stable callback, timeout and cleanup. */
export function VoiceInput({onTranscript,lang,label,disabled=false}:VoiceInputProps){
 const tx=useUiText(),locale=useIntlLocale(),title=label||tx('Sesle yaz','Dictate text');
 const [supported,setSupported]=useState<boolean|null>(null),[listening,setListening]=useState(false),[left,setLeft]=useState(30),[feedback,setFeedback]=useState('');
 const ref=useRef<any>(null),callback=useRef(onTranscript),timer=useRef<ReturnType<typeof setInterval>|null>(null),generation=useRef(0);
 callback.current=onTranscript;
 const finish=()=>{if(timer.current){clearInterval(timer.current);timer.current=null}setListening(false)};
 useEffect(()=>{
  const Ctor=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  setSupported(Boolean(Ctor));if(!Ctor||disabled){setListening(false);return}
  const current=++generation.current,instance=new Ctor();ref.current=instance;
  instance.continuous=false;instance.interimResults=false;instance.lang=lang||locale;
  const active=()=>current===generation.current;
  instance.onresult=(e:any)=>{if(!active())return;const text=e.results?.[0]?.[0]?.transcript;if(text){callback.current(text);setFeedback(tx('Ses metne dönüştürüldü.','Speech converted to text.'))}finish()};
  instance.onerror=(e:any)=>{if(!active())return;finish();if(e.error!=='aborted')setFeedback(e.error==='not-allowed'?tx('Mikrofon erişimi reddedildi.','Microphone access denied.'):tx('Ses algılanamadı. Tekrar deneyin.','Speech was not recognized. Try again.'))};
  instance.onend=()=>{if(active())finish()};
  return()=>{generation.current++;ref.current=null;if(timer.current){clearInterval(timer.current);timer.current=null}try{instance.abort()}catch{}};
 // Locale and explicit disabled state are the only lifecycle changes.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[lang,locale,disabled]);
 const toggle=()=>{
  if(!ref.current||disabled)return;
  if(listening){try{ref.current.stop()}catch{}finish();return}
  setFeedback('');
  try{
   ref.current.start();setListening(true);setLeft(30);let remaining=30;
   if(timer.current)clearInterval(timer.current);
   timer.current=setInterval(()=>{remaining--;setLeft(Math.max(0,remaining));if(remaining<=0){try{ref.current?.stop()}catch{}finish();setFeedback(tx('30 saniyelik süre doldu.','The 30-second limit was reached.'))}},1000)
  }catch{finish();setFeedback(tx('Sesle yazma başlatılamadı.','Could not start dictation.'))}
 };
 return <div className="ef-voice-dictation">
  <button type="button" className="ef-profile-secondary" disabled={disabled||supported!==true} aria-pressed={listening} aria-label={listening?tx('Dinlemeyi durdur','Stop dictation'):title} onClick={toggle}>{listening?<MicOff size={18} aria-hidden="true"/>:<Mic size={18} aria-hidden="true"/>}<span>{listening?tx('Durdur','Stop')+ ` (${left}s)`:title}</span></button>
  {supported===false&&!disabled&&<small>{tx('Bu tarayıcı konuşmayı metne çevirmeyi desteklemiyor.','This browser does not support speech recognition.')}</small>}
  <span className={listening?'sr-only':'ef-subtle'} role="status">{listening?tx('Dinleniyor.','Listening.'):feedback}</span>
 </div>
}
