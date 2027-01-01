'use client';

import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Accessibility,ArrowRight,BookOpen,Ear,Eye,Keyboard,RotateCcw,X} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {useUiText} from '@/hooks/use-ui-text';
import {ModalSurface} from '@/components/layout/modal-surface';
import {useAccessibility} from '@/components/providers/accessibility-provider';
import {AccessibilitySyncStatus} from './sync-status';
import {DisabilityQuickBar} from './disability-quick-bar';
import {ChoiceGroup,Toggle} from './settings-controls';

const THEMES=['dark','light','sepia','system'] as const;
const SIZES=['sm','md','lg','xl'] as const;
const FONTS=[
 {id:'default',fontFamily:'var(--font-atkinson)'},
 {id:'lexend',fontFamily:'var(--font-lexend)'},
 {id:'opendyslexic',fontFamily:'"OpenDyslexic"'}
] as const;
const FILTERS=['none','protanopia','deuteranopia','tritanopia','achromatopsia'] as const;

export function AccessibilityMenu({isOpen,onClose}:{isOpen:boolean;onClose:()=>void}){
 const t=useTranslations('a11y.menu'),ui=useUiText(),a=useAccessibility();
 const closeRef=useRef<HTMLButtonElement>(null);
 const [demo,setDemo]=useState(false),demoTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{
  if(!isOpen||!a.visualAlerts){setDemo(false);if(demoTimer.current)clearTimeout(demoTimer.current);}
  return()=>{if(demoTimer.current)clearTimeout(demoTimer.current);};
 },[isOpen,a.visualAlerts]);
 const previewAlert=()=>{
  a.triggerVisualAlert('info');
  setDemo(true);
  if(demoTimer.current)clearTimeout(demoTimer.current);
  demoTimer.current=setTimeout(()=>setDemo(false),1600);
 };
 return <ModalSurface open={isOpen} onClose={onClose} label={t('dialogLabel')} id="accessibility-menu-panel" className="ef-accessibility-modal" initialFocusRef={closeRef}>
  <div className="ef-accessibility-panel" data-notification-demo={demo}>
   <header className="ef-a11y-menu-header">
    <div className="ef-a11y-menu-title"><Accessibility size={24} aria-hidden="true"/><div><h2>{t('title')}</h2><p>{t('subtitle')}</p></div></div>
    <div className="ef-a11y-menu-actions">
     <button type="button" className="ef-secondary" title={t('resetTitle')} aria-label={t('resetAria')} onClick={a.resetSettings}><RotateCcw size={18} aria-hidden="true"/></button>
     <button ref={closeRef} type="button" className="ef-secondary" title={t('closeTitle')} aria-label={t('closeAria')} onClick={onClose}><X size={21} aria-hidden="true"/></button>
    </div>
   </header>
   <div className="ef-a11y-body">
    <section aria-labelledby="a11y-quick-title">
     <h3 id="a11y-quick-title">{t('quickProfiles.title')}</h3>
     <p className="ef-a11y-menu-description">{ui('İhtiyacınız olan destekleri birlikte kullanabilirsiniz.','Combine the support profiles you need.')}</p>
     <AccessibilitySyncStatus/>
     <DisabilityQuickBar inPanel/>
    </section>
    <section aria-labelledby="a11y-vision-title">
     <h3 id="a11y-vision-title"><Eye size={20} aria-hidden="true"/>{t('vision.title')}</h3>
     <ChoiceGroup title={t('theme.title')} choices={THEMES.map(id=>({id,label:t(`theme.options.${id}.label`),description:t(`theme.options.${id}.hint`)}))} value={a.theme} onChange={theme=>a.updateSettings({theme})}/>
     <ChoiceGroup title={t('fontSize.title')} choices={SIZES.map(id=>({id,label:t(`fontSize.sizes.${id}`)}))} value={a.fontSize} onChange={fontSize=>a.updateSettings({fontSize})}/>
     <Toggle label={t('vision.highContrast.label')} description={t('vision.highContrast.description')} active={a.highContrast} onChange={()=>a.updateSettings({highContrast:!a.highContrast})}/>
     <Toggle label={t('vision.audioGuide.label')} description={t('vision.audioGuide.description')} active={a.audioGuide} onChange={()=>a.updateSettings({audioGuide:!a.audioGuide})}/>
     <Toggle label={t('vision.largeCursor.label')} description={t('vision.largeCursor.description')} active={a.largeCursor} onChange={()=>a.updateSettings({largeCursor:!a.largeCursor})}/>
     <ChoiceGroup title={t('colorBlindness.title')} choices={FILTERS.map(id=>({id,label:t(`colorBlindness.filters.${id}`)}))} value={a.colorBlindness} onChange={colorBlindness=>a.updateSettings({colorBlindness})}/>
    </section>
    <section aria-labelledby="a11y-reading-title">
     <h3 id="a11y-reading-title"><BookOpen size={20} aria-hidden="true"/>{t('neuro.title')}</h3>
     <ChoiceGroup stacked title={t('neuro.readingFont.title')} choices={FONTS.map(({id,fontFamily})=>({id,fontFamily,label:t(`neuro.readingFont.options.${id}.label`),description:t(`neuro.readingFont.options.${id}.hint`),sample:t('neuro.readingFont.sample',{label:t(`neuro.readingFont.options.${id}.label`)})}))} value={a.readingFont} onChange={readingFont=>a.updateSettings({readingFont})}/>
     <Toggle label={t('neuro.spacing.label')} description={t('neuro.spacing.description')} active={a.dyslexicFont} onChange={()=>a.updateSettings({dyslexicFont:!a.dyslexicFont})}/>
     <Toggle label={t('neuro.readingRuler.label')} description={ui('İşaretçiyi veya klavye odağını izleyen okuma şeridi.','A reading band follows your pointer or keyboard focus.')} active={a.readingRuler} onChange={()=>a.updateSettings({readingRuler:!a.readingRuler})}/>
     <Toggle label={t('neuro.bionicReading.label')} description={t('neuro.bionicReading.description')} active={a.bionicReading} onChange={()=>a.updateSettings({bionicReading:!a.bionicReading})}/>
     <Toggle label={t('motion.focus')} description={t('motion.focusDescription')} active={a.focusMode} onChange={()=>a.updateSettings({focusMode:!a.focusMode})}/>
    </section>
    <section aria-labelledby="a11y-hearing-title">
     <h3 id="a11y-hearing-title"><Ear size={20} aria-hidden="true"/>{ui('İşitme ve hareket desteği','Hearing and motor support')}</h3>
     <Toggle label={t('hearing.visualAlerts.label')} description={t('hearing.visualAlerts.description')} active={a.visualAlerts} onChange={()=>a.updateSettings({visualAlerts:!a.visualAlerts})}/>
     {a.visualAlerts&&<><button type="button" className="ef-secondary" onClick={previewAlert}>{ui('Görsel bildirimi dene','Try a visual notification')}</button>
      <div className="ef-a11y-demo-status" role="status">{demo?ui('Örnek bildirim: çerçeve vurgulandı.','Sample notification: the border is highlighted.'):''}</div></>}
     <Toggle label={t('motion.reduced')} description={t('motion.reducedDescription')} active={a.reducedMotion} onChange={()=>a.updateSettings({reducedMotion:!a.reducedMotion})}/>
    </section>
    <section aria-labelledby="a11y-keyboard-title">
     <h3 id="a11y-keyboard-title"><Keyboard size={20} aria-hidden="true"/>{t('shortcuts.title')}</h3>
     <dl className="ef-a11y-shortcuts">
      {([['Alt + A','thisMenu'],['Alt + H','home'],['Alt + C','calculator'],['Alt + N','newTopic']] as const).map(([keys,label])=><div key={keys}><dt><kbd>{keys}</kbd></dt><dd>{t(`shortcuts.${label}`)}</dd></div>)}
     </dl>
    </section>
   </div>
   <footer className="ef-a11y-menu-footer"><Link href="/accessibility-settings" onClick={onClose} className="ef-secondary">{t('footerLink')}<ArrowRight size={18} aria-hidden="true"/></Link></footer>
  </div>
 </ModalSurface>;
}
