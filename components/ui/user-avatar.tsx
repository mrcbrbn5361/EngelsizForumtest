'use client';

import React, { useState, useEffect } from 'react';
import { User as UserIcon } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  username?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  badge?: React.ReactNode;
  isOnline?: boolean;
  fit?: 'cover' | 'contain';
  decorative?: boolean;
}

const sizeMap = {
  xs: 'w-7 h-7 text-[9px] sm:w-6 sm:h-6 sm:text-[8px]',
  sm: 'w-10 h-10 text-xs sm:w-8 sm:h-8 sm:text-[10px]',
  md: 'w-12 h-12 text-sm sm:w-10 sm:h-10 sm:text-xs',
  lg: 'w-14 h-14 text-base sm:w-12 sm:h-12 sm:text-sm',
  xl: 'w-20 h-20 text-lg sm:w-16 sm:h-16 sm:text-base',
  '2xl': 'w-24 h-24 text-xl sm:w-20 sm:h-20 sm:text-lg',
};

export function UserAvatar({ src, name, username, size = 'md', className, badge, isOnline, fit = 'cover', decorative = false }: UserAvatarProps) {
  const t=useUiText();
  const [failed, setFailed] = useState(false);
  const accessibleName=name||username?t(`${name||username} profil resmi`,`${name||username}'s profile picture`):t('Kullanıcı profil resmi','User profile picture');

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const getInitials = () => {
    if (name) {
      const parts = name.trim().split(/\s+/);
      if (parts.length > 1) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }
      return name.substring(0, 2).toUpperCase();
    }
    if (username) return username.substring(0, 2).toUpperCase();
    return '';
  };

  const initials = getInitials();

  const isMockUrl = src?.startsWith('/avatars/');
  const currentImgSrc = src && !isMockUrl && !failed ? src : null;

  return (
    <div className={cn("relative shrink-0 select-none inline-flex items-center justify-center", className)}>
      <div 
        role={decorative?undefined:"img"} aria-hidden={decorative||undefined}
        aria-label={decorative?undefined:accessibleName+(isOnline?t(", çevrimiçi",", online"):"")}
        className={cn(
          "rounded-md border border-line overflow-hidden bg-surface-hover relative flex items-center justify-center transition-all",
          sizeMap[size]
        )}
      >
        {currentImgSrc ? (
          <img
            src={currentImgSrc}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={cn(
              "w-full h-full",
              fit === 'contain' ? "object-contain object-center" : "object-cover object-center"
            )}
          />
        ) : (
          <div aria-hidden="true" className="w-full h-full flex items-center justify-center font-black text-sky-800 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/70 select-none">
            {initials || <UserIcon size={14} />}
          </div>
        )}
      </div>
      {isOnline && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-surface ring-2 ring-surface z-10" title={t("Çevrimiçi","Online")} aria-hidden="true">
          <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-emerald-400 light:bg-emerald-700 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
      )}
      {badge}
    </div>
  );
}
