'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useId } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/providers/auth-provider';
import { useAccessibility } from '@/components/providers/accessibility-provider';
import { updateProfileServerAction } from '@/app/actions';
import { UserAvatar } from '@/components/ui/user-avatar';
import { ChangePasswordCard } from '@/components/profile/change-password-card';
import { AvatarUploader } from '@/components/profile/avatar-uploader';
import { UserRoleBadge } from '@/components/ui/user-badge';
import { 
  User, 
  Settings, 
  Save, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  Accessibility, 
  Bell, 
  Shield, 
  Sparkles,
  RotateCcw,
  Eye,
  Type,
  MoveHorizontal,
  Contrast,
  Target,
  ExternalLink,
  Home,
  MessageSquare,
  ShieldCheck,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useUiText } from '@/hooks/use-ui-text';

export default function ProfileManagementPage() {
  const t=useUiText();
  const [readOnly,setReadOnly]=useState(false);
  useEffect(()=>setReadOnly(document.documentElement.dataset.preview==="true"),[]);
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const accessibility = useAccessibility();
  const { 
    fontSize, 
    highContrast, 
    dyslexicFont, 
    reducedMotion, 
    bionicReading, 
    focusMode,
    updateSettings 
  } = accessibility;
  const router = useRouter();

  // Form State
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Notification & Accessibility preferences local state

  // Form UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Accessible IDs
  const usernameId = useId();
  const fullNameId = useId();
  const bioId = useId();
  const alertId = useId();

  // Populate form from authenticated profile
  useEffect(() => {
    if (profile) {
      setUsername(profile.username || '');
      setFullName(profile.full_name || '');
      setBio(profile.bio || '');
      setAvatarUrl(profile.avatar_url || '');


      setHasUnsavedChanges(false);
    }
  }, [profile]);

  // Unsaved changes tracker
  const handleFieldChange = (setter: React.Dispatch<React.SetStateAction<any>>, value: any) => {
    setter(value);
    setHasUnsavedChanges(true);
    setFormSuccess(null);
    setFormError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if(readOnly)return;
    if (!user || isSubmitting) return;

    setFormError(null);
    setFormSuccess(null);

    // Validation
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!cleanUsername || cleanUsername.length < 3) {
      setFormError(t("Kullanıcı adı en az 3 karakter olmalı ve yalnızca küçük harf, rakam veya alt çizgi içermelidir.","Username must be at least 3 characters and contain only lowercase letters, numbers or underscores."));
      return;
    }
    if (cleanUsername.length > 30) {
      setFormError(t("Kullanıcı adı en fazla 30 karakter olabilir.","Username may contain at most 30 characters."));
      return;
    }
    if (fullName.trim().length > 70) {
      setFormError(t("Ad soyad alanı 70 karakterden uzun olamaz.","Full name may contain at most 70 characters."));
      return;
    }
    if (bio.trim().length > 300) {
      setFormError(t('Biyografi 300 karakterden uzun olamaz.','Biography may contain at most 300 characters.'));
      return;
    }

    setIsSubmitting(true);

    try {
      const { updateSettings: _update, resetSettings: _reset, triggerVisualAlert: _alert, ...accessPrefs } = accessibility;

      const result = await updateProfileServerAction({
        username: cleanUsername,
        fullName: fullName.trim() || null,
        bio: bio.trim() || null,
        accessibilityPrefs: accessPrefs,
      });

      if (!result.success) {
        setFormError(result.error || t("Profil güncellenirken bir hata oluştu.","There was an error updating your profile."));
        toast.error(result.error || t("Profil güncellenemedi.","Could not update the profile."));
      } else {
        setFormSuccess(t("Profiliniz ve tercihleriniz başarıyla güncellendi.","Your profile and preferences were updated."));
        setHasUnsavedChanges(false);
        toast.success(t("Profil değişiklikleriniz kaydedildi.","Your profile changes were saved."));
        await refreshProfile();
      }
    } catch (err: any) {
      setFormError(err.message || t("Beklenmeyen bir hata oluştu.","An unexpected error occurred."));
      toast.error(t("İşlem başarısız.","The operation failed."));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
        <Loader2 className="animate-spin text-indigo-500 size-10 mb-3" aria-hidden="true" />
        <p className="text-xs text-fg-4 font-medium uppercase tracking-wider">{t("Profil bilgileri yükleniyor...","Loading your profile…")}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center max-w-md mx-auto min-h-[400px]">
        <div className="w-20 h-20 rounded-3xl bg-surface-raised border border-line text-indigo-400 light:text-indigo-700 flex items-center justify-center mb-6 mx-auto shadow-sm">
          <User size={40} />
        </div>
        <h1 className="text-2xl font-bold text-fg mb-3">{t("Profil ve Tercih Yönetimi","Profile and preferences")}</h1>
        <p className="text-sm text-fg-4 mb-8 leading-relaxed">
          {t("Profil bilgilerinizi, erişilebilirlik ayarlarınızı ve bildirim tercihlerinizi düzenleyebilmek için lütfen oturum açın.","Sign in to edit your profile, accessibility settings and notification preferences.")}
        </p>
        <Link
          href="/login?redirect=/profile"
          className="px-8 py-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition-all shadow-md min-h-[44px] flex items-center justify-center"
        >
          {t("Giriş Yap","Sign in")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full text-fg-1">
      {/* Breadcrumbs */}
      <nav className="bg-surface-raised px-5 py-3 flex items-center gap-2.5 text-xs text-fg-4 border border-line rounded-md shadow-xs" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 flex items-center gap-1.5 transition-colors font-medium">
          <Home size={14} />
          <span>{t("Ana Sayfa","Home")}</span>
        </Link>
        <span className="text-fg-6">/</span>
        <span className="text-fg-3 font-semibold uppercase tracking-wider text-[10px]">{t("Profil & Ayarlar","Profile & settings")}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Main Content Form */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Header summary banner */}
          <div className="bg-surface-raised border border-line rounded-md p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="relative group">
                  <UserAvatar
                    src={avatarUrl || profile?.avatar_url}
                    username={username || profile?.username}
                    name={fullName || profile?.full_name}
                    size="xl"
                    className="ring-2 ring-indigo-500/20 rounded-md shadow-sm transition-all group-hover:ring-indigo-500/40"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-xl font-bold text-fg tracking-tight truncate">
                      {fullName || profile?.full_name || username || t("Kullanıcı Profili","User profile")}
                    </h1>
                    <UserRoleBadge role={profile?.role} size="xs" />
                  </div>
                  <p className="text-xs text-indigo-400 light:text-indigo-700 font-mono mt-1 font-semibold">@{username || profile?.username}</p>
                  <p className="text-[11px] text-fg-5 mt-1 truncate max-w-xs sm:max-w-md">{user?.email}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                {user?.id && (
                  <Link href={`/profile/${user.id}`} className="flex-1 sm:flex-none">
                    <Button variant="outline" size="sm" className="w-full gap-2 font-bold text-[11px] uppercase tracking-wider border-line hover:bg-surface-hover">
                      <ExternalLink size={14} />
                      <span>{t("Herkese Açık Profil","Public profile")}</span>
                    </Button>
                  </Link>
                )}
                <Link href="/messages" className="flex-1 sm:flex-none">
                  <Button variant="primary" size="sm" className="w-full gap-2 font-bold text-[11px] uppercase tracking-wider bg-indigo-600 hover:bg-indigo-500">
                    <MessageSquare size={14} />
                    <span>{t("Özel Mesajlar","Direct messages")}</span>
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Status Announcements */}
          {formError && (
            <div 
              id={alertId}
              role="alert"
              className="flex items-start gap-3 p-5 rounded-md bg-rose-500/10 text-rose-400 light:text-rose-700 border border-rose-500/20 font-bold text-xs leading-relaxed animate-in fade-in slide-in-from-top-1"
            >
              <AlertCircle size={18} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div 
              role="status"
              className="flex items-start gap-3 p-5 rounded-md bg-emerald-500/10 text-emerald-400 light:text-emerald-700 border border-emerald-500/20 font-bold text-xs leading-relaxed animate-in fade-in slide-in-from-top-1"
            >
              <CheckCircle2 size={18} className="shrink-0" />
              <span>{formSuccess}</span>
            </div>
          )}

          {/* Profile Settings Form */}
          <form onSubmit={handleSave} className="space-y-8" noValidate>
            
            {/* Card 1: Temel Bilgiler */}
            <div className="bg-surface-raised border border-line rounded-md p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400 light:text-indigo-700 border-b border-line pb-4">
                <User size={16} />
                <span>{t("Temel Profil Bilgileri","Profile information")}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label htmlFor={usernameId} className="text-xs font-bold text-fg-3">
                    {t("Kullanıcı Adı","Username")} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id={usernameId}
                    type="text"
                    required
                    value={username}
                    onChange={(e) => handleFieldChange(setUsername, e.target.value)}
                    className="w-full h-11 px-4 text-xs font-medium rounded-md border border-line bg-surface text-fg placeholder:text-fg-6 focus:outline-none focus:border-indigo-500 transition-all"
                    placeholder={t("ornek_kullanici","example_user")}
                    maxLength={30}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor={fullNameId} className="text-xs font-bold text-fg-3">
                    {t("Ad Soyad","Full name")}
                  </label>
                  <input
                    id={fullNameId}
                    type="text"
                    value={fullName}
                    onChange={(e) => handleFieldChange(setFullName, e.target.value)}
                    className="w-full h-11 px-4 text-xs font-medium rounded-md border border-line bg-surface text-fg placeholder:text-fg-6 focus:outline-none focus:border-indigo-500 transition-all"
                    placeholder={t("Adınız Soyadınız","Your full name")}
                    maxLength={70}
                  />
                </div>

                {user && (
                  <AvatarUploader
                    userId={user.id}
                    avatarUrl={avatarUrl || null}
                    name={fullName || profile?.full_name}
                    username={username || profile?.username}
                    onChanged={refreshProfile} readOnly={readOnly}
                  />
                )}

                <div className="sm:col-span-2 space-y-2">
                  <div className="flex justify-between items-center">
                    <label htmlFor={bioId} className="text-xs font-bold text-fg-3">
                      {t("Biyografi · Kendinizden Bahsedin","Biography · Tell us about yourself")}
                    </label>
                    <span className="text-[10px] text-fg-5 font-mono">{bio.length}/300</span>
                  </div>
                  <textarea
                    id={bioId}
                    rows={4}
                    value={bio}
                    onChange={(e) => handleFieldChange(setBio, e.target.value)}
                    className="w-full p-4 text-xs font-medium rounded-md border border-line bg-surface text-fg placeholder:text-fg-6 focus:outline-none focus:border-indigo-500 transition-all resize-none leading-relaxed"
                    placeholder={t("Deneyimleriniz, ilgi duyduğunuz mevzuatlar veya engelsiz yaşam tecrübeleriniz...","Your experiences, interests or accessible living tips…")}
                    maxLength={300}
                  />
                </div>
              </div>
            </div>

            <div className="bg-surface-raised border border-line rounded-md p-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-fg-3">{t("Bildirim, gizlilik, çerez ve erişilebilirlik ayarlarınız artık ayrı bir sayfada.","Manage notifications, privacy, cookies and accessibility in preferences.")}</p>
              <Link href="/tercihler" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md border border-line bg-surface-hover hover:bg-surface-active text-fg text-xs font-bold">
                <Settings size={15} aria-hidden="true" /> {t("Tercihlere git","Open preferences")}
              </Link>
            </div>

            {/* Action Bar */}
            {readOnly&&<p className="ef-preview-note">{t("Önizlemede profil bilgileri kaydedilmez.","This preview does not save profile changes.")}</p>}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  if (profile) {
                    setUsername(profile.username || '');
                    setFullName(profile.full_name || '');
                    setBio(profile.bio || '');
                    setAvatarUrl(profile.avatar_url || '');
                    setHasUnsavedChanges(false);
                    setFormError(null);
                    setFormSuccess(null);
                  }
                }}
                disabled={!hasUnsavedChanges || isSubmitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md border border-line bg-surface-hover hover:bg-line text-fg-3 hover:text-fg text-xs font-bold transition-all disabled:opacity-40 cursor-pointer min-h-[44px]"
              >
                <RotateCcw size={16} /> 
                <span>{t("Vazgeç","Cancel")}</span>
              </button>

              <Button
                type="submit"
                disabled={readOnly || isSubmitting || !hasUnsavedChanges}
                variant="primary"
                size="default"
                className="gap-2 font-bold px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md min-h-[44px]"
              >
                {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                <span>{isSubmitting ? t("Kaydediliyor...","Saving…") : t("Değişiklikleri Kaydet","Save changes")}</span>
              </Button>
            </div>
          </form>

          {user && <ChangePasswordCard user={user} readOnly={readOnly} />}

        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4">
          <ClassicSidebar />
        </div>

      </div>
    </div>
  );
}
