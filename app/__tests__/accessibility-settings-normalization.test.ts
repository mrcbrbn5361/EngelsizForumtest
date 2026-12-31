import {describe,it,expect} from 'vitest';
import {defaultAccessibilitySettings,normalizeAccessibilitySettings} from '@/lib/accessibility-settings';
import {matchingProfiles,isStandardProfile,combinedProfilePatch} from '@/components/accessibility/profile-state';
describe('accessibility defaults and overlapping profiles',()=>{
 it('ignores malformed, unknown and invalid stored fields',()=>expect(normalizeAccessibilitySettings({theme:'invalid',fontSize:'huge',readingFont:'anything',highContrast:'yes',visualAlerts:1,arbitrary:true})).toEqual(defaultAccessibilitySettings));
 it('loads valid local and cloud preferences without coercion',()=>expect(normalizeAccessibilitySettings({theme:'sepia',fontSize:'xl',highContrast:true,showReadingPresence:false})).toMatchObject({theme:'sepia',fontSize:'xl',highContrast:true,showReadingPresence:false}));
 it('applies partial updates while preserving unrelated fields',()=>expect(normalizeAccessibilitySettings({fontSize:'lg'},normalizeAccessibilitySettings({theme:'light',showReadingPresence:false}))).toMatchObject({theme:'light',fontSize:'lg',showReadingPresence:false}));
 it('supports combined hearing and vision aids',()=>{
  const vision=normalizeAccessibilitySettings(combinedProfilePatch('vision',defaultAccessibilitySettings));
  const both=normalizeAccessibilitySettings(combinedProfilePatch('hearing',vision),vision);
  expect(matchingProfiles(both)).toEqual(['vision','hearing']);expect(both.audioGuide).toBe(true);
 });
 it('switches hearing off without erasing vision support',()=>{
  const both=normalizeAccessibilitySettings({highContrast:true,fontSize:'xl',largeCursor:true,audioGuide:true,visualAlerts:true});
  const result=normalizeAccessibilitySettings(combinedProfilePatch('hearing',both),both);expect(matchingProfiles(result)).toEqual(['vision']);
 });
 it('keeps larger text and contrast when adding reading support',()=>{
  const vision=normalizeAccessibilitySettings(combinedProfilePatch('vision',defaultAccessibilitySettings));
  const both=normalizeAccessibilitySettings(combinedProfilePatch('neuro',vision),vision);expect(both.fontSize).toBe('xl');expect(both.highContrast).toBe(true);expect(matchingProfiles(both)).toContain('neuro');
 });
 it('does not label a manually adjusted setting as Standard',()=>{expect(isStandardProfile(normalizeAccessibilitySettings({fontSize:'lg'}))).toBe(false);expect(isStandardProfile(defaultAccessibilitySettings)).toBe(true);});
});
