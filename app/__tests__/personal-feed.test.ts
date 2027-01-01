import { describe,it,expect } from 'vitest';
import { EMPTY_PERSONAL_FEED,normalizePersonalFeed,selectPersonalFeed,personalFeedNewCount,personalFeedSources,personalFeedKey } from '@/lib/personal-feed';

const now=Date.parse('2027-01-01T12:00:00Z');
const prefs=normalizePersonalFeed({enabled:true,interests:['rights'],frequency:'on-visit',seenAt:now-7200000});
const categories=[
 {id:'rights',slug:'yasal-haklar-ve-mevzuat',is_private:false},
 {id:'child',slug:'custom-subcategory',parent_id:'rights',is_private:false},
 {id:'other',slug:'teknoloji-ve-yapay-zeka',is_private:false},
 {id:'private',slug:'mevzuat-ve-haklar',is_private:true},
 {id:'orphan',slug:'mevzuat-ve-haklar',parent_id:'missing',is_private:false},
];
const topic=(id:string,category_id:string,created_at:string,title=id,category?:{id:string;slug:string;is_private?:boolean})=>({id,category_id,title,created_at,category});
const items=[
 topic('older','rights','2026-12-30T12:00:00Z'),
 topic('new','child','2027-01-01T11:00:00Z'),
 topic('different','other','2027-01-01T11:30:00Z','AI technology, and a title with rights keywords'),
 topic('private','private','2027-01-01T11:45:00Z'),
 topic('orphan','orphan','2027-01-01T11:50:00Z'),
 topic('joined-private','rights','2027-01-01T11:50:00Z','Private',{id:'rights',slug:'mevzuat-ve-haklar',is_private:true}),
 topic('future','rights','2027-01-02T12:00:00Z'),
 topic('bad-date','rights','invalid'),
 topic('new','child','2027-01-01T11:00:00Z'),
];
describe('explicit credit-free personal feed',()=>{
 it('defaults off and ignores unrecognized or inferred preferences',()=>{
  expect(normalizePersonalFeed({interests:['rights'],diagnosis:'private'})).toEqual(EMPTY_PERSONAL_FEED);
  expect(normalizePersonalFeed({enabled:true,interests:['other']})).toEqual(EMPTY_PERSONAL_FEED);
  expect(normalizePersonalFeed({enabled:true,interests:['rights','rights','unknown'],frequency:'unknown',seenAt:'private',bio:'private'})).toEqual({enabled:true,interests:['rights'],frequency:'off',seenAt:null});
 });
 it('matches selected public categories and their known children, not keywords or private topics',()=>{
  expect(selectPersonalFeed(items,categories,prefs,now).map(x=>x.item.id)).toEqual(['new','older']);
  expect(selectPersonalFeed(items,categories,EMPTY_PERSONAL_FEED,now)).toEqual([]);
 });
 it('shows only matching new items and applies the selected on-site interval',()=>{
  const matches=selectPersonalFeed(items,categories,prefs,now);
  expect(personalFeedNewCount(matches,prefs,now)).toBe(1);
  expect(personalFeedNewCount(matches,{...prefs,frequency:'off'},now)).toBe(0);
  expect(personalFeedNewCount(matches,{...prefs,frequency:'daily'},now)).toBe(0);
  expect(personalFeedNewCount(matches,{...prefs,frequency:'daily',seenAt:now-86400000},now)).toBe(1);
  expect(personalFeedNewCount(matches,{...prefs,frequency:'weekly',seenAt:now-86400000},now)).toBe(0);
  expect(personalFeedNewCount(matches,{...prefs,frequency:'weekly',seenAt:now-8*86400000},now)).toBe(2);
  expect(personalFeedNewCount(matches,{...prefs,seenAt:now+1000},now)).toBe(0);
 });
 it('exposes deduplicated direct official source links, never automatic external requests',()=>{
  const links=personalFeedSources(normalizePersonalFeed({enabled:true,interests:['rights','health']}));
  expect(links.filter(x=>x.url==='https://sgk.gov.tr/duyuru')).toHaveLength(1);
  expect(links.every(x=>x.url.startsWith('https://'))).toBe(true);
  expect(personalFeedSources(EMPTY_PERSONAL_FEED)).toEqual([]);
  expect(personalFeedKey('a')).not.toBe(personalFeedKey('b'));
 });
});
