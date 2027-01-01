'use client';

import React,{useState,useEffect,useRef,useId} from 'react';
import {Mic,MicOff,Volume2} from 'lucide-react';
import {useIntlLocale} from '@/hooks/use-locale-format';
import {useUiText} from '@/hooks/use-ui-text';

interface VoiceInputProps{onTranscript:(text:string)=>void;label?:string;className?:string;}
export function VoiceInput({onTranscript,label,className=''}:VoiceInputProps){
 const ui=useUiText(),locale=useIntlLocale(),labelId=useId(),descriptionId=useId();
 const [supported,setSupported]=useState(false),[listening,setListening]=useState(false),[remaining,setRemaining]=useState(30),[status,setStatus]=useState(''),[error,setError]=useState('');
 const recognition=useRef<any>(null),timer=useRef<ReturnType<typeof setInterval>|null>(null);
 const mounted=useRef(true),transcriptRef=useRef(onTranscript);
 transcriptRef.current=onTranscript;
 const clearTimer=()=>{if(timer.current)clearInterval(timer.current);timer.current=null;};
 useEffect(()=>{
   mounted.current=true;setSupported(Boolean((window as any).SpeechRecognition||(window as any).webkitSpeechRecognition));
   return()=>{mounted.current=false;clearTimer();try{recognition.current?.abort();}catch{};recognition.current=null;};
 },[]);
 const stopDictation=(announce=true)=>{
  clearTimer();const r=recognition.current;recognition.current=null;
  if(r)try{r.stop();}catch{}
  if(mounted.current){setListening(false);if(announce)setStatus(ui('Dinleme sona erdi.','Dictation stopped.'));}
 };
 const dictate=()=>{
  if(listening){stopDictation();return;}
  const API=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  if(!API){setError(ui('Tarayıcı sesle yazmayı desteklemiyor.','Your browser does not support dictation.'));return;}
  setError('');
  try{
   const r=new API();recognition.current=r;r.lang=locale;r.continuous=true;r.interimResults=false;
   r.onstart=()=>{setListening(true);setRemaining(30);setStatus(ui('Dinleniyor. Konuşabilirsiniz.','Listening. You can speak now.'));const end=Date.now()+30000;clearTimer();timer.current=setInterval(()=>{const left=Math.max(0,Math.ceil((end-Date.now())/1000));setRemaining(left);if(!left)stopDictation();},250);};
   r.onresult=(event:any)=>{let text='';for(let i=event.resultIndex;i<event.results.length;i++)if(event.results[i].isFinal!==false)text+=event.results[i][0].transcript;if(text.trim()){transcriptRef.current(text.trim());setStatus(ui('Metin eklendi.','Text added.'));}};
   r.onerror=()=>{stopDictation(false);setError(ui('Sesle yazma başlatılamadı veya mikrofon izni verilmedi.','Dictation could not start or microphone access was denied.'));};
   r.onend=()=>{if(recognition.current===r){clearTimer();recognition.current=null;setListening(false);}};
   r.start();
  }catch{stopDictation(false);setError(ui('Sesle yazma kullanılamıyor.','Dictation is unavailable.'));}
 };
 return <section className={'ef-voice-input '+className} aria-labelledby={labelId}>
  <div className="ef-voice-title" id={labelId}><Volume2 size={19} aria-hidden="true"/><strong>{label||ui('Sesle yaz','Dictate text')}</strong></div>
  <p id={descriptionId}>{ui('Mikrofon izninizle konuşmayı metne dönüştürün. Metni yayımlamadan önce kontrol edin.','Convert speech to text with your microphone permission. Review the text before publishing.')}</p>
  {status&&<p role="status" className="sr-only">{status}</p>}{error&&<p role="alert" className="ef-resource-notice">{error}</p>}
  <div className="ef-voice-actions"><button type="button" className="ef-secondary" aria-pressed={listening} aria-describedby={descriptionId} onClick={dictate} disabled={!supported}>{listening?<MicOff size={18} aria-hidden="true"/>:<Mic size={18} aria-hidden="true"/>}{listening?ui('Dinlemeyi durdur','Stop dictation'):ui('Sesle yaz','Start dictation')}</button>
   {listening&&<span className="ef-voice-time">{ui('Kalan süre','Time left')}: {remaining}s</span>}
  </div>
  {!supported&&<p>{ui('Bu tarayıcı sesle yazmayı desteklemiyor. Klavye ile devam edebilirsiniz.','This browser does not support dictation. You can continue typing.')}</p>}
 </section>;
}
