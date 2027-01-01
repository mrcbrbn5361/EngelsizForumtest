'use client';
import {useCallback,useEffect,useState} from 'react';
import {EMPTY_PERSONAL_FEED,normalizePersonalFeed,personalFeedKey,PERSONAL_FEED_CHANGED,type PersonalFeedPrefs} from '@/lib/personal-feed';
import {planFeedDeviceWrite,type FeedDeviceIntent,type FeedDeviceResult} from '@/lib/personal-feed-device-write';

function readDeviceFeed(key:string){
 const raw=localStorage.getItem(key);
 let parsed:unknown=null;
 try{parsed=raw?JSON.parse(raw):null;}catch{}
 return normalizePersonalFeed(parsed);
}

/** Device-local, explicitly saved by the owner; never uses public profile text or a backend. */
export function usePersonalFeed(accountId:string|null){
 const [snapshot,setSnapshot]=useState<{account:string|null; prefs:PersonalFeedPrefs;available:boolean}>({account:null,prefs:EMPTY_PERSONAL_FEED,available:false});
 useEffect(()=>{
  if(!accountId){setSnapshot({account:null,prefs:EMPTY_PERSONAL_FEED,available:false});return;}
  const key=personalFeedKey(accountId);
  const refresh=()=>{try{setSnapshot({account:accountId,prefs:readDeviceFeed(key),available:true});}catch{setSnapshot({account:accountId,prefs:EMPTY_PERSONAL_FEED,available:false});}};
  const onStorage=(e:StorageEvent)=>{if(e.key===key||e.key===null)refresh()};
  const onLocal=(e:Event)=>{if((e as CustomEvent<{key:string}>).detail?.key===key)refresh()};
  refresh();window.addEventListener('storage',onStorage);window.addEventListener(PERSONAL_FEED_CHANGED,onLocal);
  return()=>{window.removeEventListener('storage',onStorage);window.removeEventListener(PERSONAL_FEED_CHANGED,onLocal)};
 },[accountId]);
 const ready=!!accountId&&snapshot.account===accountId;
 const prefs=ready?snapshot.prefs:EMPTY_PERSONAL_FEED;
 const write=useCallback((intent:FeedDeviceIntent):FeedDeviceResult=>{
  if(!accountId||!ready)return 'unavailable';
  const key=personalFeedKey(accountId);
  try{
   // Read the current device value, not possibly stale render state. Storage
   // events may arrive after a user clicks a control.
   const current=readDeviceFeed(key),next=planFeedDeviceWrite(current,intent);
   if(!next){setSnapshot({account:accountId,prefs:current,available:true});return 'conflict';}
   if(next.enabled)localStorage.setItem(key,JSON.stringify(next));else localStorage.removeItem(key);
   setSnapshot({account:accountId,prefs:next,available:true});
   window.dispatchEvent(new CustomEvent(PERSONAL_FEED_CHANGED,{detail:{key}}));
   return 'saved';
  }catch{return 'unavailable'}
 },[accountId,ready]);
 const saveSelection=(next:PersonalFeedPrefs,reviewed:PersonalFeedPrefs)=>write({kind:'selection',next,reviewed,now:Date.now()});
 const markSeen=(reviewed:PersonalFeedPrefs)=>write({kind:'marker',reviewed,now:Date.now()});
 return {ready,available:ready&&snapshot.available,prefs,saveSelection,markSeen};
}
