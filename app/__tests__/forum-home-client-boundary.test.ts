import {readFileSync,existsSync} from 'node:fs';
import {describe,expect,test} from 'vitest';
const loader=readFileSync('components/forum/forum-index.tsx','utf8');
const view=readFileSync('components/forum/forum-index-client.tsx','utf8');
describe('home public discovery browser boundary',()=>{
 test('no raw topics/categories/comments/profiles DB reads in the global home loader',()=>{
  expect(loader).not.toMatch(/supabase\.from\(/);
 });
 test('no raw topic body in homepage filtering or client payload contract',()=>{
  expect(view).not.toContain('topic.content');
  expect(loader).not.toContain('title,content');
 });
 test('homepage invokes server-verified public discovery and count endpoint',()=>{
  expect(existsSync('app/api/forum-home/route.ts')).toBe(true);
  expect(loader).toContain('/api/forum-home?');
 });
});
