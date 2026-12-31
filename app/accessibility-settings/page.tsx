'use client';
export const dynamic='force-dynamic';

import React,{useId} from 'react';
import Link from 'next/link';
import {useTranslations} from 'next-intl';
import {useUiText} from '@/hooks/use-ui-text';
import {useAccessibility,type ThemePreference,type ReadingFont,type FontSize} from '@/components/providers/accessibility-provider';
import {DisabilityQuickBar} from '@/components/accessibility/disability-quick-bar';
import {AccessibilitySyncStatus} from '@/components/accessibility/sync-status';
import {useConfirmAction} from '@/components/layout/confirm-action';
import {Accessibility,Contrast,Type,Eye,Ear,MousePointer2,BookOpen,Volume2,Wind,RotateCcw,Check,Monitor,Shield,ArrowRight} from 'lucide-react';

const THEMES=['dark','light','sepia','system'] as const;
const SIZES=['sm','md','lg','xl'] as const;
const FONTS=['default','lexend','opendyslexic'] as const;
const FILTERS=['none','protanopia','deuteranopia','tritanopia','achromatopsia'] as const;
function ChoiceGroup<T extends string>({id:sectionId,title,choices,value,onChange}:{id?:string;title:string;choices:{id:T;label:string;description?:string}[];value:T;onChange:(v:T)=>void}){
 const id=useId();
 return <fieldset id={sectionId} className="ef-a11y-choice"><legend id={id}>{title}</legend><div className="ef-a11y-options" role="group" aria-labelledby={id}>{choices.map(c=><button key={c.id} type="button" aria-pressed={value===c.id} onClick={()=>onChange(c.id)}><span>{c.label}{value===c.id&&<Check size={16} aria-hidden="true"/>}</span>{c.description&&<small>{c.description}</small>}</button>)}</div></fieldset>;
}
function Toggle({label,description,active,onChange}:{label:string;description:string;active:boolean;onChange:()=>void}){
 const id=useId();return <button type="button" role="switch" aria-label={label} aria-describedby={id} aria-checked={active} onClick={onChange} className="ef-a11y-toggle" data-active={active}><span><strong>{label}</strong><small id={id}>{description}</small></span><span className="ef-a11y-track" aria-hidden="true"><span/></span></button>;
}

export default function AccessibilitySettingsPage(){
 const t=useTranslations('a11y.menu'),ui=useUiText(),a=useAccessibility(),{confirmAction,confirmationDialog}=useConfirmAction();
 const reset=async()=>{if(await confirmAction({title:ui('Erişilebilirlik ayarları sıfırlansın mı?','Reset accessibility settings?'),description:ui('Görünüm ve erişilebilirlik ayarları varsayılana döner. Okuma durumu gizlilik tercihiniz korunur.','Appearance and accessibility settings return to defaults. Your reading-presence privacy preference is preserved.'),actionLabel:ui('Ayarları sıfırla','Reset settings'),destructive:true}))a.resetSettings();};
 return <div className="ef-discussion-workspace space-y-6">
  <nav aria-label={ui('Sayfa yolu','Breadcrumb')} className="ef-breadcrumb"><Link href="/">{ui('Forum','Forum')}</Link><span aria-hidden="true">/</span><span aria-current="page">{ui('Erişilebilirlik ayarları','Accessibility settings')}</span></nav>
  <section className="ef-panel ef-a11y-intro"><div className="ef-panel-heading"><div><span className="ef-eyebrow"><Accessibility size={19} aria-hidden="true"/>{ui('Kişiselleştirme','Personalisation')}</span><h1 className="text-2xl sm:text-3xl font-bold font-heading text-fg">{ui('Erişilebilirlik merkezi','Accessibility centre')}</h1><p>{ui('İhtiyacınız olan görme, işitme, okuma ve hareket desteklerini birlikte kullanabilir, dilediğiniz zaman değiştirebilirsiniz.','Combine the vision, hearing, reading and motor aids you need, and adjust them at any time.')}</p></div><button type="button" className="ef-secondary" onClick={reset}><RotateCcw size={17} aria-hidden="true"/>{ui('Varsayılana dön','Reset defaults')}</button></div><AccessibilitySyncStatus/></section>
  <div className="ef-forum-layout">
   <div className="min-w-0 space-y-5">
    <section className="ef-panel" aria-labelledby="quick-profiles"><div className="ef-panel-heading"><div><h2 id="quick-profiles">{ui('Hızlı profiller','Quick profiles')}</h2><p>{ui('Birden fazla destek profili kullanabilirsiniz. Seçili profiller işaretlenir.','You can combine multiple support profiles. Active profiles are marked.')}</p></div></div><div className="ef-a11y-section"><DisabilityQuickBar inPanel/></div></section>
    <section className="ef-panel" aria-labelledby="appearance-options"><div className="ef-panel-heading"><h2 id="appearance-options"><Eye size={21} aria-hidden="true"/> {ui('Görünüm ve görme desteği','Appearance and vision support')}</h2></div><div className="ef-a11y-section">
      <ChoiceGroup title={t('theme.title')} choices={THEMES.map(id=>({id,label:t(`theme.options.${id}.label`),description:t(`theme.options.${id}.hint`)}))} value={a.theme} onChange={(theme:ThemePreference)=>a.updateSettings({theme})}/>
      <ChoiceGroup id="text-size" title={t('fontSize.title')} choices={SIZES.map(id=>({id,label:t(`fontSize.sizes.${id}`)}))} value={a.fontSize} onChange={(fontSize:FontSize)=>a.updateSettings({fontSize})}/>
      <Toggle label={t('vision.highContrast.label')} description={t('vision.highContrast.description')} active={a.highContrast} onChange={()=>a.updateSettings({highContrast:!a.highContrast})}/>
      <Toggle label={ui('Sesli rehber','Read-aloud guide')} description={ui('Odaklanan öğelerin etiketini seslendirir. Ekran okuyucunun yerini almaz.','Reads labels of focused items aloud. It does not replace a screen reader.')} active={a.audioGuide} onChange={()=>a.updateSettings({audioGuide:!a.audioGuide})}/>
      <Toggle label={t('vision.largeCursor.label')} description={t('vision.largeCursor.description')} active={a.largeCursor} onChange={()=>a.updateSettings({largeCursor:!a.largeCursor})}/>
      <ChoiceGroup title={t('colorBlindness.title')} choices={FILTERS.map(id=>({id,label:t(`colorBlindness.filters.${id}`)}))} value={a.colorBlindness} onChange={colorBlindness=>a.updateSettings({colorBlindness})}/>
    </div></section>
    <section className="ef-panel" aria-labelledby="reading-options"><div className="ef-panel-heading"><h2 id="reading-options"><BookOpen size={21} aria-hidden="true"/> {ui('Okuma ve dikkat desteği','Reading and attention support')}</h2></div><div className="ef-a11y-section">
      <ChoiceGroup title={t('neuro.readingFont.title')} choices={FONTS.map(id=>({id,label:t(`neuro.readingFont.options.${id}.label`),description:t(`neuro.readingFont.options.${id}.hint`)}))} value={a.readingFont} onChange={(readingFont:ReadingFont)=>a.updateSettings({readingFont})}/>
      <Toggle label={t('neuro.spacing.label')} description={t('neuro.spacing.description')} active={a.dyslexicFont} onChange={()=>a.updateSettings({dyslexicFont:!a.dyslexicFont})}/>
      <Toggle label={t('neuro.readingRuler.label')} description={ui('İşaretçiyi veya klavye odağını izleyen okuma şeridi.','A reading band follows your pointer or keyboard focus.')} active={a.readingRuler} onChange={()=>a.updateSettings({readingRuler:!a.readingRuler})}/>
      <Toggle label={t('neuro.bionicReading.label')} description={t('neuro.bionicReading.description')} active={a.bionicReading} onChange={()=>a.updateSettings({bionicReading:!a.bionicReading})}/>
      <Toggle label={t('motion.focus')} description={t('motion.focusDescription')} active={a.focusMode} onChange={()=>a.updateSettings({focusMode:!a.focusMode})}/>
    </div></section>
    <section className="ef-panel" aria-labelledby="motion-options"><div className="ef-panel-heading"><h2 id="motion-options"><Ear size={21} aria-hidden="true"/> {ui('İşitme ve hareket desteği','Hearing and motor support')}</h2></div><div className="ef-a11y-section">
      <Toggle label={ui('Görsel bildirimler','Visual notifications')} description={ui('Ses gerektirmeyen, yanıp sönmeyen renkli bildirim çerçevesi.','A non-flashing coloured notification border that does not rely on sound.')} active={a.visualAlerts} onChange={()=>a.updateSettings({visualAlerts:!a.visualAlerts})}/>
      <Toggle label={t('motion.reduced')} description={t('motion.reducedDescription')} active={a.reducedMotion} onChange={()=>a.updateSettings({reducedMotion:!a.reducedMotion})}/>
      {a.visualAlerts&&<button type="button" className="ef-secondary" onClick={()=>a.triggerVisualAlert('info')}>{ui('Görsel bildirimi dene','Try a visual notification')}</button>}
    </div></section>
   </div>
   <aside className="min-w-0 space-y-5">
    <section className="ef-panel ef-sidebar"><h2><Type size={22} aria-hidden="true"/>{ui('Canlı görünüm örneği','Live reading sample')}</h2><p className="text-fg-2">{ui('Bu metin seçtiğiniz yazı boyutu, yazı tipi ve renklerle görüntülenir.','This text reflects your chosen text size, font and colours.')}</p><p><strong>{ui('Önemli bilgi:','Important:')}</strong> {ui('Her bireyin erişim ihtiyacı farklıdır. Ayarları kendi konforunuza göre değiştirebilirsiniz.','Everyone has different access needs. Adjust preferences to suit your comfort.')}</p><div className="ef-a11y-sample"><span className="ef-primary">{ui('Birincil düğme','Primary button')}</span><span className="ef-secondary">{ui('İkincil düğme','Secondary button')}</span></div></section>
    <section id="preferences" className="ef-panel ef-sidebar"><h2><Shield size={21} aria-hidden="true"/>{ui('Okuma gizliliği','Reading privacy')}</h2><Toggle label={ui('Okuma durumumu göster','Show my reading presence')} description={ui('Diğer üyeler o anda bir tartışmayı okuduğunuzu görebilir.','Other members can see that you are currently reading a discussion.')} active={a.showReadingPresence} onChange={()=>a.updateSettings({showReadingPresence:!a.showReadingPresence})}/><Link href="/tercihler" className="ef-text-link">{ui('Tüm gizlilik tercihleri','All privacy preferences')}<ArrowRight size={16}/></Link></section>
    <section className="ef-panel ef-sidebar"><h2><Accessibility size={21} aria-hidden="true"/>{ui('Erişilebilirlik yaklaşımımız','Our accessibility approach')}</h2><p>{ui('Bu ayarlar engelleri azaltmaya yardımcı olur. Erişilebilirlik, gerçek kullanıcı değerlendirmeleri ve sürekli testle geliştirilir.','These tools help reduce barriers. Accessibility improves through real user feedback and ongoing testing.')}</p><Link href="/accessibility" className="ef-text-link">{ui('Erişilebilirlik beyanı','Accessibility statement')}<ArrowRight size={16}/></Link></section>
   </aside>
  </div>{confirmationDialog}
 </div>;
}
