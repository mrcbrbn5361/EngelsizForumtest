import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const ui=readFileSync('app/discussions/[id]/DiscussionDetailClient.tsx','utf8'),page=readFileSync('app/discussions/[id]/page.tsx','utf8'),chat=readFileSync('components/layout/engelsiz-ai.tsx','utf8');
describe('browser read-aloud default; optional own topic TTS',()=>{
 it('standard forum read-aloud native for topic, reply and summary',()=>{
  const own=ui.slice(ui.indexOf('const handleTTS='),ui.indexOf('const replyInputRef'));
  expect(own).toContain('external=false');expect(own).toContain("if(!external||readOnly||id==='summary'){fallback();return}");
  expect(own.indexOf("if(!external||readOnly||id==='summary')")).toBeLessThan(own.indexOf("fetch('/api/yeterly/tts'"));
  expect(ui).toContain('handleTTS(topic.id, topic.content)');expect(ui).toContain('handleTTS(comment.id, comment.content)');expect(ui).toContain("handleTTS('summary', topicSummary)");
 });
 it('own active public author only, affirmative consent, exact IDs and no raw text',()=>{
  expect(page).toContain('aiTtsEnabled={isExternalTtsEnabled()}');expect(ui).toContain('aiTtsEnabled&&!readOnly&&!authLoading&&activeProfile&&user?.id===topic.author_id');
  const own=ui.slice(ui.indexOf('const handleTTS='),ui.indexOf('const replyInputRef'));
  expect(own.indexOf('window.confirm')).toBeLessThan(own.indexOf("fetch('/api/yeterly/tts'"));
  expect(own).toContain("mode:'external',topicId:topic.id,expectedUserId:user?.id,consent:true");
  expect(own).not.toContain('text:content');expect(ui).toContain('Optional Yeterly read-aloud');
 });
 it('assistant messages remain readable with native browser speech only',()=>{
  expect(chat).toContain('window.speechSynthesis.speak(u)');expect(chat).toContain('window.speechSynthesis.cancel()');expect(chat).not.toContain('/api/yeterly/tts');expect(chat).toContain('Read message aloud');
 });
});
