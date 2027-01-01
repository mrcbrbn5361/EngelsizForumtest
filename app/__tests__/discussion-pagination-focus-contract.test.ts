import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const page=readFileSync('app/discussions/page.tsx','utf8');
describe('discussion pagination keyboard focus',()=>{
 it('keeps pending control focusable, accessible and duplicate guarded',()=>{
  expect(page).toContain('aria-disabled={moreLoading}');
  expect(page).not.toMatch(/\sdisabled=\{moreLoading\}/);
  expect(page).toContain('if(!moreLoading&&!busyMore.current)void fetchTopics(page+1,true)');
  expect(page).toContain('if(append&&busyMore.current)return;');
 });
 it('only schedules first new topic focus from current requester and list identity',()=>{
  expect(page).toContain('if(append&&trigger&&document.activeElement===trigger)');
  expect(page).toContain('rows.find(row=>!previousIds.has(row.id))');
  expect(page).toContain('if(request.key!==activeListKey||resultKey!==activeListKey)return;');
  expect(page).toContain('request.trigger.isConnected||document.activeElement!==document.body');
  expect(page).toContain("document.getElementById('thread-title-'+request.topicId)");
  expect(page).toContain('listRef.current?.contains(title)');
  expect(page).toContain('(link||resultHeadingRef.current)?.focus()');
 });
 it('final empty append has a focusable result heading, new filters clear old pending focus',()=>{
  expect(page).toContain('ref={resultHeadingRef} tabIndex={-1}');
  expect(page).toContain('else{pendingPageFocus.current=null;busyMore.current=false');
  expect(page).toContain('if(firstNew||!data.hasMore)pendingPageFocus.current');
 });
});
