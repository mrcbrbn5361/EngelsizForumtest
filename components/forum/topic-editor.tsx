'use client';
import React,{useRef,useState} from 'react';
import {Eye,Edit3,Image as ImageIcon,Loader2} from 'lucide-react';
import {supabase,isSupabaseConfigured} from '@/lib/supabase';
import {useAuth} from '@/components/providers/auth-provider';
import {toast} from 'sonner';
import dynamic from 'next/dynamic';
import {BionicMarkdown} from '@/components/ui/bionic-markdown';
import {useTranslations} from 'next-intl';
import {useUiText} from '@/hooks/use-ui-text';
const VoiceInput=dynamic(()=>import('@/components/ui/voice-input').then(m=>m.VoiceInput),{ssr:false});
const imageTypes:Record<string,string>={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'};
interface Props{id?:string;value:string;onChange:(v:string)=>void;placeholder?:string;disabled?:boolean;onBusyChange?:(busy:boolean)=>void;}
export function TopicEditor({id,value,onChange,placeholder,disabled=false,onBusyChange}:Props){
 const t=useTranslations('discussions.editor'),ui=useUiText(),{user,readOnly}=useAuth();
 const [preview,setPreview]=useState(false),[uploading,setUploading]=useState(false),[dragging,setDragging]=useState(false);
 const input=useRef<HTMLInputElement>(null),valueRef=useRef(value),uploadBusy=useRef(false);
 valueRef.current=value;
 const canUpload=Boolean(user)&&!readOnly&&!disabled&&!uploading;
 const append=(text:string)=>{const next=valueRef.current+text;valueRef.current=next;onChange(next);};
 const upload=async(file:File)=>{
  if(!canUpload||uploadBusy.current||!user)return;
  if(!imageTypes[file.type]||file.size>10*1024*1024){toast.error(ui('PNG, JPG, WebP veya GIF seçin (en fazla 10 MB).','Choose a PNG, JPG, WebP or GIF (up to 10 MB).'));return;}
  if(!isSupabaseConfigured){toast.error(t('toasts.storageNotConfigured'));return;}
  uploadBusy.current=true;setUploading(true);onBusyChange?.(true);
  try{
   const path=`${user.id}/${crypto.randomUUID()}.${imageTypes[file.type]}`;
   const {error}=await supabase.storage.from('uploads').upload(path,file,{contentType:file.type});if(error)throw error;
   const {data:{publicUrl}}=supabase.storage.from('uploads').getPublicUrl(path);
   let alt=t('altTextFallback');
   // The user chose image upload; describe the automatic accessibility step in the toolbar.
   try{
    const dataUrl=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(file);});
    const res=await fetch('/api/generate-alt-text',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({imageBase64:dataUrl.split(',')[1],mimeType:file.type})});
    const data=await res.json();if(res.ok&&typeof data.altText==='string'&&data.altText.trim())alt=data.altText.trim().slice(0,300);
   }catch{/* Description may be edited manually in the draft. */}
   append(`\n![${alt.replace(/[\[\]\r\n]/g,' ')}](${publicUrl})\n`);toast.success(t('toasts.imageUploaded'));
  }catch{toast.error(ui('Resim yüklenemedi. Taslağınız korunuyor.','Image upload failed. Your draft is still here.'));}
  finally{uploadBusy.current=false;setUploading(false);onBusyChange?.(false);if(input.current)input.current.value='';}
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
   {!preview&&<><input ref={input} type="file" className="sr-only" tabIndex={-1} aria-label={t('uploadAria')} accept="image/png,image/jpeg,image/webp,image/gif" disabled={!canUpload} onChange={e=>{if(e.target.files?.[0])void upload(e.target.files[0]);}}/><button className="ef-secondary" type="button" aria-describedby="editor-upload-hint" disabled={!canUpload} onClick={()=>input.current?.click()}>{uploading?<Loader2 size={17} className="animate-spin" aria-hidden="true"/>:<ImageIcon size={17} aria-hidden="true"/>}{ui('Resim ekle','Add image')}</button></>}
   </div>
   {!preview&&<p id="editor-upload-hint" className="ef-editor-hint">{readOnly?ui('Resim ve ses yükleme önizlemede kapalı.','Image and audio uploads are disabled in this preview.'):ui('PNG/JPG/WebP/GIF, en fazla 10 MB. Resim açıklaması otomatik hazırlanabilir; yayımlamadan önce düzenleyebilirsiniz.','PNG/JPG/WebP/GIF, up to 10 MB. An image description may be generated automatically; edit it before publishing.')}</p>}
   {!preview&&!readOnly&&!disabled&&<div className="ef-editor-voice"><VoiceInput onTranscript={text=>{if(text)append(valueRef.current?' '+text:text);}} allowRecording={false} label={ui('Konuşarak yaz','Dictate text')}/><p className="ef-subtle">{ui('Ses dosyası ekleme kalıcı ve güvenli depolama doğrulanana kadar kapalıdır. Metne dönüştürmeyi kullanabilirsiniz.','Audio attachments are unavailable until safe persistent storage is verified. You can still use dictation.')}</p></div>}
   {preview?<div id={id} tabIndex={0} aria-label={t('previewModeAria')} className="ef-editor-preview markdown-body prose dark:prose-invert max-w-none">{value?<BionicMarkdown content={value}/>:<p>{t('previewEmpty')}</p>}</div>:<textarea id={id} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder||t('placeholder')} className="ef-editor-input" disabled={disabled} aria-label={id?undefined:t('contentAria')}/>}
 </div>;
}
