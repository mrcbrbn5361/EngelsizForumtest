'use client';

import React from 'react';
import { ModalSurface } from '@/components/layout/modal-surface';
import { AccessibilitySyncStatus } from './sync-status';
import { DisabilityQuickBar } from './disability-quick-bar';
import Link from 'next/link';
import {
  Type,
  Eye,
  Wind,
  Zap,
  RotateCcw,
  X,
  MousePointer2,
  Accessibility,
  Palette,
  Volume2,
  ExternalLink,
  BookOpen,
  BellRing,
  HelpCircle,
  Keyboard,
  Moon,
  Sun,
  Glasses,
  Monitor
} from 'lucide-react';
import { useAccessibility, type ThemePreference, type ReadingFont } from '@/components/providers/accessibility-provider';
import { useTranslations } from 'next-intl';

const THEME_OPTIONS: { id: ThemePreference; Icon: typeof Moon }[] = [
  { id: 'dark', Icon: Moon },
  { id: 'light', Icon: Sun },
  { id: 'sepia', Icon: Glasses },
  { id: 'system', Icon: Monitor },
];

const READING_FONT_OPTIONS: { id: ReadingFont; fontFamily: string }[] = [
  { id: 'default', fontFamily: 'var(--font-atkinson)' },
  { id: 'lexend', fontFamily: 'var(--font-lexend)' },
  { id: 'opendyslexic', fontFamily: '"OpenDyslexic"' },
];

const COLOR_BLINDNESS_FILTERS = ['none', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] as const;

interface AccessibilityMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Accessible toolbar and personalization dialog; conformance is evaluated separately.
 * Enhanced for TEKNOFEST 2027 Engelsiz Yaşam Teknolojileri.
 *
 * Supports:
 * - Visually Impaired: Font sizing, High Contrast, Color blindness simulation & correction, Screen reader TTS audio guide, Large cursor.
 * - Hearing Impaired: Visual alert flash indicators.
 * - Neurodiverse / Dyslexia / ADHD: OpenDyslexic font, Reading ruler, Bionic reading parser, Focus mode distraction dimmer.
 * - Motor Disabilities: Keyboard shortcut helper & high touch-targets.
 */
export function AccessibilityMenu({ isOpen, onClose }: AccessibilityMenuProps) {
  const t = useTranslations('a11y.menu');
  const {
    theme,
    readingFont,
    fontSize,
    highContrast,
    dyslexicFont,
    reducedMotion,
    bionicReading,
    focusMode,
    colorBlindness,
    largeCursor,
    audioGuide,
    readingRuler,
    visualAlerts,
    updateSettings,
    resetSettings,
    triggerVisualAlert
  } = useAccessibility();

  return (
    <ModalSurface open={isOpen} onClose={onClose} label={t('dialogLabel')} id="accessibility-menu-panel" className="ef-accessibility-modal">
      <div className="ef-accessibility-panel">
            {/* Header */}
            <div className="flex items-center justify-between p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-sky-700 text-white shadow-xs">
                  <Accessibility size={18} strokeWidth={2.5} />
                </div>
                <div>
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-950 dark:text-white">
                    {t('title')}
                  </h2>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                    {t('subtitle')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={resetSettings}
                  className="min-h-[44px] min-w-[44px] p-1.5 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                  title={t('resetTitle')}
                  aria-label={t('resetAria')}
                >
                  <RotateCcw size={16} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] min-w-[44px] p-1.5 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                  title={t('closeTitle')}
                  aria-label={t('closeAria')}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="ef-a11y-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-5 divide-y divide-line">

              <section className="space-y-2">
                <h3 className="text-sm font-bold">{t('quickProfiles.title')}</h3>
                <AccessibilitySyncStatus/>
                  <DisabilityQuickBar inPanel />
              </section>
              <section className="space-y-2 pt-3.5">
                <span id="theme-picker-label" className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Palette size={15} className="text-sky-700 dark:text-sky-400" />
                  {t('theme.title')}
                </span>
                <div
                  role="group"
                  aria-labelledby="theme-picker-label"
                  className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  {THEME_OPTIONS.map(({ id, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={theme === id}
                      onClick={() => updateSettings({ theme: id })}
                      title={t(`theme.options.${id}.hint`)}
                      className={`min-h-[44px] px-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        theme === id
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-sm'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Icon size={14} aria-hidden="true" />
                      {t(`theme.options.${id}.label`)}
                    </button>
                  ))}
                </div>
              </section>

              {/* Metin Boyutu */}
              <section className="space-y-2 pt-3.5">
                <label className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Type size={15} className="text-sky-700 dark:text-sky-400" />
                    {t('fontSize.title')}
                  </span>
                  <span className="text-[10px] uppercase font-black text-sky-800 dark:text-sky-300 bg-sky-100 dark:bg-sky-950 px-2 py-0.5 rounded-md border border-sky-300 dark:border-sky-800">
                    {fontSize.toUpperCase()}
                  </span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
                  {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={fontSize===size} onClick={() => updateSettings({ fontSize: size })}
                      className={`min-h-[44px] text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center ${
                        fontSize === size
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-sm'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                      }`}
                    >
                      {t(`fontSize.sizes.${size}`)}
                    </button>
                  ))}
                </div>
              </section>

              {/* Görme Engelli & Az Görenler: Kontrast, Sesli Rehber, Büyük İmleç */}
              <section className="pt-3.5 space-y-2.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  {t('vision.title')}
                </span>

                {/* Yüksek Kontrast */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="flex items-center gap-2.5">
                    <Eye size={17} className="text-amber-600 dark:text-amber-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900                       dark:text-white">{t('vision.highContrast.label')}</div>
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('vision.highContrast.description')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={t('vision.highContrast.label')} aria-checked={highContrast}
                    onClick={() => updateSettings({ highContrast: !highContrast })}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      highContrast ? 'bg-amber-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        highContrast ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Sesli Okuma Rehberi (TTS) */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="flex items-center gap-2.5">
                    <Volume2 size={17} className="text-sky-600 dark:text-sky-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900                       dark:text-white">{t('vision.audioGuide.label')}</div>
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('vision.audioGuide.description')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={t('vision.audioGuide.label')} aria-checked={audioGuide}
                    onClick={() => updateSettings({ audioGuide: !audioGuide })}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      audioGuide ? 'bg-sky-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        audioGuide ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Büyük İmleç */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="flex items-center gap-2.5">
                    <MousePointer2 size={17} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900                       dark:text-white">{t('vision.largeCursor.label')}</div>
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('vision.largeCursor.description')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={t('vision.largeCursor.label')} aria-checked={largeCursor}
                    onClick={() => updateSettings({ largeCursor: !largeCursor })}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      largeCursor ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        largeCursor ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </section>

              {/* Renk Körlüğü Simülasyonu ve Düzeltmesi */}
              <section className="pt-3.5 space-y-2">
                <label className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Palette size={15} className="text-rose-600 dark:text-rose-400" />
                    {t('colorBlindness.title')}
                  </span>
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {COLOR_BLINDNESS_FILTERS.map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      aria-pressed={colorBlindness===filter} onClick={() => updateSettings({ colorBlindness: filter })}
                      className={`min-h-[44px] px-2.5 py-1.5 text-xs font-bold rounded-lg border text-left transition-all cursor-pointer ${
                        colorBlindness === filter
                          ? 'bg-rose-700 text-white border-rose-800 shadow-xs'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {t(`colorBlindness.filters.${filter}`)}
                    </button>
                  ))}
                </div>
              </section>

              {/* Disleksi & DEHB & Odaklanma Araçları */}
              <section className="pt-3.5 space-y-2.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  {t('neuro.title')}
                </span>

                <div className="space-y-1.5">
                  <span id="reading-font-label" className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <BookOpen size={15} className="text-teal-600 dark:text-teal-400" />
                    {t('neuro.readingFont.title')}
                  </span>
                  <div role="group" aria-labelledby="reading-font-label" className="space-y-1.5">
                    {READING_FONT_OPTIONS.map(({ id, fontFamily }) => (
                      <button
                        key={id}
                        type="button"

                        aria-pressed={readingFont === id}
                        onClick={() => updateSettings({ readingFont: id })}
                        className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                          readingFont === id
                            ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/60 dark:border-teal-400'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-400 dark:hover:border-slate-600'
                        }`}
                      >
                        <span className="block text-sm font-bold text-slate-900 dark:text-white" style={{ fontFamily }}>
                          {t('neuro.readingFont.sample', { label: t(`neuro.readingFont.options.${id}.label`) })}
                        </span>
                        <span className="block text-[10px] text-slate-600 dark:text-slate-400">{t(`neuro.readingFont.options.${id}.hint`)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="flex items-center gap-2.5">
                    <Type size={17} className="text-teal-600 dark:text-teal-400 shrink-0" />
                    <div>
                      <div id="reading-spacing-label" className="text-xs font-bold                       text-slate-900 dark:text-white">{t('neuro.spacing.label')}</div>
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('neuro.spacing.description')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-labelledby="reading-spacing-label"
                    aria-label={t('neuro.spacing.label')} aria-checked={dyslexicFont}
                    onClick={() => updateSettings({ dyslexicFont: !dyslexicFont })}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      dyslexicFont ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        dyslexicFont ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Okuma Cetveli (Reading Ruler) */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="flex items-center gap-2.5">
                    <Zap size={17} className="text-yellow-600 dark:text-yellow-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900                       dark:text-white">{t('neuro.readingRuler.label')}</div>
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('neuro.readingRuler.description')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={t('neuro.readingRuler.label')} aria-checked={readingRuler}
                    onClick={() => updateSettings({ readingRuler: !readingRuler })}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      readingRuler ? 'bg-yellow-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        readingRuler ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Biyonik Okuma */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="flex items-center gap-2.5">
                    <Type size={17} className="text-blue-600 dark:text-blue-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900                       dark:text-white">{t('neuro.bionicReading.label')}</div>
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('neuro.bionicReading.description')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={t('neuro.bionicReading.label')} aria-checked={bionicReading}
                    onClick={() => updateSettings({ bionicReading: !bionicReading })}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      bionicReading ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        bionicReading ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </section>

              {/* İşitme Engelli Bireyler: Görsel Flaş Bildirimler */}
              <section className="pt-3.5 space-y-2.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  {t('hearing.title')}
                </span>
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="flex items-center gap-2.5">
                    <BellRing size={17} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900                       dark:text-white">{t('hearing.visualAlerts.label')}</div>
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('hearing.visualAlerts.description')}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={t('hearing.visualAlerts.label')} aria-checked={visualAlerts}
                    onClick={() => {
                      updateSettings({ visualAlerts: !visualAlerts });
                      if (!visualAlerts) triggerVisualAlert('success');
                    }}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      visualAlerts ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        visualAlerts ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </section>

              <section className="pt-4 space-y-2.5">
                <h3 className="text-sm font-bold">{t('motion.title')}</h3>
                {([
                  { key: 'reducedMotion', active: reducedMotion, label: t('motion.reduced'), description: t('motion.reducedDescription') },
                  { key: 'focusMode', active: focusMode, label: t('motion.focus'), description: t('motion.focusDescription') },
                ] as const).map(({key, active, label, description}) => (
                  <button type="button" key={key} role="switch" aria-checked={active} aria-label={label}
                    onClick={() => updateSettings({[key]: !active})}
                    className="ef-a11y-row w-full flex items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3 text-left">
                    <span><strong className="block text-sm">{label}</strong><span className="block text-xs text-fg-4">{description}</span></span>
                    <span aria-hidden="true" className={`ef-switch-track ${active ? 'is-on' : ''}`}><span/></span>
                  </button>
                ))}
              </section>
              {/* Kısayol Tuşları Bilgilendirmesi */}
              <section className="pt-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <Keyboard size={15} className="text-slate-600 dark:text-slate-400" />
                  <span>{t('shortcuts.title')}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 font-mono text-[10px] border shadow-xs">Alt + A</kbd> : {t('shortcuts.thisMenu')}</div>
                  <div><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 font-mono text-[10px] border shadow-xs">Alt + H</kbd> : {t('shortcuts.home')}</div>
                  <div><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 font-mono text-[10px] border shadow-xs">Alt + C</kbd> : {t('shortcuts.calculator')}</div>
                  <div><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 font-mono text-[10px] border shadow-xs">Alt + N</kbd> : {t('shortcuts.newTopic')}</div>
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 text-center shrink-0">
              <Link
                href="/accessibility-settings"
                onClick={onClose}
                className="text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
              >
                <span>{t('footerLink')}</span>
                <ExternalLink size={12} />
              </Link>
            </div>
      </div>
    </ModalSurface>
  );
}
