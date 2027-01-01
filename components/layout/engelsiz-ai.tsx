'use client';

import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Sparkles,X,Send,Loader2,Volume2,VolumeX,Mic,MicOff,ShieldCheck,HelpCircle,Trash2} from 'lucide-react';
import {ModalSurface} from './modal-surface';
import {useUiText} from '@/hooks/use-ui-text';
import {useIntlLocale} from '@/hooks/use-locale-format';
import {useAuth} from '@/components/providers/auth-provider';
import {base64ToBlobUrl} from '@/lib/utils';

type Message={id:string;role:'user'|'model';text:string};
export function EngelsizAI({enabled=false}:{enabled?:boolean}){
 const {user,loading,readOnly}=useAuth();
 return <EngelsizAIWorkspace enabled={enabled} key={(loading?'account-loading':user?.id||'anonymous')+':'+(readOnly?'preview':'live')}/>;
}
function EngelsizAIWorkspace({enabled}:{enabled:boolean}){
 const ui=useUiText(),locale=useIntlLocale(),{user:actor,readOnly,loading:authLoading}=useAuth();
 const isPreview=()=>readOnly||document.documentElement.dataset.preview==='true';
 const [open,setOpen]=useState(false),[messages,setMessages]=useState<Message[]>([]),[draft,setDraft]=useState(''),[loading,setLoading]=useState(false),[error,setError]=useState(''),[speaking,setSpeaking]=useState<string|null>(null),[listening,setListening]=useState(false),[voiceSupported,setVoiceSupported]=useState(false);
 const chat=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),audio=useRef<HTMLAudioElement|null>(null),audioUrl=useRef<string|null>(null),ttsRequest=useRef<AbortController|null>(null),recognition=useRef<any>(null),sendRequest=useRef<AbortController|null>(null),busy=useRef(false),speechGeneration=useRef(0),sendGeneration=useRef(0),mountedRef=useRef(true);
 const welcome=ui('Merhaba! Erişilebilirlik, forum kullanımı ve haklar konusunda bilgiye ulaşmanıza yardımcı olabilirim.','Hello! I can help you find information about accessibility, using the forum, and disability rights.');
 const questions=[ui('Balthazard formülü nedir?','What is the Balthazard formula?'),ui('ÖTV muafiyetini nereden öğrenebilirim?','Where can I learn about vehicle tax exemptions?'),ui('Ekran okuyucu ayarları nasıl yapılır?','How do I set up screen reader preferences?'),ui('Forumda nasıl konu açarım?','How do I start a discussion?')];
 const stopAudio=useCallback(()=>{
  speechGeneration.current++;ttsRequest.current?.abort();ttsRequest.current=null;
  audio.current?.pause();audio.current=null;
  if(audioUrl.current)URL.revokeObjectURL(audioUrl.current);audioUrl.current=null;
  if(typeof window!=='undefined'&&'speechSynthesis' in window)window.speechSynthesis.cancel();
  setSpeaking(null);
 },[]);
 const stopListening=(discard=true)=>{const r=recognition.current;if(discard)recognition.current=null;try{if(discard)r?.abort();else r?.stop();}catch{recognition.current=null;}setListening(false);};
 useEffect(()=>{
  mountedRef.current=true;
  const show=()=>{delete document.documentElement.dataset.engelsizAiRequested;setOpen(true);};
  if(document.documentElement.dataset.engelsizAiRequested==='true')show();
  window.addEventListener('engelsiz:open-ai',show);
  setVoiceSupported(Boolean((window as any).SpeechRecognition||(window as any).webkitSpeechRecognition));
  return()=>{mountedRef.current=false;sendGeneration.current++;speechGeneration.current++;window.removeEventListener('engelsiz:open-ai',show);sendRequest.current?.abort();ttsRequest.current?.abort();audio.current?.pause();if(audioUrl.current)URL.revokeObjectURL(audioUrl.current);const r=recognition.current;recognition.current=null;try{r?.abort();}catch{};if('speechSynthesis' in window)window.speechSynthesis.cancel();};
 },[]);
 useEffect(()=>{if(open&&chat.current)chat.current.scrollTop=chat.current.scrollHeight;},[messages,loading,open]);
 const close=()=>{setOpen(false);stopAudio();stopListening();};
 const voice=()=>{
  if(isPreview()||authLoading)return;
  if(recognition.current){stopListening(false);return;}
  const API=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  if(!API)return;
  try{const r=new API();recognition.current=r;r.lang=locale;r.continuous=false;r.interimResults=false;
   r.onstart=()=>{if(recognition.current===r&&mountedRef.current)setListening(true);};r.onend=()=>{if(recognition.current!==r||!mountedRef.current)return;setListening(false);recognition.current=null;};r.onerror=()=>{if(recognition.current!==r||!mountedRef.current)return;recognition.current=null;setListening(false);setError(ui('Mikrofona erişilemedi.','Microphone access failed.'));};
   r.onresult=(event:any)=>{if(recognition.current!==r||!mountedRef.current)return;const result=String(event.results?.[0]?.[0]?.transcript||'').trim();setDraft(old=>(old+' '+result).trim().slice(0,2000));};
   r.start();
  }catch{setListening(false);setError(ui('Ses tanıma başlatılamadı.','Could not start dictation.'));}
 };
 const speak=async(id:string,text:string)=>{
  if(authLoading)return;if(speaking===id){stopAudio();return;}stopAudio();const generation=speechGeneration.current;setSpeaking(id);setError('');
  const native=()=>{if(generation!==speechGeneration.current||!mountedRef.current)return;if(!('speechSynthesis' in window)){setSpeaking(null);setError(ui('Tarayıcı seslendirmeyi desteklemiyor.','This browser does not support text-to-speech.'));return;}
   const u=new SpeechSynthesisUtterance(text);u.lang=locale;u.onend=()=>{if(generation===speechGeneration.current)setSpeaking(null);};u.onerror=()=>{if(generation===speechGeneration.current){setSpeaking(null);setError(ui('Seslendirme tamamlanamadı.','Could not read the message aloud.'));}};window.speechSynthesis.speak(u);};
  if(isPreview()||!enabled||!actor){native();return;}
  const request=new AbortController();ttsRequest.current=request;const timeout=setTimeout(()=>request.abort(),15000);
  try{const res=await fetch('/api/yeterly/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:request.signal});const data=await res.json();if(generation!==speechGeneration.current||!mountedRef.current)return;
   if(res.ok&&data.success&&data.audio_base64){const url=base64ToBlobUrl(data.audio_base64);audioUrl.current=url;const a=new Audio(url);audio.current=a;a.onended=()=>{if(generation===speechGeneration.current){setSpeaking(null);URL.revokeObjectURL(url);audioUrl.current=null;audio.current=null;}};await a.play();}else native();
  }catch{native();}finally{clearTimeout(timeout);}
 };
 const send=async(textToSend:string)=>{
  const text=textToSend.trim().slice(0,2000);if(!text||busy.current||authLoading)return;
  if(!isPreview()){
   if(!enabled||!actor){setError(ui('Canlı asistan kullanılamıyor; hesaplamalar ve rehberleri inceleyebilirsiniz.','The live assistant is unavailable; explore the calculators and guide pages.'));return;}
   if(!window.confirm(ui('Bu mesaj ve son 10 sohbet mesajı Gemini hizmetine gönderilecek. Kişisel veya sağlık bilgisi paylaşmayın. Gönderilsin mi?','This message and the last 10 chat messages will be sent to Gemini. Do not share personal or health data. Send?')))return;
  }
  stopAudio();stopListening();setError('');setDraft('');input.current?.focus();
  const user:Message={id:crypto.randomUUID(),role:'user',text};
  if(isPreview()){setMessages(prev=>[...prev,user,{id:crypto.randomUUID(),role:'model',text:ui('Bu, yalnızca arayüzü denemeniz için örnek yanıttır. Canlı AI hizmetine mesaj gönderilmedi. Hesaplamalar ve rehber sayfalarındaki bilgileri inceleyebilirsiniz.','This sample reply demonstrates the interface only. No message was sent to the live AI service. Explore the calculators and guide pages for information.')}]);return;}
  busy.current=true;const generation=++sendGeneration.current;const active=()=>mountedRef.current&&generation===sendGeneration.current;setMessages(prev=>[...prev,user]);setLoading(true);const request=new AbortController();sendRequest.current=request;const timeout=setTimeout(()=>request.abort(),30000);
  try{
   const res=await fetch('/api/copilot',{method:'POST',headers:{'Content-Type':'application/json'},signal:request.signal,body:JSON.stringify({message:text,expectedUserId:actor?.id,consent:true,history:messages.slice(-10).map(m=>({role:m.role==='model'?'ai':'user',content:m.text})),locale:locale.startsWith('en')?'en':'tr'})});const data=await res.json();
   if(!active())return;
   if(!res.ok||typeof data.text!=='string'||!data.text.trim())throw Error(res.status===429?'rate':res.status===503?'disabled':'failed');
   setMessages(prev=>[...prev,{id:crypto.randomUUID(),role:'model',text:data.text}]);
  }catch(err){if(!active())return;setMessages(prev=>prev.filter(m=>m.id!==user.id));setDraft(current=>current||text);setError(err instanceof Error&&err.message==='rate'?ui('Çok fazla istek gönderdiniz. Biraz bekleyin.','Too many requests. Wait a moment and try again.'):err instanceof Error&&err.message==='disabled'?ui('Canlı asistan kapalı. Mesajınız gönderilmedi.','The live assistant is disabled. Your message was not sent.'):ui('Asistan yanıt veremedi. Mesajınız kutuda duruyor; yeniden deneyin.','The assistant could not respond. Your draft is still in the field; try again.'));}
  finally{clearTimeout(timeout);if(active()){busy.current=false;setLoading(false);sendRequest.current=null;}}
 };
 const clear=()=>{stopAudio();stopListening();setMessages([]);setError('');setDraft('');input.current?.focus();};
 const renderMessage=(msg:Message)=> <article key={msg.id} className="ef-ai-message" data-role={msg.role}><span className="ef-ai-author">{msg.role==='user'?ui('Siz','You'):'EngelsizAI'}</span><p>{msg.text}</p><button type="button" className="ef-ai-read" disabled={authLoading} onClick={()=>speak(msg.id,msg.text)} aria-label={speaking===msg.id?ui('Seslendirmeyi durdur','Stop reading'):ui('Mesajı seslendir','Read message aloud')} aria-pressed={speaking===msg.id}>{speaking===msg.id?<VolumeX size={17} aria-hidden="true"/>:<Volume2 size={17} aria-hidden="true"/>}</button></article>;
 return <ModalSurface id="engelsiz-ai-dialog" open={open} onClose={close} className="ef-ai-modal" label={ui('EngelsizAI sohbet asistanı','EngelsizAI chat assistant')}>
  <div className="ef-ai-panel"><header className="ef-ai-heading"><span className="ef-path-icon"><Sparkles size={23} aria-hidden="true"/></span><div><h2>EngelsizAI</h2><p>{ui('Erişilebilirlik ve forum asistanı','Accessibility and forum assistant')}</p></div><button type="button" className="ef-ai-icon" onClick={close} aria-label={ui('Asistanı kapat','Close assistant')}><X size={22} aria-hidden="true"/></button></header>
   <div className="ef-ai-notice"><ShieldCheck size={19} aria-hidden="true"/><p>{readOnly?ui('Tasarım önizlemesi: örnek yanıtlar gösterilir, harici AI hizmetine mesaj gönderilmez.','Design preview: sample replies are displayed without sending messages to an external AI service.'):!enabled?ui('Canlı AI hizmeti kapalı. Mesajlar harici AI hizmetine gönderilmez. Hesaplamalar ve rehberler kullanılabilir.','The live AI service is disabled. Messages are not sent to external AI. Calculators and guides remain available.'):!actor?ui('Canlı AI hizmeti için giriş yapmanız gerekir. Mesajlar gönderilmez.','Sign in to use the live AI service. Messages are not sent.'):ui('Kişisel veya sağlık verisi paylaşmayın. Yanıtlar bilgilendirme amaçlıdır; resmi veya profesyonel danışmanlığın yerine geçmez. Mesajlar AI hizmetine işlenmek üzere gönderilir.','Do not share personal or health data. Replies are informational, not official or professional advice. Messages are sent to an AI service for processing.')}</p></div>
   {authLoading&&<p role="status" className="ef-ai-notice">{ui("Hesap durumu doğrulanıyor…","Checking account status…")}</p>}
   <div className="ef-ai-log" ref={chat} role="log" aria-live="polite" aria-relevant="additions" aria-label={ui('Sohbet geçmişi','Chat history')}>{renderMessage({id:'welcome',role:'model',text:welcome})}{messages.map(renderMessage)}{loading&&<p className="ef-ai-loading" role="status"><Loader2 size={18} className="animate-spin" aria-hidden="true"/>{ui('Yanıt hazırlanıyor…','Preparing a reply…')}</p>}</div>
   {!messages.length&&!loading&&<section className="ef-ai-suggestions" aria-label={ui('Önerilen sorular','Suggested questions')}><h3><HelpCircle size={17} aria-hidden="true"/>{ui('Önerilen sorular','Suggested questions')}</h3><div>{questions.map(q=><button type="button" className="ef-secondary" disabled={authLoading||(!readOnly&&(!enabled||!actor))} key={q} onClick={()=>send(q)}>{q}</button>)}</div></section>}
   {error&&<p role="alert" className="ef-ai-error">{error}</p>}
   <div className="ef-ai-composer"><form onSubmit={e=>{e.preventDefault();void send(draft);}}><button type="button" className="ef-ai-icon" onClick={voice} disabled={!voiceSupported||loading||readOnly||authLoading} aria-label={listening?ui('Dinlemeyi durdur','Stop dictation'):ui('Sesle yaz','Dictate message')} aria-pressed={listening}>{listening?<MicOff size={20} aria-hidden="true"/>:<Mic size={20} aria-hidden="true"/>}</button><input ref={input} aria-label={ui('Asistana mesaj','Message to the assistant')} value={draft} disabled={authLoading} onChange={e=>setDraft(e.target.value)} maxLength={2000} className="ef-field" placeholder={ui('Bir soru yazın…','Ask a question…')}/><button type="submit" className="ef-primary" disabled={loading||authLoading||(!readOnly&&(!enabled||!actor))||!draft.trim()} aria-label={ui('Gönder','Send')}><Send size={19} aria-hidden="true"/></button></form>
    {listening&&<p role="status" className="ef-subtle">{ui('Dinleniyor…','Listening…')}</p>}
    <div className="ef-ai-bottom"><span>{draft.length}/2000</span><button type="button" className="ef-text-link" disabled={loading||!messages.length} onClick={clear}><Trash2 size={15} aria-hidden="true"/>{ui('Sohbeti temizle','Clear chat')}</button></div>
   </div>
  </div>
 </ModalSurface>;
}
