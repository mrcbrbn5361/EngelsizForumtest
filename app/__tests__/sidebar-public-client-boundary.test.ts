import {readFileSync} from 'node:fs';
import {describe,expect,test} from 'vitest';
const source=readFileSync('components/forum/classic-sidebar.tsx','utf8');
describe('sidebar raw database browser boundary',()=>{
 test('no direct browser topic/comment/member/team database reads',()=>{
  expect(source).not.toMatch(/supabase\.from\(/);
 });
 test('reuses verified public aggregate stats and scoped profile directory',()=>{
  expect(source).toContain('/api/forum-home?mode=stats');
  expect(source).toContain('/api/forum-home?mode=sidebar-directory');
 });
 test('sidebar retry clears stale identities and aborts in-progress lookups',()=>{
  expect(source).toContain('controller.current?.abort()');
  expect(source).toContain('setStaff([])');
  expect(source).toContain('setStats(emptyStats)');
 });
});
