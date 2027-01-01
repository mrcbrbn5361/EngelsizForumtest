import {describe,it,expect} from 'vitest';
import {EMPTY_PERSONAL_FEED,type PersonalFeedPrefs} from '@/lib/personal-feed';
import {planFeedDeviceWrite,sameFeedSelection} from '@/lib/personal-feed-device-write';
const reviewed:PersonalFeedPrefs={enabled:true,interests:['rights'],frequency:'on-visit',seenAt:10};
const changed:PersonalFeedPrefs={enabled:true,interests:['health'],frequency:'weekly',seenAt:20};
describe('device local feed selection and marker intents',()=>{
 it('ignores marker-only differences when comparing a reviewed selection',()=>expect(sameFeedSelection(reviewed,{...reviewed,seenAt:50})).toBe(true));
 it('marks the latest matching selection without reviving cleared preferences',()=>{
  expect(planFeedDeviceWrite({...reviewed,seenAt:20},{kind:'marker',reviewed,now:30})).toEqual({...reviewed,seenAt:30});
  expect(planFeedDeviceWrite(EMPTY_PERSONAL_FEED,{kind:'marker',reviewed,now:30})).toBeNull();
 });
 it('rejects a marker after selection changed',()=>expect(planFeedDeviceWrite(changed,{kind:'marker',reviewed,now:30})).toBeNull());
 it('preserves a newer marker on unchanged settings save',()=>expect(planFeedDeviceWrite({...reviewed,seenAt:40},{kind:'selection',reviewed,next:reviewed,now:30})).toEqual({...reviewed,seenAt:40}));
 it('does not move marker backwards',()=>expect(planFeedDeviceWrite({...reviewed,seenAt:40},{kind:'marker',reviewed,now:30})).toEqual({...reviewed,seenAt:40}));
 it('saves new explicit choices against unchanged selection even if marker changed',()=>expect(planFeedDeviceWrite({...reviewed,seenAt:40},{kind:'selection',reviewed,next:changed,now:50})).toEqual({...changed,seenAt:50}));
 it('does not overwrite another tab’s choices or clear them using stale reviews',()=>{
  expect(planFeedDeviceWrite(changed,{kind:'selection',reviewed,next:{...reviewed,frequency:'daily'},now:30})).toBeNull();
  expect(planFeedDeviceWrite(changed,{kind:'selection',reviewed,next:EMPTY_PERSONAL_FEED,now:30})).toBeNull();
 });
 it('clears explicitly reviewed choices',()=>expect(planFeedDeviceWrite(reviewed,{kind:'selection',reviewed,next:EMPTY_PERSONAL_FEED,now:30})).toEqual(EMPTY_PERSONAL_FEED));
});
