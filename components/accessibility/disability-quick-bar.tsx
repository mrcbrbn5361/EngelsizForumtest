'use client';

import React from 'react';
import { 
  Eye, 
  Ear, 
  Brain, 
  Activity, 
  Sparkles,
  Check,
  RotateCcw,
  Type
} from 'lucide-react';
import { useAccessibility } from '@/components/providers/accessibility-provider';
import { useTranslations } from 'next-intl';
import { detectProfile, profileOffSettings, type DisabilityProfileId } from './profile-state';

export type { DisabilityProfileId };

interface DisabilityProfileOption {
  id: DisabilityProfileId;
  icon: React.ComponentType<{ className?: string; size?: number }>;
}

const PROFILES: DisabilityProfileOption[] = [
  { id: 'standard', icon: Sparkles },
  { id: 'vision', icon: Eye },
  { id: 'hearing', icon: Ear },
  { id: 'neuro', icon: Brain },
  { id: 'motor', icon: Activity },
];

export function DisabilityQuickBar() {
  const t = useTranslations('a11y.quickBar');
  const { 
    highContrast, 
    fontSize, 
    dyslexicFont, 
    readingRuler, 
    largeCursor, 
    audioGuide, 
    reducedMotion,
    visualAlerts,
    updateSettings, 
    resetSettings,
    triggerVisualAlert
  } = useAccessibility();

  // Determine current active preset
  const activeProfile: DisabilityProfileId = React.useMemo(
    () => detectProfile({ highContrast, fontSize, dyslexicFont, readingRuler, largeCursor, audioGuide, reducedMotion, visualAlerts }),
    [highContrast, fontSize, dyslexicFont, readingRuler, largeCursor, audioGuide, reducedMotion, visualAlerts],
  );

  const applyProfile = (id: DisabilityProfileId) => {
    if (id !== 'standard' && id === activeProfile) {
      updateSettings(profileOffSettings(id));
      return;
    }
    switch (id) {
      case 'standard':
        resetSettings();
        break;
      case 'vision':
        updateSettings({
          highContrast: true,
          fontSize: 'xl',
          largeCursor: true,
          audioGuide: true,
          dyslexicFont: false,
          readingFont: 'default',
          readingRuler: false,
          reducedMotion: false,
        });
        triggerVisualAlert('info');
        break;
      case 'hearing':
        updateSettings({
          visualAlerts: true,
          audioGuide: false,
        });
        triggerVisualAlert('success');
        break;
      case 'neuro':
        updateSettings({
          dyslexicFont: true,
          readingFont: 'lexend',
          readingRuler: true,
          fontSize: 'lg',
          highContrast: false,
          reducedMotion: true,
        });
        triggerVisualAlert('info');
        break;
      case 'motor':
        updateSettings({
          reducedMotion: true,
          fontSize: 'lg',
          largeCursor: true,
        });
        triggerVisualAlert('info');
        break;
    }
  };

  const increaseFont = () => {
    const map = { sm: 'md', md: 'lg', lg: 'xl', xl: 'xl' } as const;
    updateSettings({ fontSize: map[fontSize] || 'lg' });
  };

  const decreaseFont = () => {
    const map = { xl: 'lg', lg: 'md', md: 'sm', sm: 'sm' } as const;
    updateSettings({ fontSize: map[fontSize] || 'md' });
  };

  return (
    <div 
      className="ef-quick-bar w-full bg-surface-raised border-b border-line px-3 sm:px-6 py-1.5 overflow-x-hidden"
      role="region" 
      aria-label={t('regionLabel')}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        
        {/* Left Label */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-bold text-fg-2 tracking-wide">
            {t('label')}
          </span>
        </div>

        {/* Profiles Pill Buttons - High Contrast, Clear Text with horizontal scroll safety */}
        <div className="flex items-center overflow-x-auto gap-1.5 py-0.5 min-w-0 flex-1 [&>*:first-child]:ml-auto">
          {PROFILES.map((p) => {
            const Icon = p.icon;
            const isSelected = activeProfile === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyProfile(p.id)}
                className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors shrink-0 cursor-pointer border ${
                  isSelected 
                    ? 'bg-indigo-600 text-white border-indigo-500 font-bold shadow-xs' 
                    : 'bg-surface-hover text-fg-2 border-line-strong hover:bg-surface-active hover:text-fg'
                }`}
                title={t('profileTitle', { title: t(`profiles.${p.id}.title`), description: t(`profiles.${p.id}.description`) })}
                aria-pressed={isSelected}
              >
                <Icon size={13} className={isSelected ? 'text-fg' : 'text-indigo-400 light:text-indigo-700'} />
                <span>{t(`profiles.${p.id}.title`)}</span>
                {isSelected && <Check size={11} className="stroke-[3]" />}
              </button>
            );
          })}

          {/* Quick Font Size Controls (A- / A+) */}
          <div className="flex items-center gap-1 border-l border-line-strong pl-2 ml-1 shrink-0">
            <button
              type="button"
              onClick={decreaseFont}
              className="px-1.5 py-0.5 bg-surface-hover hover:bg-surface-active text-fg-2 hover:text-fg border border-line-strong rounded-md text-[11px] font-bold transition-colors cursor-pointer"
              title={t('decreaseFontTitle')}
              aria-label={t('decreaseFontAria')}
            >
              A-
            </button>
            <button
              type="button"
              onClick={increaseFont}
              className="px-1.5 py-0.5 bg-surface-hover hover:bg-surface-active text-fg-2 hover:text-fg border border-line-strong rounded-md text-[11px] font-bold transition-colors cursor-pointer"
              title={t('increaseFontTitle')}
              aria-label={t('increaseFontAria')}
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={resetSettings}
            className="flex items-center gap-1 px-2 py-0.5 text-[11px] text-fg-4 hover:text-fg-2 transition-colors ml-1 font-medium shrink-0 cursor-pointer"
            title={t('resetTitle')}
            aria-label={t('resetAria')}
          >
            <RotateCcw size={11} />
            <span>{t('resetLabel')}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
