import {describe,it,expect} from 'vitest';
import {forumSearchTerms,buildTopicSearchFilter,isCategoryId,isCategorySlug,uniqueById} from '@/lib/forum-search';
describe('forum search query and paging',()=>{
 it('preserves original accented search words and bounds expansion',()=>{
  const terms=forumSearchTerms('ÖTV muafiyeti');expect(terms[0]).toBe('ÖTV muafiyeti');expect(terms).toContain('ÖTV');expect(terms.length).toBeLessThanOrEqual(8);
 });
 it('never inserts user filter delimiters or LIKE wildcards',()=>{
  const terms=forumSearchTerms('),is_private.eq.true, title.* %_ "abc"');
  expect(terms.every(t=>!/[,."()*%_\\]/.test(t))).toBe(true);
  const filter=buildTopicSearchFilter(terms);
  expect(filter.split(',').every(t=>/^(title|content)\.ilike\.%[\p{L}\p{N}\p{M}\s'-]+%$/u.test(t))).toBe(true);
 });
 it('does not convert a punctuation-only query into an unrestricted query',()=>expect(forumSearchTerms('%%%%(),')).toEqual([]));
 it('caps terms and filters for extremely long input',()=>{
  expect(forumSearchTerms('ö'.repeat(1000)).every(t=>t.length<=80)).toBe(true);
  expect(buildTopicSearchFilter(Array(100).fill('test')).split(',')).toHaveLength(16);
 });
 it('accepts identifiers and localized slugs but rejects filter grammar',()=>{
  expect(isCategoryId('00000000-0000-4000-8000-000000000002')).toBe(true);
  expect(isCategorySlug('engelli-sporları')).toBe(true);
  expect(isCategorySlug('category.is_private,eq,true')).toBe(false);
 });
 it('deduplicates overlapping pages while preserving order',()=>expect(uniqueById([{id:'a',x:1},{id:'b',x:1}],[{id:'b',x:2},{id:'c',x:2}])).toEqual([{id:'a',x:1},{id:'b',x:2},{id:'c',x:2}]));
});
