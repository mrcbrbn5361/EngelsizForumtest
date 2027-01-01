import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const ui=readFileSync('app/discussions/[id]/DiscussionDetailClient.tsx','utf8'),page=readFileSync('app/discussions/[id]/page.tsx','utf8');
describe('local extract and separate opt-in author summary',()=>{
 it('always retains local excerpt with no external request',()=>{
  const local=ui.slice(ui.indexOf('const handleSummarizeTopic='),ui.indexOf('const handleExternalSummary='));
  expect(local).toContain('localDiscussionExcerpt(topic.content)');expect(local).not.toContain('fetch(');expect(local).toContain("setSummarySource('local-extractor')");
  expect(ui).toContain('Show local excerpt');
 });
 it('external button requires current author and explicit consent, IDs only',()=>{
  expect(page).toContain('aiSummaryEnabled={isExternalSummaryEnabled()}');
  expect(ui).toContain('user?.id===topic.author_id');expect(ui).toContain('aiSummaryEnabled&&!readOnly&&!authLoading');
  const external=ui.slice(ui.indexOf('const handleExternalSummary='),ui.indexOf('const handleTTS='));
  expect(external.indexOf('window.confirm')).toBeLessThan(external.indexOf("fetch('/api/summarize'"));
  expect(external).toContain("mode:'external',topicId:topic.id,expectedUserId:user.id,consent:true");
  expect(external).not.toContain('content:topic.content');expect(external).toContain('localDiscussionExcerpt(topic.content)');
 });
 it('summaries read with native speech instead of new external processing',()=>{expect(ui).toContain("if(!external||readOnly||id==='summary'){fallback();return}");expect(ui).toContain('window.speechSynthesis.speak(utterance)');expect(ui).toContain('Extracted text summary');});
});
