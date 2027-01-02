/** Local notification only: explicit read-aloud takes priority over delayed
 * automatic focus/hover hints sharing the browser's native speech queue. */
export const EXPLICIT_NATIVE_SPEECH_EVENT='engelsiz:explicit-native-speech-start';
export function notifyExplicitNativeSpeech(){
 if(typeof window!=='undefined')window.dispatchEvent(new Event(EXPLICIT_NATIVE_SPEECH_EVENT));
}

/** Native cancel() is global. Only attempt it for our started utterance when
 * there is no observed queued speech; otherwise do not interrupt the engine. */
export function canCancelOwnedGuideSpeech(ownedStarted:boolean,engine:{speaking:boolean;pending:boolean}){
 return ownedStarted&&engine.speaking&&!engine.pending;
}
export function canStartGuideSpeech(ownedStarted:boolean,engine:{speaking:boolean;pending:boolean}){
 return !engine.pending&&(!engine.speaking||canCancelOwnedGuideSpeech(ownedStarted,engine));
}

export function installNativeAudioGuide(locale:string):()=>void{
 if(typeof window==='undefined'||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return ()=>{};
 const synthesis=window.speechSynthesis;
 let timeout:ReturnType<typeof setTimeout>|null=null;
 let currentGuide:{utterance:SpeechSynthesisUtterance;started:boolean}|null=null;
 let lastTarget:Element|null=null,lastText='',source:'hover'|'focus'|null=null;
 const clearTimer=()=>{if(timeout!==null)clearTimeout(timeout);timeout=null;};
 const stopOwnSpeech=()=>{
  const previous=currentGuide;currentGuide=null;
  if(canCancelOwnedGuideSpeech(previous?.started===true,synthesis)){
   try{synthesis.cancel();}catch{}
  }
 };
 const clearGuide=()=>{clearTimer();lastTarget=null;lastText='';source=null;stopOwnSpeech();};
 const handle=(event:Event,kind:'hover'|'focus')=>{
  const target=event.target instanceof Element?event.target:null;
  const interactive=target?.closest('button, a, h1, h2, h3, h4, h5, h6, [role="button"], label, p, input, textarea');
  if(!interactive){clearGuide();return;}
  let text='';
  if(interactive instanceof HTMLInputElement||interactive instanceof HTMLTextAreaElement){
   // Never speak the user's entered value, including password fields.
   text=interactive.getAttribute('aria-label')||Array.from(interactive.labels||[]).map(label=>label.textContent).join(' ')||interactive.placeholder||'';
  }else text=interactive.getAttribute('aria-label')||interactive.textContent||'';
  const trimmed=text.trim().substring(0,150);
  source=kind;
  if(interactive===lastTarget&&trimmed===lastText)return;
  clearTimer();
  lastTarget=interactive;lastText=trimmed;
  if(!trimmed)return;
  timeout=setTimeout(()=>{
   timeout=null;
   if(!interactive.isConnected||lastTarget!==interactive||lastText!==trimmed)return;
   // Suppress an automatic hint while another/unknown native utterance is
   // speaking or queued. Never enqueue stale instructions behind it.
   if(!canStartGuideSpeech(currentGuide?.started===true,synthesis))return;
   stopOwnSpeech();
   try{
    const utterance=new SpeechSynthesisUtterance(trimmed);
    utterance.lang=locale;utterance.rate=1.05;
    const entry={utterance,started:false};
    currentGuide=entry;
    utterance.onstart=()=>{if(currentGuide===entry)entry.started=true;};
    const finish=()=>{if(currentGuide===entry)currentGuide=null;};
    utterance.onend=finish;utterance.onerror=finish;
    synthesis.speak(utterance);
   }catch{currentGuide=null;}
  },150);
 };
 const hover=(event:Event)=>handle(event,'hover');
 const focus=(event:Event)=>handle(event,'focus');
 const focusOut=()=>{if(source==='focus')clearGuide();};

 document.addEventListener('mouseover',hover);
 document.addEventListener('focusin',focus);
 document.addEventListener('focusout',focusOut);
 document.addEventListener('mouseleave',clearGuide);
 window.addEventListener(EXPLICIT_NATIVE_SPEECH_EVENT,clearGuide);
 return ()=>{
  document.removeEventListener('mouseover',hover);
  document.removeEventListener('focusin',focus);
  document.removeEventListener('focusout',focusOut);
  document.removeEventListener('mouseleave',clearGuide);
  window.removeEventListener(EXPLICIT_NATIVE_SPEECH_EVENT,clearGuide);
  clearGuide();
 };
}
