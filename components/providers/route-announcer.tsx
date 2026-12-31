'use client';
import {usePathname} from 'next/navigation';
import {useLocale} from 'next-intl';
import {useEffect,useState} from 'react';

/** Wait until the streamed route content is visible instead of announcing a stale title. */
export function RouteAnnouncer(){
 const path=usePathname(),locale=useLocale(),[announcement,setAnnouncement]=useState('');
 // Keep mobile browser chrome in sync with the already-applied theme.
 useEffect(()=>{
  const root=document.documentElement;
  const sync=()=>{const theme=root.dataset.theme||'dark',high=root.classList.contains('high-contrast');
   const color=high?(theme==='dark'?'#000000':theme==='sepia'?'#fff8e7':'#ffffff'):(theme==='light'?'#f3f5f7':theme==='sepia'?'#f3ead7':'#12161c');
   for(const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'))if(meta.content!==color)meta.content=color;
  };
  sync();const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:['data-theme','class']});observer.observe(document.head,{childList:true,subtree:true,attributes:true,attributeFilter:['content']});return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(!path)return;setAnnouncement('');
  let active=true,done=false,quiet:ReturnType<typeof setTimeout>|undefined;const main=document.getElementById('main-content');
  const visible=(el:Element|null)=>Boolean(el&&el.getClientRects().length&&!el.closest('[hidden],[aria-hidden="true"]'));
  const update=()=>{
   if(!active||done||visible(main?.querySelector('.ef-route-loading')||null))return;
   const heading=Array.from(main?.querySelectorAll('h1')||[]).find(visible);
   if(!heading)return;
   const title=heading.textContent?.replace(/\s+/g,' ').trim()||document.title.split('|')[0].trim();
   if(!title)return;done=true;setAnnouncement(locale==='en'?`${title} page loaded`:`${title} sayfası yüklendi`);
  };
  // Wait for a brief quiet period after streamed content changes.
  const schedule=()=>{clearTimeout(quiet);quiet=setTimeout(update,220)};
  schedule();
  const observer=new MutationObserver(schedule);if(main)observer.observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','aria-hidden']});
  const fallback=setTimeout(()=>{if(!done&&active&&!visible(main?.querySelector('.ef-route-loading')||null)){done=true;const title=document.title.split('|')[0].trim()||(locale==='en'?'Page':'Sayfa');setAnnouncement(locale==='en'?`${title} page loaded`:`${title} sayfası yüklendi`)}},5000);
  return()=>{active=false;clearTimeout(quiet);clearTimeout(fallback);observer.disconnect()};
 },[path,locale]);
 return <div data-route-status="announcement" data-route-path={path} role="status" aria-live="polite" aria-atomic="true" className="sr-only">{announcement}</div>;
}
