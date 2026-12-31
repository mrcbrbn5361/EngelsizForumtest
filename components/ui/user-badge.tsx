'use client';

import React from 'react';
import { useUiText } from '@/hooks/use-ui-text';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { Shield, Award, CheckCircle2, Crown, Sparkles, User, Zap } from 'lucide-react';

export type UserRole = 'admin' | 'moderator' | 'vip' | 'leader' | 'user' | 'system' | string;

interface UserBadgeProps {
  role?: UserRole | null;
  level?: number | null;
  reputationPoints?: number | null;
  isOnline?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function UserRoleBadge({ role, size = 'sm', showLabel = true, className }: UserBadgeProps) {
  const t=useUiText();
  const normalizedRole = (role || 'user').toLowerCase().trim();

  let bgClass = 'bg-surface-raised text-fg-3 border-white/[0.08]';
  let icon = <User className="w-3 h-3 text-fg-4" aria-hidden="true" />;
  let label = t('Üye','Member');
  let ariaLabel = t('Rol: Standart üye','Role: Member');

  if (normalizedRole === 'admin' || normalizedRole === 'yönetici') {
    bgClass = 'bg-rose-500/15 text-rose-400 light:text-rose-700 border-rose-500/30 font-black';
    icon = <Shield className="w-3 h-3 text-rose-400 light:text-rose-700" aria-hidden="true" />;
    label = t('Yönetici','Administrator');
    ariaLabel = t('Rol: Yönetici','Role: Administrator');
  } else if (normalizedRole === 'moderator' || normalizedRole === 'moderatör') {
    bgClass = 'bg-sky-500/15 text-sky-400 light:text-sky-700 border-sky-500/30 font-black';
    icon = <Zap className="w-3 h-3 text-sky-400 light:text-sky-700" aria-hidden="true" />;
    label = t('Moderatör','Moderator');
    ariaLabel = t('Rol: Moderatör','Role: Moderator');
  } else if (normalizedRole === 'system' || normalizedRole === 'sistem') {
    bgClass = 'bg-purple-500/15 text-purple-400 light:text-purple-700 border-purple-500/30 font-black';
    icon = <Shield className="w-3 h-3 text-purple-400 light:text-purple-700" aria-hidden="true" />;
    label = t('Sistem','System');
    ariaLabel = t('Rol: Sistem','Role: System');
  } else if (normalizedRole === 'leader' || normalizedRole === 'topluluk lideri') {
    bgClass = 'bg-amber-500/15 text-amber-400 light:text-amber-800 border-amber-500/30 font-black';
    icon = <Crown className="w-3 h-3 text-amber-400 light:text-amber-800" aria-hidden="true" />;
    label = t('Lider','Leader');
    ariaLabel = t('Rol: Topluluk Lideri','Role: Community leader');
  } else if (normalizedRole === 'vip' || normalizedRole === 'katkı sağlayan') {
    bgClass = 'bg-emerald-500/15 text-emerald-400 light:text-emerald-700 border-emerald-500/30 font-black';
    icon = <Sparkles className="w-3 h-3 text-emerald-400 light:text-emerald-700" aria-hidden="true" />;
    label = 'VIP';
    ariaLabel = t('Rol: VIP Katkı Sağlayan','Role: VIP contributor');
  }

  const sizeClasses = {
    xs: 'text-xs px-1.5 py-0.5 gap-1 rounded-sm border',
    sm: 'text-xs px-2 py-0.5 gap-1 rounded-md border',
    md: 'text-xs px-2.5 py-1 gap-1.5 rounded-md border',
    lg: 'text-xs px-3 py-1.5 gap-2 rounded-md border',
  };

  return (
    <span
      role={showLabel?undefined:"img"}
      aria-label={showLabel?undefined:ariaLabel}
      className={cn(
        'inline-flex items-center font-semibold transition-colors select-none max-w-full',
        bgClass,
        sizeClasses[size],
        className
      )}
    >
      {icon}
      {showLabel && <span className="break-words">{label}</span>}
    </span>
  );
}

export function OnlineStatusDot({ isOnline = true, size = 'md', className }: { isOnline?: boolean; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const t=useUiText();
  if (!isOnline) return null;

  const sizeMap = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
  };

  return (
    <span 
      role="img" 
      aria-label={t("Kullanıcı şu anda çevrim içi","User is online")}
      className={cn('relative flex shrink-0', sizeMap[size], className)} 
      title={t("Çevrim içi","Online")}
    >
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 light:bg-emerald-700 opacity-75" aria-hidden="true" />
      <span className="relative inline-flex rounded-full h-full w-full bg-emerald-500 border-2 border-surface shadow-xs" aria-hidden="true" />
    </span>
  );
}

export function UserLevelBadge({ level = 1, xp, size = 'sm' }: { level?: number; xp?: number; size?: 'xs' | 'sm' | 'md' }) {
  const t=useUiText(),locale=useLocale(),nf=new Intl.NumberFormat(locale);
  const safeLevel = Math.max(1, Number(level) || 1);
  return (
    <span 
      aria-label={t(`Kullanıcı seviyesi ${nf.format(safeLevel)}`,`User level ${nf.format(safeLevel)}`)}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 light:text-indigo-700 text-xs font-semibold"
    >
      <Award size={11} aria-hidden="true" />
      <span>{t("Seviye","Level")} {nf.format(safeLevel)}</span>
      {xp !== undefined && <span className="opacity-75 font-mono ml-0.5">({nf.format(xp)} XP)</span>}
    </span>
  );
}

