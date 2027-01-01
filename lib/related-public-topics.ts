import {normalizeTurkish} from './search-dictionary';

type Category={id:string;is_private:boolean|null};
export type RelatedTopicCandidate={id:string;title:string;category_id:string;community_id:string|null;category:Category|Category[]|null};
export type CurrentPublicTopic={id:string;title:string;category_id:string;community_id?:string|null};
const stop=new Set('bir ve veya ile için hakkında nedir nasıl neden nerede kim hangi çok daha lütfen yardım soru var yok bilgi almak engelli engelliler and the for about what where when why how can could should would with are was were this that have help question please disability disabled'.split(' ').map(normalizeTurkish));
function titleTokens(title:string){
 const norm=normalizeTurkish(title.normalize('NFC').toLocaleLowerCase('tr-TR'));
 return new Set((norm.match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>w.length>=3&&/\p{L}/u.test(w)&&!stop.has(w)));
}
/** Match distinct title tokens; stable recency order breaks ties. Deliberately
 * exclude community topics and any private/unknown category relation. */
export function rankPublicRelated(current:CurrentPublicTopic,candidates:readonly RelatedTopicCandidate[]){
 if(!current.id||!current.category_id||current.community_id||!current.title?.trim())return [];
 const words=titleTokens(current.title);
 if(!words.size)return [];
 const seen=new Set([current.id]),matches:{id:string;title:string;score:number}[]=[];
 for(const row of candidates.slice(0,50)){
  const cat=Array.isArray(row.category)?row.category.length===1?row.category[0]:null:row.category;
  if(!row.id||seen.has(row.id)||row.category_id!==current.category_id||row.community_id!==null||!cat||cat.id!==row.category_id||cat.is_private!==false&&cat.is_private!==null||typeof row.title!=='string'||!row.title.trim())continue;
  const score=[...titleTokens(row.title)].filter(w=>words.has(w)).length;
  if(!score)continue;
  seen.add(row.id);matches.push({id:row.id,title:row.title,score});
 }
 return matches.sort((a,b)=>b.score-a.score).slice(0,3).map(x=>({id:x.id,title:x.title}));
}

export type ViewedTopic={id:string;title:string;category_id:string;community_id?:string|null;category?:{id:string;is_private?:boolean|null}|null};
export type RelatedMatch={id:string;title:string};
const TTL=10*60*1000;
let scope:string|null=null;
let viewed:{topic:RelatedTopicCandidate;at:number}[]=[];
function verifiedTopic(t:ViewedTopic):RelatedTopicCandidate|null{
 if(!t.id||!t.title?.trim()||!t.category_id||t.community_id!==null||!t.category||t.category.id!==t.category_id||!(t.category.is_private===false||t.category.is_private===null))return null;
 return {id:t.id,title:t.title,category_id:t.category_id,community_id:null,category:{id:t.category.id,is_private:t.category.is_private}};
}
/** Memory only. No storage, calls or added database reads. A new viewer clears
 * prior state. Strict unknown/private/community rejection before remembering. */
export function readAndRememberPublicTopic(viewer:string,topic:ViewedTopic,now=Date.now()):RelatedMatch[]{
 if(scope!==viewer){scope=viewer;viewed=[]}
 viewed=viewed.filter(x=>Number.isFinite(x.at)&&x.at<=now&&now-x.at<TTL);
 const current=verifiedTopic(topic);
 if(!current)return [];
 const matches=rankPublicRelated(current,viewed.map(x=>x.topic));
 viewed=[{topic:current,at:now},...viewed.filter(x=>x.topic.id!==current.id)].slice(0,50);
 return matches;
}
