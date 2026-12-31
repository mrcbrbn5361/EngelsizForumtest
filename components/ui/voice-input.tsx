'use client';

import React,{useState,useEffect,useRef,useId} from 'react';
import {Mic,MicOff,Volume2,Square,Trash2} from 'lucide-react';
import {useIntlLocale} from '@/hooks/use-locale-format';
import {useUiText} from '@/hooks/use-ui-text';

interface VoiceInputProps{onTranscript:(text:string)=>void;onAudioRecorded?:(audioUrl:string,durationSec:number)=>void;label?:string;className?:string;allowRecording?:boolean;}
export function VoiceInput({onTranscript,onAudioRecorded,label,className='',allowRecording=true}:VoiceInputProps){
 const ui=useUiText(),locale=useIntlLocale(),labelId=useId(),descriptionId=useId();
 const [supported,setSupported]=useState(false),[listening,setListening]=useState(false),[remaining,setRemaining]=useState(30),[recording,setRecording]=useState(false),[seconds,setSeconds]=useState(0),[audioUrl,setAudioUrl]=useState<string|null>(null),[status,setStatus]=useState(''),[error,setError]=useState('');
 const recognition=useRef<any>(null),recorder=useRef<MediaRecorder|null>(null),timer=useRef<ReturnType<typeof setInterval>|null>(null),audioTimer=useRef<ReturnType<typeof setInterval>|null>(null),stream=useRef<MediaStream|null>(null);
 const chunks=useRef<Blob[]>([]),started=useRef(0),audioObject=useRef<string|null>(null),mounted=useRef(true),transcriptRef=useRef(onTranscript),recordedRef=useRef(onAudioRecorded);
 transcriptRef.current=onTranscript;recordedRef.current=onAudioRecorded;
 const clearTimer=()=>{if(timer.current)clearInterval(timer.current);timer.current=null;};
 const stopTracks=()=>{stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;};
 useEffect(()=>{
   mounted.current=true;setSupported(Boolean((window as any).SpeechRecognition||(window as any).webkitSpeechRecognition));
   return()=>{mounted.current=false;clearTimer();if(audioTimer.current)clearInterval(audioTimer.current);try{recognition.current?.abort();}catch{};recognition.current=null;stopTracks();if(audioObject.current)URL.revokeObjectURL(audioObject.current);};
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
  if(recording)return;setError('');
  try{
   const r=new API();recognition.current=r;r.lang=locale;r.continuous=true;r.interimResults=false;
   r.onstart=()=>{setListening(true);setRemaining(30);setStatus(ui('Dinleniyor. Konuşabilirsiniz.','Listening. You can speak now.'));const end=Date.now()+30000;clearTimer();timer.current=setInterval(()=>{const left=Math.max(0,Math.ceil((end-Date.now())/1000));setRemaining(left);if(!left)stopDictation();},250);};
   r.onresult=(event:any)=>{let text='';for(let i=event.resultIndex;i<event.results.length;i++)if(event.results[i].isFinal!==false)text+=event.results[i][0].transcript;if(text.trim()){transcriptRef.current(text.trim());setStatus(ui('Metin eklendi.','Text added.'));}};
   r.onerror=()=>{stopDictation(false);setError(ui('Sesle yazma başlatılamadı veya mikrofon izni verilmedi.','Dictation could not start or microphone access was denied.'));};
   r.onend=()=>{if(recognition.current===r){clearTimer();recognition.current=null;setListening(false);}};
   r.start();
  }catch{stopDictation(false);setError(ui('Sesle yazma kullanılamıyor.','Dictation is unavailable.'));}
 };
 const stopRecording=()=>{
  if(recorder.current?.state==='recording')recorder.current.stop();if(audioTimer.current)clearInterval(audioTimer.current);audioTimer.current=null;stopTracks();setRecording(false);
 };
 const record=async()=>{
  if(!allowRecording)return;if(recording){stopRecording();return;}if(listening)return;
  setError('');
  try{
   if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error();
   const s=await navigator.mediaDevices.getUserMedia({audio:true});if(!mounted.current){s.getTracks().forEach(tr=>tr.stop());return;}
   stream.current=s;const r=new MediaRecorder(s);recorder.current=r;chunks.current=[];started.current=Date.now();
   r.ondataavailable=e=>{if(e.data.size)chunks.current.push(e.data);};
   r.onstop=()=>{if(!mounted.current)return;const duration=Math.max(1,Math.round((Date.now()-started.current)/1000));setSeconds(duration);if(audioObject.current)URL.revokeObjectURL(audioObject.current);const url=URL.createObjectURL(new Blob(chunks.current,{type:r.mimeType||'audio/webm'}));audioObject.current=url;setAudioUrl(url);recordedRef.current?.(url,duration);setStatus(ui('Ses kaydı hazır.','Audio recording is ready.'));stopTracks();};
   r.start();setSeconds(0);setRecording(true);setStatus(ui('Ses kaydı başladı.','Recording started.'));audioTimer.current=setInterval(()=>{const t=Math.floor((Date.now()-started.current)/1000);setSeconds(t);if(t>=120)stopRecording();},500);
  }catch{stopTracks();setError(ui('Mikrofon izni verilmedi veya kayıt desteklenmiyor.','Microphone access was denied or recording is not supported.'));}
 };
 const clear=()=>{if(audioObject.current)URL.revokeObjectURL(audioObject.current);audioObject.current=null;setAudioUrl(null);setSeconds(0);setStatus(ui('Ses kaydı silindi.','Audio recording removed.'));};
 return <section className={'ef-voice-input '+className} aria-labelledby={labelId}>
  <div className="ef-voice-title" id={labelId}><Volume2 size={19} aria-hidden="true"/><strong>{label||ui('Sesle yaz','Dictate text')}</strong></div>
  <p id={descriptionId}>{ui('Mikrofon izninizle konuşmayı metne dönüştürün. Metni yayımlamadan önce kontrol edin.','Convert speech to text with your microphone permission. Review the text before publishing.')}</p>
  {status&&<p role="status" className="sr-only">{status}</p>}{error&&<p role="alert" className="ef-resource-notice">{error}</p>}
  <div className="ef-voice-actions"><button type="button" className="ef-secondary" aria-pressed={listening} aria-describedby={descriptionId} onClick={dictate} disabled={!supported||recording}>{listening?<MicOff size={18} aria-hidden="true"/>:<Mic size={18} aria-hidden="true"/>}{listening?ui('Dinlemeyi durdur','Stop dictation'):ui('Sesle yaz','Start dictation')}</button>
   {listening&&<span className="ef-voice-time">{ui('Kalan süre','Time left')}: {remaining}s</span>}
   {allowRecording&&<button type="button" className="ef-secondary" aria-pressed={recording} onClick={record} disabled={listening}>{recording?<Square size={18} aria-hidden="true"/>:<Mic size={18} aria-hidden="true"/>}{recording?ui('Kaydı bitir','Stop recording'):ui('Ses kaydı al','Record audio')}</button>}
   {allowRecording&&recording&&<span className="ef-voice-time">{ui('Kayıt','Recording')}: {seconds}s</span>}
  </div>
  {!supported&&<p>{ui('Bu tarayıcı sesle yazmayı desteklemiyor. Klavye ile devam edebilirsiniz.','This browser does not support dictation. You can continue typing.')}</p>}
  {allowRecording&&audioUrl&&<div className="ef-voice-actions"><audio controls src={audioUrl} aria-label={ui('Yerel ses kaydı önizlemesi','Local audio recording preview')}/><button type="button" className="ef-secondary" onClick={clear}><Trash2 size={16} aria-hidden="true"/>{ui('Kaydı sil','Remove recording')}</button></div>}
 </section>;
}
