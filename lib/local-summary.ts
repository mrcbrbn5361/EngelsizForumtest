import {localDiscussionExcerpt} from '@/lib/discussion-preview';

export const MAX_SUMMARY_TEXT=20_000;
const MAX_BODY_BYTES=128*1024;
/** Bounded, deterministic text extraction; not generated analysis. */
export function localSummary(text:string,title:string,english:boolean){
 const excerpt=localDiscussionExcerpt(text.slice(0,MAX_SUMMARY_TEXT).replace(/<[^>]*>/g,' '));
 const prefix=title.trim().slice(0,300).replace(/<[^>]*>/g,' ');
 if(!excerpt)return {text:english?'No text available to summarize.':'Özetlenecek metin içeriği bulunamadı.',source:'empty-content'};
 return {text:prefix?prefix+'\n\n'+excerpt:excerpt,source:'local-extractor'};
}
export async function readSummaryBody(req:Request){
 const size=req.headers.get('content-length');
 if(size&&(!/^\d+$/.test(size)||Number(size)>MAX_BODY_BYTES))return null;
 const reader=req.body?.getReader();if(!reader)return null;
 const decoder=new TextDecoder('utf-8',{fatal:true});let total=0,text='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY_BYTES){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}return JSON.parse(text+decoder.decode());}
 catch{return null;}finally{reader.releaseLock();}
}
