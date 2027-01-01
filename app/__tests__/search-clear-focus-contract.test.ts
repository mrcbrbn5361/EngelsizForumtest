import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const search=readFileSync('app/search/page.tsx','utf8');
describe('search clear action returns keyboard focus',()=>{
 it('focuses the persistent query input before state and URL changes',()=>{
  expect(search).toContain('const queryInputRef=useRef<HTMLInputElement>(null)');
  expect(search).toContain('<input ref={queryInputRef} id="forum-search-query"');
  const clear=search.slice(search.indexOf('const clear=()'),search.indexOf('const startVoice='));
  expect(clear.indexOf('queryInputRef.current?.focus()')).toBeLessThan(clear.indexOf("setQuery('')"));
  expect(clear).toContain("setCategoryId('');updateUrl('','')");
 });
 it('both disappearing clear controls use the same focus-restoring handler',()=>{
  expect(search.match(/onClick={clear}/g)).toHaveLength(2);
  expect(search).toContain('router.replace(newPath,{scroll:false})');
 });
});
