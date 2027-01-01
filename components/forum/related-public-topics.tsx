'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ChevronRight} from 'lucide-react';
import {useLocale} from 'next-intl';
import {readAndRememberPublicTopic,type ViewedTopic,type RelatedMatch} from '@/lib/related-public-topics';

/** Only topics already rendered by the existing detail route in this browser
 * session. No request, storage, background fetch, or privileged data source. */
export function RelatedPublicTopics({topic,viewer,loading}:{topic:ViewedTopic;viewer:string|null;loading:boolean}){
 const en=useLocale()==='en';
 const [result,setResult]=useState<{key:string;matches:RelatedMatch[]}|null>(null);
 const key=viewer===null?'anonymous':viewer;
 const viewKey=key+':'+topic.id;
 useEffect(()=>{
  if(loading)return;
  const matches=readAndRememberPublicTopic(key,topic);
  setResult({key:viewKey,matches});
 },[loading,key,viewKey,topic]);
 if(loading||result?.key!==viewKey||!result.matches.length)return null;
 return <section className="ef-discussion-related ef-panel" aria-labelledby="ef-related-topics-heading">
   <div className="ef-panel-heading"><div><h2 id="ef-related-topics-heading">{en?'Related viewed discussions':'İlgili okunan tartışmalar'}</h2><p>{en?'Similar public discussions in this category already viewed during this browser session.':'Bu tarayıcı oturumunda açtığınız, aynı kategorideki benzer herkese açık tartışmalar.'}</p></div></div>
   <ul>{result.matches.map(topic=><li key={topic.id}><Link prefetch={false} href={'/discussions/'+encodeURIComponent(topic.id)}><span>{topic.title}</span><ChevronRight size={18} aria-hidden="true"/></Link></li>)}</ul>
 </section>;
}
