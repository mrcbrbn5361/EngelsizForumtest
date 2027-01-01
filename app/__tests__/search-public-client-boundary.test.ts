import {readFileSync,existsSync} from 'node:fs';
import {describe,expect,test} from 'vitest';
const page=readFileSync('app/search/page.tsx','utf8');
describe('search browser data boundary',()=>{
 test('search UI no longer directly reads topics or category rows from raw database',()=>{
  expect(page).not.toMatch(/supabase\.from\(['"](topics|categories)['"]\)/);
 });
 test('search UI uses a server-side bounded snippet, not the raw topic content',()=>{
  expect(page).not.toContain('topic.content');
  expect(page).toContain('topic.snippet');
 });
 test('search and category loaders abort stale requests and hide rows for a changed URL',()=>{
  expect(page).toContain('controller.current?.abort()');
  expect(page).toContain('id!==generation.current||request.signal.aborted');
  expect(page).toContain('categoryGeneration.current&&!request.signal.aborted');
  expect(page).toContain('resultKey===activeSearchKey?results:[]');
 });
 test('search UI calls the scoped server endpoint rather than fetching raw topic payloads',()=>{
  expect(existsSync('app/api/search/route.ts')).toBe(true);
  expect(page).toContain('/api/search?');
 });
});
