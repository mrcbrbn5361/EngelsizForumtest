'use client';
import {useCallback,useEffect,useState} from 'react';
import {EMPTY_PERSONAL_FEED,normalizePersonalFeed,personalFeedKey,PERSONAL_FEED_CHANGED,type PersonalFeedPrefs} from '@/lib/personal-feed';

/** Device-local, explicitly saved by the owner; never uses public profile text or a backend. */
export function usePersonalFeed(accountId:string|null){
 const [snapshot,setSnapshot]=useState<{account:string|null; prefs:PersonalFeedPrefs;available:boolean}>({account:null,prefs:EMPTY_PERSONAL_FEED,available:false});
 useEffect(()=>{
  if(!accountId){setSnapshot({account:null,prefs:EMPTY_PERSONAL_FEED,available:false});return;}
  const key=personalFeedKey(accountId);
  const refresh=()=>{try{const raw=localStorage.getItem(key);let parsed:unknown=null;try{parsed=raw?JSON.parse(raw):null;}catch{}setSnapshot({account:accountId,prefs:normalizePersonalFeed(parsed),available:true});}catch{setSnapshot({account:accountId,prefs:EMPTY_PERSONAL_FEED,available:false});}};
  const onStorage=(e:StorageEvent)=>{if(e.key===key||e.key===null)refresh()};
  const onLocal=(e:Event)=>{if((e as CustomEvent<{key:string}>).detail?.key===key)refresh()};
  refresh();window.addEventListener('storage',onStorage);window.addEventListener(PERSONAL_FEED_CHANGED,onLocal);
  return()=>{window.removeEventListener('storage',onStorage);window.removeEventListener(PERSONAL_FEED_CHANGED,onLocal)};
 },[accountId]);
 const ready=!!accountId&&snapshot.account===accountId;
 const prefs=ready?snapshot.prefs:EMPTY_PERSONAL_FEED;
 const save=useCallback((next:PersonalFeedPrefs)=>{
  if(!accountId||!ready)return false;
  const key=personalFeedKey(accountId),normalized=normalizePersonalFeed(next);
  try{
   if(normalized.enabled)localStorage.setItem(key,JSON.stringify(normalized));else localStorage.removeItem(key);
   setSnapshot({account:accountId,prefs:normalized,available:true});
   window.dispatchEvent(new CustomEvent(PERSONAL_FEED_CHANGED,{detail:{key}}));
   return true;
  }catch{return false}
 },[accountId,ready]);
 return {ready,available:ready&&snapshot.available,prefs,save};
}
