import {normalizePersonalFeed,type PersonalFeedPrefs} from './personal-feed';

export type FeedDeviceResult='saved'|'conflict'|'unavailable';
export function sameFeedSelection(a:PersonalFeedPrefs,b:PersonalFeedPrefs){
 return a.enabled===b.enabled&&a.frequency===b.frequency&&
  a.interests.length===b.interests.length&&a.interests.every(id=>b.interests.includes(id));
}
export type FeedDeviceIntent={kind:'selection';reviewed:PersonalFeedPrefs;next:PersonalFeedPrefs;now:number}|
 {kind:'marker';reviewed:PersonalFeedPrefs;now:number};
export function planFeedDeviceWrite(current:PersonalFeedPrefs,intent:FeedDeviceIntent):PersonalFeedPrefs|null{
 if(!sameFeedSelection(current,intent.reviewed))return null;
 if(intent.kind==='marker'){
  if(!current.enabled)return null;
  return {...current,seenAt:Math.max(current.seenAt??0,intent.now)};
 }
 const next=normalizePersonalFeed(intent.next);
 if(!next.enabled)return next;
 return {...next,seenAt:sameFeedSelection(current,next)?current.seenAt??intent.now:intent.now};
}
