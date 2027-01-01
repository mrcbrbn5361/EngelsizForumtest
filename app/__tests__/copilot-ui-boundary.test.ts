import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const ui=readFileSync('components/layout/engelsiz-ai.tsx','utf8');
const layout=readFileSync('app/layout.tsx','utf8');
describe('copilot UI privacy and honest fallback contract',()=>{
 it('server layout only supplies availability, not secret configuration',()=>{expect(layout).toContain('<EngelsizAI enabled={isCopilotEnabled()} />');expect(ui).not.toContain('GEMINI_API_KEY');});
 it('asks consent before clearing draft or external call and binds account',()=>{
  const send=ui.slice(ui.indexOf('const send=async'),ui.indexOf('const clear='));
  expect(send.indexOf('window.confirm')).toBeLessThan(send.indexOf("setDraft('')"));
  expect(send.indexOf('if(!enabled||!actor)')).toBeLessThan(send.indexOf("fetch('/api/copilot'"));
  expect(send).toContain('expectedUserId:actor?.id,consent:true');
  expect(send.indexOf('No message was sent to the live AI service')).toBeLessThan(send.indexOf("fetch('/api/copilot'"));
 });
 it('retains browser-native speech without app external call while off or preview',()=>{expect(ui).toContain('native();');expect(ui).not.toContain("fetch('/api/yeterly/tts'");expect(ui).toContain('window.speechSynthesis.speak(u)');expect(ui).toContain('The live AI service is disabled. Messages are not sent to external AI.');});
});
