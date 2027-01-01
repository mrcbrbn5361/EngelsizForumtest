import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {normalizeAccessibilitySettings,mergeAccessibilityEdits,accessibilityWriteVerified} from '@/lib/accessibility-settings';
const provider=readFileSync('components/providers/accessibility-provider.tsx','utf8');
const discussion=readFileSync('app/discussions/[id]/DiscussionDetailClient.tsx','utf8');
describe('accessibility account save and reading privacy',()=>{
 it('preserves only intentionally edited keys while loading account settings',()=>{
  const cloud=normalizeAccessibilitySettings({showReadingPresence:false,fontSize:'xl',theme:'light'});
  const device=normalizeAccessibilitySettings({showReadingPresence:true,fontSize:'lg',highContrast:true});
  expect(mergeAccessibilityEdits(cloud,device,new Set(['highContrast']))).toEqual({...cloud,highContrast:true});
  expect(mergeAccessibilityEdits(cloud,device,new Set(['highContrast','showReadingPresence']))).toEqual({...cloud,highContrast:true,showReadingPresence:true});
 });
 it('requires the exact persisted current-account values, never normalized fallbacks',()=>{
  const snapshot=normalizeAccessibilitySettings({showReadingPresence:false,fontSize:'xl'});
  expect(accessibilityWriteVerified({id:'synthetic-A',accessibility_prefs:snapshot},'synthetic-A',snapshot)).toBe(true);
  for(const row of [
   null,{id:'synthetic-B',accessibility_prefs:snapshot},{id:'synthetic-A'},
   {id:'synthetic-A',accessibility_prefs:{...snapshot,showReadingPresence:true}},
   {id:'synthetic-A',accessibility_prefs:{showReadingPresence:false}},
   {id:'synthetic-A',accessibility_prefs:{...snapshot,highContrast:'false'}},
  ]) expect(accessibilityWriteVerified(row,'synthetic-A',snapshot)).toBe(false);
 });
 it('checks current account, generation, exact row and save confirmation',()=>{
  expect(provider).toContain("select('id,accessibility_prefs')");
  expect(provider).toContain('if(error||data?.id!==account)throw Error()');
  expect(provider).toContain('renderedAccount.current===account&&generation.current===ticket');
  expect(provider).toContain('accessibilityWriteVerified(data,account,snapshot)');
  expect(provider).toContain('cloud.showReadingPresence=raw?.showReadingPresence===true');
  expect(provider).toContain('confirmedPresence.generation===generation.current');
  expect(provider).toContain('confirmedPresence.value&&settings.showReadingPresence');
 });
 it('actual discussion viewer passes only verified allowed name presence to the real reader hook',()=>{
  expect(discussion).toContain('const { readingPresenceAllowed } = useAccessibility()');
  expect(discussion).toContain('!readingPresenceAllowed');
  expect(discussion).not.toContain('!showReadingPresence');
 });
});
