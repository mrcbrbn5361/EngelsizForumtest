'use client';

import React, { useId, useRef, useState, useEffect } from 'react';
import { Camera, Trash2, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { UserAvatar } from '@/components/ui/user-avatar';
import { AVATAR_ACCEPTED_TYPES, AVATAR_BUCKET, avatarObjectPath, validateAvatarFile } from '@/lib/avatar';
import { processAvatarImage } from '@/lib/avatar-image';
import { updateAvatarAction } from '@/app/actions';
import { useConfirmAction } from '@/components/layout/confirm-action';
import { useUiText } from '@/hooks/use-ui-text';
import {useAuth} from '@/components/providers/auth-provider';

interface AvatarUploaderProps {
  userId: string;
  avatarUrl: string | null;
  name?: string | null;
  username?: string | null;
  onChanged: () => Promise<void> | void;
  readOnly?: boolean;
}

type Status = { type: 'progress' | 'success' | 'error'; text: string } | null;

/**
 * Lets the user upload, replace or remove their profile picture. The photo is cropped,
 * resized and stripped of metadata in the browser, then stored in the "avatars" bucket.
 */
export function AvatarUploader({ userId, avatarUrl, name, username, onChanged, readOnly=false }: AvatarUploaderProps) {
  const t=useUiText();
  const {confirmAction,confirmationDialog}=useConfirmAction();
  const active=useRef(false),mounted=useRef(false);
  const {user}=useAuth();
  const accountRef=useRef(user?.id),readOnlyRef=useRef(readOnly);
  accountRef.current=user?.id;readOnlyRef.current=readOnly;
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  const currentAccount=()=>mounted.current&&accountRef.current===userId&&!readOnlyRef.current;
  const inputId = useId();
  const statusId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>(null);
  const busy = status?.type === 'progress';

  const save = async (url: string | null, success: string) => {
    if(!currentAccount())return;
    const result = await updateAvatarAction(url,userId,avatarUrl);
    if(!currentAccount())return;
    if (!result.success) throw new Error(result.error);
    await onChanged();
    if(!currentAccount())return;
    setStatus({ type: 'success', text: result.cleanup==='retained' ? success+' '+t('Önceki dosya güvenle temizlenemedi.','The previous file could not be safely cleaned up.') : success });
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file||!currentAccount()||active.current) return;
    const problem = validateAvatarFile(file);
    if (problem) return setStatus({ type: 'error', text: file.size>10*1024*1024?t('Resim en fazla 10 MB olabilir.','The image must be 10 MB or smaller.'):t('Desteklenen bir resim dosyası seçin.','Choose a supported image file.') });
    active.current=true;

    try {
      setStatus({ type: 'progress', text: t("Fotoğraf hazırlanıyor...","Preparing image…") });
      const { blob, extension } = await processAvatarImage(file);
      if(!currentAccount())return;
      setStatus({ type: 'progress', text: t("Fotoğraf yükleniyor...","Uploading image…") });
      const path = avatarObjectPath(userId, extension);
      const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, blob, {
        contentType: blob.type,
        cacheControl: '31536000',
        upsert: false,
      });
      if(!currentAccount())return;
      if (error) throw new Error(t("Fotoğraf yüklenemedi. Lütfen tekrar deneyin.","Could not upload the image. Please try again."));
      const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
      await save(data.publicUrl, t("Profil resminiz güncellendi.","Profile picture updated."));
    } catch (err) {
      if(currentAccount())setStatus({ type: 'error', text: t("Fotoğraf yüklenemedi. Yeniden deneyin.","Could not upload the picture. Try again.") });
    } finally {active.current=false;}
  };

  const handleRemove = async () => {
    if(!currentAccount()||active.current)return;
    active.current=true;
    if(!await confirmAction({title:t('Profil resmini kaldır?','Remove profile picture?'),description:t('Profilinizde artık fotoğraf yerine baş harfleriniz gösterilir.','Your profile will show your initials instead of this picture.'),actionLabel:t('Profil resmini kaldır','Remove picture'),destructive:true})||!currentAccount()){active.current=false;return;}
    try {
      setStatus({ type: 'progress', text: t("Profil resmi kaldırılıyor...","Removing profile picture…") });
      await save(null, t("Profil resminiz kaldırıldı.","Profile picture removed."));
    } catch (err) {
      if(currentAccount())setStatus({ type: 'error', text: t("Profil resmi kaldırılamadı.","Could not remove the profile picture.") });
    } finally {active.current=false;}
  };

  const buttonClass =
    'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';

  return (
    <div className="sm:col-span-2 space-y-3">
      <h2 id={`${inputId}-label`} className="text-xl font-bold text-fg block">{t("Profil resmi","Profile picture")}</h2>
      <div className="flex flex-wrap items-center gap-4">
        <UserAvatar src={avatarUrl} name={name} username={username} size="2xl" />
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={AVATAR_ACCEPTED_TYPES.join(',')}
            onChange={handleFile}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true" disabled={busy||readOnly}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy||readOnly}
            aria-describedby={`${inputId}-hint ${statusId}`}
            className={`${buttonClass} bg-indigo-600 hover:bg-indigo-500 text-white`}
          >
            {busy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Camera size={15} aria-hidden="true" />}
            {avatarUrl ? t("Fotoğrafı değiştir","Change picture") : t("Fotoğraf yükle","Upload picture")}
          </button>
          {avatarUrl && (
            <button type="button" onClick={handleRemove} disabled={busy||readOnly} className={`${buttonClass} border border-line bg-surface-hover hover:bg-surface-active text-fg`}>
              <Trash2 size={15} aria-hidden="true" />
              {t("Kaldır","Remove")}
            </button>
          )}
        </div>
      </div>
      {readOnly&&<p className="ef-preview-note">{t('Önizlemede profil fotoğrafı değişmez.','Profile images cannot be changed in preview.')}</p>}
      <p id={`${inputId}-hint`} className="text-[11px] text-fg-4">
        {t("JPG, PNG veya WebP, en fazla 10 MB. Fotoğraf kare olarak kırpılır; metadata kaldırılır. Fotoğraf yüklemezseniz baş harfleriniz gösterilir.","JPG, PNG or WebP, up to 10 MB. Images are cropped to a square and metadata is removed. Without a picture, your initials are shown.")}
      </p>
      <p
        id={statusId}
        role={status?.type === 'error' ? 'alert' : 'status'}
        aria-live="polite"
        className={`text-xs font-bold min-h-[1rem] ${
          status?.type === 'error' ? 'text-rose-400 light:text-rose-700' : status?.type === 'success' ? 'text-emerald-400 light:text-emerald-700' : 'text-fg-3'
        }`}
      >
        {status?.text}
      </p>
      {confirmationDialog}
    </div>
  );
}
