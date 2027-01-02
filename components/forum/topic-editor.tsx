'use client';
import React,{useEffect,useId,useRef,useState} from 'react';
import {Eye,Edit3,Image as ImageIcon,Loader2} from 'lucide-react';
import {supabase,isSupabaseConfigured} from '@/lib/supabase';
import {useAuth} from '@/components/providers/auth-provider';
import {toast} from 'sonner';
import dynamic from 'next/dynamic';
import {BionicMarkdown} from '@/components/ui/bionic-markdown';
import {useTranslations} from 'next-intl';
import {useUiText} from '@/hooks/use-ui-text';
import {escapeForumUploadAlt} from '@/lib/forum-upload-image';
const VoiceInput=dynamic(()=>import('@/components/ui/voice-input').then(m=>m.VoiceInput),{ssr:false});
const imageTypes:Record<string,string>={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'};
interface Props{id?:string;value:string;onChange:(v:string)=>void;placeholder?:string;disabled?:boolean;onBusyChange?:(busy:boolean)=>void;}
export function TopicEditor({id,value,onChange,placeholder,disabled=false,onBusyChange}:Props){
 const t=useTranslations('discussions.editor'),ui=useUiText(),{user,readOnly,loading:authLoading}=useAuth();
 const [preview,setPreview]=useState(false),[uploading,setUploading]=useState(false),[dragging,setDragging]=useState(false);
 const [manualAlt,setManualAlt]=useState(''),[aiAvailable,setAiAvailable]=useState(false),[aiConsent,setAiConsent]=useState(false);
 const altId=useId(),hintId=useId(),consentId=useId();
 const input=useRef<HTMLInputElement>(null),valueRef=useRef(value),uploadBusy=useRef(false);
 valueRef.current=value;
 const mounted=useRef(true),aiRequest=useRef<AbortController|null>(null);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;aiRequest.current?.abort();};},[]);
 const canUpload=Boolean(user)&&!authLoading&&!readOnly&&!disabled&&!uploading;
 const actorId=user?.id;
 useEffect(()=>{setAiAvailable(false);setAiConsent(false);if(!actorId||readOnly||authLoading)return;const ctrl=new AbortController();void fetch('/api/generate-alt-text',{cache:'no-store',signal:ctrl.signal}).then(r=>r.ok?r.json():null).then(data=>{if(!ctrl.signal.aborted)setAiAvailable(data?.enabled===true);}).catch(()=>{});return()=>ctrl.abort();},[actorId,readOnly,authLoading]);
 const append=(text:string)=>{const next=valueRef.current+text;valueRef.current=next;onChange(next);};
 const upload=async(file:File)=>{
  if(!canUpload||uploadBusy.current||!user)return;
  if(!imageTypes[file.type]||file.size>10*1024*1024){toast.error(ui('PNG, JPG, WebP veya GIF seçin (en fazla 10 MB).','Choose a PNG, JPG, WebP or GIF (up to 10 MB).'));return;}
  if(!isSupabaseConfigured){toast.error(t('toasts.storageNotConfigured'));return;}
  let alt=manualAlt.trim();
  const useAi=aiAvailable&&aiConsent&&file.size<=5*1024*1024;
  setAiConsent(false);
  if(!alt&&!useAi){if(input.current)input.current.value='';toast.error(ui('Resim açıklaması yazın veya varsa isteğe bağlı AI betimlemesini seçin.','Enter an image description or opt in to the optional AI description if available.'));return;}
  uploadBusy.current=true;setUploading(true);onBusyChange?.(true);
  try{
   // AI is an optional pre-upload suggestion. Manual descriptions never require
   // sending a copy of the image to a third-party provider.
   if(useAi){
    try{
     const dataUrl=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(file);});
     if(!mounted.current)return;const request=new AbortController();aiRequest.current=request;
     const res=await fetch('/api/generate-alt-text',{method:'POST',signal:request.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({imageBase64:dataUrl.split(',')[1],mimeType:file.type,expectedUserId:user.id,consent:true,locale:ui('tr','en')})});
     const data=await res.json();if(!mounted.current)return;if(res.ok&&typeof data.altText==='string'&&data.altText.trim())alt=data.altText.trim().slice(0,300);
     else toast.error(ui('AI betimlemesi kullanılamadı. Elle yazılan açıklamayı kullanabilirsiniz.','AI description was unavailable. You can use a manually written description.'));
    }catch{toast.error(ui('AI betimlemesi kullanılamadı. Elle açıklama yazabilirsiniz.','AI description was unavailable. You can enter a manual description.'));}
   }
   alt=alt.replace(/[\r\n]/g,' ').trim();
   if(!alt){toast.error(ui('Yüklemeden önce erişilebilir bir resim açıklaması yazın.','Enter an accessible image description before uploading.'));return;}
   if(!mounted.current)return;
   const {data:verified,error:authError}=await supabase.auth.getUser();if(!mounted.current||authError||verified.user?.id!==user.id)throw Error('Account changed');
   const path=`${user.id}/${crypto.randomUUID()}.${imageTypes[file.type]}`;
   const {error}=await supabase.storage.from('uploads').upload(path,file,{contentType:file.type});if(error)throw error;
   const {data:{publicUrl}}=supabase.storage.from('uploads').getPublicUrl(path);
   if(!mounted.current)return;
   append(`
![${escapeForumUploadAlt(alt)}](${publicUrl})
`);setManualAlt('');toast.success(t('toasts.imageUploaded'));
  }catch{if(mounted.current)toast.error(ui('Resim yüklenemedi. Taslağınız korunuyor.','Image upload failed. Your draft is still here.'));}
  finally{uploadBusy.current=false;aiRequest.current=null;if(mounted.current){setUploading(false);onBusyChange?.(false);if(input.current)input.current.value='';}}
 };
 return <div className="ef-topic-editor" onDragOver={e=>{if(canUpload&&!preview){e.preventDefault();e.stopPropagation();}}}
   onDragEnter={e=>{if(canUpload&&!preview){e.preventDefault();setDragging(true);}}}
   onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setDragging(false);}}
   onDrop={e=>{e.preventDefault();setDragging(false);if(canUpload&&!preview&&e.dataTransfer.files[0])void upload(e.dataTransfer.files[0]);}}>
   {dragging&&<div className="ef-editor-drop" aria-hidden="true"><ImageIcon size={25}/>{t('dropTitle')}</div>}
   <div className="ef-editor-toolbar"><div className="ef-filters" role="group" aria-label={ui('Düzenleyici görünümü','Editor view')}>
    <button type="button" onClick={()=>setPreview(false)} aria-pressed={!preview} disabled={disabled}><Edit3 size={16} aria-hidden="true"/>{t('edit')}</button>
    <button type="button" onClick={()=>setPreview(true)} aria-pressed={preview} disabled={disabled}><Eye size={16} aria-hidden="true"/>{t('preview')}</button>
   </div>
   {!preview&&<><input ref={input} type="file" className="sr-only" tabIndex={-1} aria-label={t('uploadAria')} accept="image/png,image/jpeg,image/webp,image/gif" disabled={!canUpload} onChange={e=>{if(e.target.files?.[0])void upload(e.target.files[0]);}}/><button className="ef-secondary" type="button" aria-describedby={hintId} disabled={!canUpload} onClick={()=>input.current?.click()}>{uploading?<Loader2 size={17} className="animate-spin" aria-hidden="true"/>:<ImageIcon size={17} aria-hidden="true"/>}{ui('Resim ekle','Add image')}</button></>}
   </div>
   {!preview&&<p id={hintId} className="ef-editor-hint">{readOnly?ui('Resim yükleme önizlemede kapalı.','Image uploads are disabled in this preview.'):ui('PNG/JPG/WebP/GIF, en fazla 10 MB. Resim açıklamasını elle yazabilir ve taslakta düzenleyebilirsiniz.','PNG/JPG/WebP/GIF, up to 10 MB. Write an image description manually and edit it in the draft.')}</p>}
   {!preview&&!readOnly&&<div className="space-y-2">
    <label htmlFor={altId} className="ef-form-label">{ui('Resim açıklaması (alt metin)','Image description (alt text)')}</label>
    <input id={altId} className="ef-field w-full" type="text" value={manualAlt} onChange={e=>setManualAlt(e.target.value)} maxLength={300} disabled={!canUpload} placeholder={ui('Resimde ne görüldüğünü yazın…','Describe what is visible…')}/>
    {aiAvailable&&<label htmlFor={consentId} className="flex items-start gap-2 text-sm"><input id={consentId} type="checkbox" checked={aiConsent} disabled={!canUpload} onChange={e=>setAiConsent(e.target.checked)}/><span>{ui('Bu resim bana ait veya paylaşma iznim var. İsteğe bağlı AI açıklaması için Gemini’ye gönderilmesini kabul ediyorum (en fazla 5 MB). Hassas resimleri seçmeyin.','I own this image or have permission to share it. I agree to send it to Gemini for an optional AI description (up to 5 MB). Do not select sensitive images.')}</span></label>}
   </div>}
   {!preview&&!readOnly&&!disabled&&<div className="ef-editor-voice"><VoiceInput onTranscript={text=>{if(text)append(valueRef.current?' '+text:text);}} label={ui('Konuşarak yaz','Dictate text')}/><p className="ef-subtle">{ui('Ses kaydı ekleme kapalıdır. Konuşarak metin yazabilirsiniz.','Recorded audio attachments are disabled. You can still use dictation.')}</p></div>}
   {preview?<div id={id} tabIndex={0} aria-label={t('previewModeAria')} className="ef-editor-preview markdown-body prose dark:prose-invert max-w-none">{value?<BionicMarkdown content={value}/>:<p>{t('previewEmpty')}</p>}</div>:<textarea id={id} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder||t('placeholder')} className="ef-editor-input" disabled={disabled} aria-label={id?undefined:t('contentAria')}/>}
 </div>;
}
