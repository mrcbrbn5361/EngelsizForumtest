import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const page=readFileSync('app/login/page.tsx','utf8');
const alert=readFileSync('components/auth/auth-card.tsx','utf8');
const verification=readFileSync('components/auth/verify-email-notice.tsx','utf8');
describe('login feedback focus contract',()=>{
 it('actual shared error alert and verification region are opt-in focus targets',()=>{
  expect(page).toContain('focusRef={errorFeedbackRef}');
  expect(page).toContain('focusRef={verificationFeedbackRef}');
  expect(alert).toContain('tabIndex={focusRef?-1:undefined}');
  expect(alert).toContain("role={type === 'error' ? 'alert' : 'status'}");
  expect(verification).toContain('tabIndex={focusRef?-1:undefined} aria-labelledby="verify-email-title"');
 });
 it('uses focus request only after pending rejection, does not steal user focus or auto-focus callback mount',()=>{
  expect(page).toContain('if(busy||!request)return;');
  expect(page).toContain('if(authLoading||user)return;');
  expect(page).toContain('document.activeElement!==document.body&&document.activeElement!==request.origin');
  expect(page).toContain('pendingFeedback.current={kind:\'verification\',origin}');
  expect(page).toContain('pendingFeedback.current={kind:\'error\',origin}');
  expect(page).toContain('useRef<{kind:\'error\'|\'verification\';origin:HTMLElement|null}|null>(null)');
 });
 it('known invalid credential code maps generic localized failure, existing form semantics stay',()=>{
  expect(page).toContain("err?.code==='invalid_credentials'?'Invalid login credentials':err");
  expect(page).toContain("aria-describedby={error?'login-error':undefined}");
  expect(page).toContain("aria-busy={busy==='password'}");
  expect(page).toContain('if(pending.current)return;');
 });
});
