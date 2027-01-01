import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const menu=readFileSync('components/accessibility/accessibility-menu.tsx','utf8');
const modal=readFileSync('components/layout/modal-surface.tsx','utf8');
describe('explicit safe accessibility dialog entry focus',()=>{
 it('requests Close, never the Reset control, without removing Reset',()=>{
  expect(menu).toContain('initialFocusRef={closeRef}');
  expect(menu).toContain('<button ref={closeRef} type="button" className="ef-secondary" title={t(\'closeTitle\')}');
  expect(menu).toContain('onClick={a.resetSettings}');
 });
 it('lets the native dialog focus explicit safe control and restores previous focus',()=>{
  expect(modal).toContain('initialFocusRef?: RefObject<HTMLElement | null>');
  expect(modal).toContain('dialog.contains(requestedFocus)');
  expect(modal).toContain("!requestedFocus.matches(':disabled')");
  expect(modal.indexOf("safeFocus?.setAttribute('autofocus', '')")).toBeLessThan(modal.indexOf('dialog.showModal()'));
  expect(modal).toContain('previousFocus?.focus({ preventScroll: true })');
  expect(modal).toContain("if (event.key !== 'Tab') return;");
 });
});
