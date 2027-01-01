import type {ReadingFont,ThemePreference} from './theme';
export type FontSize='sm'|'md'|'lg'|'xl';
export interface AccessibilitySettings{
 theme:ThemePreference;readingFont:ReadingFont;showReadingPresence:boolean;fontSize:FontSize;
 highContrast:boolean;dyslexicFont:boolean;reducedMotion:boolean;bionicReading:boolean;focusMode:boolean;
 colorBlindness:'none'|'protanopia'|'deuteranopia'|'tritanopia'|'achromatopsia';
 largeCursor:boolean;audioGuide:boolean;readingRuler:boolean;visualAlerts:boolean;
}
export const defaultAccessibilitySettings:AccessibilitySettings={
 theme:'dark',readingFont:'default',showReadingPresence:true,fontSize:'md',
 highContrast:false,dyslexicFont:false,reducedMotion:false,bionicReading:false,focusMode:false,
 colorBlindness:'none',largeCursor:false,audioGuide:false,readingRuler:false,visualAlerts:false
};
const booleans=['showReadingPresence','highContrast','dyslexicFont','reducedMotion','bionicReading','focusMode','largeCursor','audioGuide','readingRuler','visualAlerts'] as const;
export function normalizeAccessibilitySettings(input:unknown,base=defaultAccessibilitySettings):AccessibilitySettings{
 const record=input&&typeof input==='object'&&!Array.isArray(input)?input as Record<string,unknown>:{};
 const out={...base};
 if(['dark','light','sepia','system'].includes(String(record.theme)))out.theme=record.theme as ThemePreference;
 if(['default','lexend','opendyslexic'].includes(String(record.readingFont)))out.readingFont=record.readingFont as ReadingFont;
 if(['sm','md','lg','xl'].includes(String(record.fontSize)))out.fontSize=record.fontSize as FontSize;
 if(['none','protanopia','deuteranopia','tritanopia','achromatopsia'].includes(String(record.colorBlindness)))out.colorBlindness=record.colorBlindness as AccessibilitySettings['colorBlindness'];
 for(const key of booleans)if(typeof record[key]==='boolean')out[key]=record[key] as boolean;
 return out;
}

/** Preserve only keys intentionally edited during this account's cloud load. */
export function mergeAccessibilityEdits(cloud:AccessibilitySettings,local:AccessibilitySettings,dirty:ReadonlySet<keyof AccessibilitySettings>):AccessibilitySettings{
 const patch=Object.fromEntries([...dirty].map(key=>[key,local[key]]));
 return normalizeAccessibilitySettings(patch,cloud);
}

/** Compare the persisted values, not normalized fallbacks or a nonmatching row. */
export function accessibilityWriteVerified(row:unknown,account:string,expected:AccessibilitySettings):boolean{
 if(!row||typeof row!=='object'||Array.isArray(row))return false;
 const record=row as Record<string,unknown>,prefs=record.accessibility_prefs;
 if(record.id!==account||!prefs||typeof prefs!=='object'||Array.isArray(prefs))return false;
 return Object.entries(expected).every(([key,value])=>Object.prototype.hasOwnProperty.call(prefs,key)&&(prefs as Record<string,unknown>)[key]===value);
}
