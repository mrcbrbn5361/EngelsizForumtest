import {readFileSync} from 'node:fs';
import {describe,expect,test} from 'vitest';
const page=readFileSync('app/discussions/page.tsx','utf8');
describe('public discussions list browser boundary',()=>{
 test('no raw browser contact with topics or category data',()=>{
  expect(page).not.toMatch(/supabase\.from\(['"](topics|categories)['"]\)/);
 });
 test('list and category picker use known constrained server mode',()=>{
  expect(page).toContain('/api/search?');
  expect(page).toContain("mode:'discussions'");
  expect(page).not.toContain('id,title,content');
 });
 test('stale previous-filter rows are not displayed',()=>{
  expect(page).toContain('resultKey===activeListKey?topics:[]');
 });
});
