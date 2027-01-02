'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from './auth-provider';
import { RouteAnnouncer } from './route-announcer';
import { resolveTheme, resolveReadingFont, type ThemePreference, type ReadingFont } from '@/lib/theme';
import { defaultAccessibilitySettings,normalizeAccessibilitySettings,mergeAccessibilityEdits,accessibilityWriteVerified,type AccessibilitySettings,type FontSize } from '@/lib/accessibility-settings';
import { useIntlLocale } from '@/hooks/use-locale-format';
import {clampReadingRulerCenter,focusReadingRulerCenter,READING_RULER_HALF_HEIGHT} from '@/lib/reading-ruler-position';

export { resolveTheme, type ThemePreference, type ReadingFont };

export type {FontSize,AccessibilitySettings};
export type AccessibilitySyncStatus='device'|'session'|'loading'|'saving'|'synced'|'error';
interface AccessibilityContextType extends AccessibilitySettings{
 updateSettings:(newSettings:Partial<AccessibilitySettings>)=>void;
 resetSettings:()=>void;
 triggerVisualAlert:(type?:'info'|'success'|'warning')=>void;
 syncStatus:AccessibilitySyncStatus;
 readingPresenceAllowed:boolean;
 retrySync:()=>void;
}
const defaultSettings=defaultAccessibilitySettings;

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

/**
 * Accessibility preferences provider. Supports adjustable presentation and assistive controls; conformance is evaluated separately.
 * Designed for TEKNOFEST 2027 Engelsiz Yaşam Teknolojileri.
 * 
 * Supports:
 * - Visually impaired: High contrast, screen-reader audio guide (Web Speech TTS), large cursors, SVG colorblind matrices.
 * - Hearing impaired: Visual flash notifications, tactile feedback cues.
 * - Neurodiverse / Dyslexia / ADHD: OpenDyslexic font, reading ruler guide, focus mode dimmer, bionic reading parser.
 * - Motor impaired: 44px+ touch targets, keyboard hotkeys trap & navigation.
 */
export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const {user,readOnly}=useAuth();
  const locale=useIntlLocale(),tProvider=useTranslations('a11y.provider');
  const [settings,setSettings]=useState<AccessibilitySettings>(defaultSettings);
  const [isInitialLoad,setIsInitialLoad]=useState(true);
  const [syncStatus,setSyncStatus]=useState<AccessibilitySyncStatus>('device');
  const [readyAccount,setReadyAccount]=useState<string|null>(null);
  const [confirmedPresence,setConfirmedPresence]=useState<{account:string;generation:number;value:boolean}|null>(null);
  const [retryNonce,setRetryNonce]=useState(0);
  const [saveVersion,setSaveVersion]=useState(0);
  const [visualFlash,setVisualFlash]=useState<string|null>(null);
  const [rulerY,setRulerY]=useState(200);
  const account=readOnly?null:user?.id||null;
  const accountRef=React.useRef<string|null>(null),renderedAccount=React.useRef(account),generation=React.useRef(0);
  const dirtyKeys=React.useRef(new Set<keyof AccessibilitySettings>()),lastSyncedSettings=React.useRef<string|null>(null);
  renderedAccount.current=account;
  const latestSettings=React.useRef(settings);
  const applySettings=React.useCallback((next:AccessibilitySettings)=>{latestSettings.current=next;setSettings(next)},[]);
  const writeQueue=React.useRef<Promise<void>>(Promise.resolve());
  const flashTimer=React.useRef<ReturnType<typeof setTimeout>|null>(null);
  latestSettings.current=settings;

  useEffect(()=>{
    try{const saved=localStorage.getItem('engelsiz_a11y_prefs');if(saved)applySettings(normalizeAccessibilitySettings(JSON.parse(saved)));}
    catch{setSyncStatus('session');}
    setIsInitialLoad(false);
  },[applySettings]);

  // Presentation stays available on this device, but named reading presence
  // requires an exact current-account cloud preference or verified explicit save.
  useEffect(()=>{
    if(isInitialLoad)return;
    let cancelled=false;
    const ticket=++generation.current;
    const active=()=>!cancelled&&renderedAccount.current===account&&generation.current===ticket;
    if(accountRef.current!==account){
      accountRef.current=account;dirtyKeys.current.clear();lastSyncedSettings.current=null;
      if(account)applySettings({...latestSettings.current,showReadingPresence:false});
    }
    setConfirmedPresence(null);setReadyAccount(null);
    if(!account||!isSupabaseConfigured){setSyncStatus('device');return;}
    setSyncStatus('loading');
    const deviceSnapshot={...latestSettings.current,showReadingPresence:false};
    const load=async()=>{
      try{
        const {data,error}=await supabase.from('profiles').select('id,accessibility_prefs').eq('id',account).maybeSingle();
        if(!active())return;
        if(error||data?.id!==account)throw Error();
        const raw=data.accessibility_prefs;
        if(raw!==null&&(!raw||typeof raw!=='object'||Array.isArray(raw)))throw Error();
        // No explicit stored privacy choice is not permission to announce the name.
        const cloud=raw===null?deviceSnapshot:normalizeAccessibilitySettings(raw);
        cloud.showReadingPresence=raw?.showReadingPresence===true;
        const merged=mergeAccessibilityEdits(cloud,latestSettings.current,dirtyKeys.current);
        lastSyncedSettings.current=JSON.stringify(cloud);
        applySettings(merged);
        setConfirmedPresence({account,generation:ticket,value:cloud.showReadingPresence});
        setSyncStatus(JSON.stringify(merged)!==lastSyncedSettings.current?'saving':raw===null?'device':'synced');
        setReadyAccount(account);
      }catch{if(active()){setConfirmedPresence(null);setSyncStatus('error');}}
    };
    void load();
    return()=>{cancelled=true;if(generation.current===ticket)generation.current++;};
  },[account,isInitialLoad,retryNonce,applySettings]);

  useEffect(() => {
    if (settings.theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => document.documentElement.setAttribute('data-theme', resolveTheme('system'));
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings.theme]);

  // Apply settings to DOM and persist locally & cloud
  useEffect(() => {
    if (isInitialLoad) return;

    try {
      const root = document.documentElement;
      root.setAttribute('data-theme', resolveTheme(settings.theme));
      root.setAttribute('data-reading-font', resolveReadingFont(settings.readingFont));
      root.setAttribute('data-font-size', settings.fontSize);
      root.classList.toggle('high-contrast', settings.highContrast);
      root.classList.toggle('dyslexic-font', settings.dyslexicFont);
      root.classList.toggle('reduced-motion', settings.reducedMotion);
      root.classList.toggle('bionic-reading', settings.bionicReading);
      root.classList.toggle('focus-mode', settings.focusMode);
      root.classList.toggle('large-cursor', settings.largeCursor);
      root.classList.toggle('reading-ruler-active', settings.readingRuler);

      // Color blindness filters
      root.classList.remove('protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia');
      if (settings.colorBlindness && settings.colorBlindness !== 'none') {
        root.classList.add(settings.colorBlindness);
      }

      // Persist in localStorage
      localStorage.setItem('engelsiz_a11y_prefs', JSON.stringify(settings));
    } catch (e) {
      if(!account)setSyncStatus('session');
    }

  }, [settings,isInitialLoad,account]);

  // Debounce edits; serialize writes. Only explicit current-account edits
  // can cause a write, and success requires exact returned identity and values.
  useEffect(()=>{
    if(isInitialLoad||!account||readyAccount!==account||!isSupabaseConfigured||!dirtyKeys.current.size)return;
    const serialized=JSON.stringify(settings);
    if(serialized===lastSyncedSettings.current)return;
    const ticket=generation.current,snapshot=settings;
    const active=()=>renderedAccount.current===account&&generation.current===ticket;
    setSyncStatus('saving');
    const timer=setTimeout(()=>{
      writeQueue.current=writeQueue.current.catch(()=>{}).then(async()=>{
        if(!active()||JSON.stringify(latestSettings.current)!==serialized||lastSyncedSettings.current===serialized)return;
        setSyncStatus('saving');
        try{
          const {data,error}=await supabase.from('profiles').update({accessibility_prefs:snapshot,updated_at:new Date().toISOString()}).eq('id',account).select('id,accessibility_prefs').maybeSingle();
          if(!active())return;
          if(error||!accessibilityWriteVerified(data,account,snapshot))throw Error();
          lastSyncedSettings.current=serialized;
          setConfirmedPresence({account,generation:ticket,value:snapshot.showReadingPresence});
          for(const key of dirtyKeys.current)if(latestSettings.current[key]===snapshot[key])dirtyKeys.current.delete(key);
          if(JSON.stringify(latestSettings.current)===serialized)setSyncStatus('synced');
          else{setSyncStatus('saving');setSaveVersion(v=>v+1);}
        }catch{if(active()){setConfirmedPresence(null);setSyncStatus('error');}}
      });
    },400);
    return()=>clearTimeout(timer);
  },[settings,account,readyAccount,isInitialLoad,retryNonce,saveVersion]);

  // The reading band follows the pointer, or the current keyboard target
  // after native/explicit scrolling has actually repositioned that target.
  useEffect(() => {
    if (!settings.readingRuler || typeof window === 'undefined') return;

    let frame:number|null=null;
    let focusTarget:HTMLElement|null=null;
    const update=()=>{
      frame=null;
      if(focusTarget&&focusTarget.isConnected&&document.activeElement===focusTarget){
        const center=focusReadingRulerCenter(focusTarget.getBoundingClientRect(),window.innerHeight);
        if(center!==null){setRulerY(center);return;}
      }
      setRulerY(y=>clampReadingRulerCenter(y,window.innerHeight));
    };
    const schedule=()=>{
      if(frame===null)frame=window.requestAnimationFrame(update);
    };
    const handlePointer=(event:PointerEvent)=>{
      focusTarget=null;
      setRulerY(clampReadingRulerCenter(event.clientY,window.innerHeight));
    };
    const followFocus=(element:EventTarget|null)=>{
      focusTarget=element instanceof HTMLElement&&element!==document.body&&element!==document.documentElement?element:null;
      schedule();
    };
    const handleFocus=(event:FocusEvent)=>followFocus(event.target);
    // Enabling the ruler from a keyboard-operated setting is also a focus
    // transition, even though focusin occurred before the feature was enabled.
    followFocus(document.activeElement);
    window.addEventListener('pointermove',handlePointer,{passive:true});
    document.addEventListener('focusin',handleFocus);
    // Scroll events from inner scroll containers do not bubble; capture them.
    window.addEventListener('scroll',schedule,{capture:true,passive:true});
    window.addEventListener('resize',schedule,{passive:true});
    return ()=>{
      if(frame!==null)window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove',handlePointer);
      document.removeEventListener('focusin',handleFocus);
      window.removeEventListener('scroll',schedule,true);
      window.removeEventListener('resize',schedule);
    };
  }, [settings.readingRuler]);

  // Visual Alert for Hearing Impaired
  const triggerVisualAlert = React.useCallback((type: 'info' | 'success' | 'warning' = 'info') => {
    if (!settings.visualAlerts) return;
    setVisualFlash(type);
    if(flashTimer.current)clearTimeout(flashTimer.current);
    flashTimer.current=setTimeout(()=>setVisualFlash(null),900);
  }, [settings.visualAlerts]);
  useEffect(()=>()=>{if(flashTimer.current)clearTimeout(flashTimer.current);},[]);

  // Audio Guide (Hover & Focus TTS Screen-Reader Mode)
  useEffect(() => {
    if (isInitialLoad || !settings.audioGuide) return;

    let lastText = '';
    let speechTimeout: NodeJS.Timeout;

    const handleHoverFocus = (e: Event) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      const interactive = target.closest('button, a, h1, h2, h3, h4, h5, h6, [role="button"], label, p, input, textarea');
      if (!interactive) return;

      let text = '';
      if (interactive.tagName === 'INPUT' || interactive.tagName === 'TEXTAREA') {
        const input=interactive as HTMLInputElement;
        text=interactive.getAttribute('aria-label')||Array.from(input.labels||[]).map(label=>label.textContent).join(' ')||input.placeholder||'';
      } else {
        text = interactive.getAttribute('aria-label') || interactive.textContent || '';
      }
      
      const trimmed = text.trim().substring(0, 150);
      if (trimmed && trimmed !== lastText) {
        lastText = trimmed;
        clearTimeout(speechTimeout);
        speechTimeout = setTimeout(() => {
          if (typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(trimmed);
            utterance.lang = locale;
            utterance.rate = 1.05;
            window.speechSynthesis.speak(utterance);
          }
        }, 150);
      }
    };

    const handleMouseLeave = () => {
      lastText = '';
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };

    document.addEventListener('mouseover', handleHoverFocus);
    document.addEventListener('focusin', handleHoverFocus);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      document.removeEventListener('mouseover', handleHoverFocus);
      document.removeEventListener('focusin', handleHoverFocus);
      document.removeEventListener('mouseleave', handleMouseLeave);
      clearTimeout(speechTimeout);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [settings.audioGuide,isInitialLoad,locale]);

  const updateSettings = React.useCallback((newSettings: Partial<AccessibilitySettings>) => {
    const previous=latestSettings.current,next=normalizeAccessibilitySettings(newSettings,previous);
    if(renderedAccount.current&&renderedAccount.current===accountRef.current){
      for(const key of Object.keys(newSettings) as (keyof AccessibilitySettings)[]){
        if(Object.prototype.hasOwnProperty.call(defaultSettings,key)&&next[key]===newSettings[key])dirtyKeys.current.add(key);
      }
    }
    applySettings(next);
  }, [applySettings]);

  const resetSettings = React.useCallback(() => {
    // Reading presence is a privacy preference, not a presentation preset.
    const {showReadingPresence:_,...presentation}=defaultSettings;
    updateSettings(presentation);
  }, [updateSettings]);
  const retrySync=React.useCallback(()=>setRetryNonce(n=>n+1),[]);

  const accessibilityClasses = !isInitialLoad && settings.highContrast ? 'contrast-more' : '';

  const readingPresenceAllowed=Boolean(account&&confirmedPresence?.account===account&&confirmedPresence.generation===generation.current&&confirmedPresence.value&&settings.showReadingPresence);
  const contextValue = React.useMemo(() => ({
    ...settings,
    updateSettings,
    resetSettings,
    triggerVisualAlert,syncStatus,retrySync,readingPresenceAllowed
  }), [settings, updateSettings, resetSettings, triggerVisualAlert,syncStatus,retrySync,readingPresenceAllowed]);

  return (
    <AccessibilityContext.Provider value={contextValue}>
      <div className={`accessibility-wrapper min-h-screen ${accessibilityClasses}`}>
        <RouteAnnouncer />

        {/* Visual Flash Notification for Deaf / Hearing-Impaired Users */}
        {visualFlash && (
          <div 
            role="status"
            aria-label={tProvider('visualAlertLabel')}
            className={`fixed inset-0 pointer-events-none z-[999999] border-4 ${
              visualFlash === 'success' 
                ? 'border-emerald-500' 
                : visualFlash === 'warning' 
                  ? 'border-amber-500' 
                  : 'border-sky-500'
            }`} 
          />
        )}

        {/* Reading Ruler for Dyslexia & ADHD Focus */}
        {settings.readingRuler && (
          <div
            aria-hidden="true"
            className="reading-ruler fixed left-0 right-0 pointer-events-none z-[999998] transition-none"
            style={{
              top: `${rulerY - READING_RULER_HALF_HEIGHT}px`,
              height: `${READING_RULER_HALF_HEIGHT*2}px`,
              backgroundColor: 'rgba(254, 240, 138, 0.22)',
              borderTop: '2px solid rgba(234, 179, 8, 0.75)',
              borderBottom: '2px solid rgba(234, 179, 8, 0.75)',
              boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.15)',
            }}
          />
        )}

        {children}
        
        {/* Colour-vision correction (daltonization) filters: shift confusable hues apart */}
        <svg style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} aria-hidden="true">
          <defs>
            <filter id="protanopia" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="1 0 0 0 0  -0.255 1.255 0 0 0  0.303 -0.545 1.242 0 0  0 0 0 1 0" />
            </filter>
            <filter id="deuteranopia" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="1 0 0 0 0  -0.438 1.438 0 0 0  0.262 -0.562 1.3 0 0  0 0 0 1 0" />
            </filter>
            <filter id="tritanopia" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="1.05 -0.382 0.332 0 0  0 1.234 -0.234 0 0  0 0 1 0 0  0 0 0 1 0" />
            </filter>
            <filter id="achromatopsia">
              <feColorMatrix type="matrix" values="0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0, 0, 0, 1, 0" />
            </filter>
          </defs>
        </svg>
      </div>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) throw new Error('useAccessibility must be used within AccessibilityProvider');
  return context;
}
