'use client';

import React, { useId } from 'react';
import { cn } from '@/lib/utils';
import {useUiText} from '@/hooks/use-ui-text';

interface SwitchRowProps {
  title: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  icon?: React.ReactNode;
}

/**
 * Labelled on/off switch row (role="switch") used on the preferences page.
 */
export function SwitchRow({ title, description, checked, onChange, disabled, icon }: SwitchRowProps) {
  const id = useId(),t=useUiText();
  return (
    <div className="flex items-center justify-between gap-4 p-4 rounded-md border border-line bg-surface">
      <div className="flex items-start gap-3 min-w-0">
        {icon && <span className="mt-0.5 text-fg-3 shrink-0" aria-hidden="true">{icon}</span>}
        <div className="min-w-0">
          <span id={`${id}-title`} className="block text-sm font-bold text-fg">{title}</span>
          {description && <span id={`${id}-desc`} className="block text-xs text-fg-4 mt-0.5">{description}</span>}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-title`}
        aria-describedby={description ? `${id}-desc` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="ef-switch-target disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span aria-hidden="true" className={cn('ef-switch-track', checked&&'ef-switch-active')}><span/></span>
        <span className="sr-only">{checked ? t('Açık','On') : t('Kapalı','Off')}</span>
      </button>
    </div>
  );
}
