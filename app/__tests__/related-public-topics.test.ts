import {describe,it,expect} from 'vitest';
import {rankPublicRelated,readAndRememberPublicTopic,type RelatedTopicCandidate} from '@/lib/related-public-topics';
const cat={id:'rights',is_private:false};
const current={id:'current',title:'İstanbul erişilebilir ulaşım hakları',category_id:cat.id,community_id:null};
const row=(id:string,title:string,extra:Partial<RelatedTopicCandidate>={}):RelatedTopicCandidate=>({id,title,category_id:cat.id,community_id:null,category:cat,...extra});
describe('viewer-safe deterministic related topic ranking',()=>{
 it('ranks distinct normalized matching terms, tie order follows given recency',()=>{
  expect(rankPublicRelated(current,[
   row('newest','Istanbul ulaşım'),row('best','İstanbul erişilebilir ulaşım'),row('tie','Erisilebilir ulaşım'),row('other','İstanbul'),row('repeat','ulaşım ulaşım ulaşım'),
  ])).toEqual([{id:'best',title:'İstanbul erişilebilir ulaşım'},{id:'newest',title:'Istanbul ulaşım'},{id:'tie',title:'Erisilebilir ulaşım'}]);
 });
 it('excludes current, duplicates, unknown/private/wrong category and group topics even if title matches',()=>{
  const matches=rankPublicRelated(current,[
   row('current',current.title),row('private',current.title,{category:{...cat,is_private:true}}),row('wrong',current.title,{category_id:'other'}),
   row('unknown',current.title,{category:null}),row('ambiguous',current.title,{category:[cat,cat]}),row('group',current.title,{community_id:'group'}),
   row('mismatch',current.title,{category:{id:'other',is_private:false}}),row('actual','İstanbul ulaşım'),row('actual',current.title),row('unrelated','Different topic'),
  ]);
  expect(matches).toEqual([{id:'actual',title:'İstanbul ulaşım'}]);
 });
 it('does not return results for group/current missing category, stop-word only or absent matches',()=>{
  expect(rankPublicRelated({...current,community_id:'private-group'},[row('a',current.title)])).toEqual([]);
  expect(rankPublicRelated({...current,category_id:''},[row('a',current.title)])).toEqual([]);
  expect(rankPublicRelated({...current,title:'Engelli bir soru hakkında'},[row('a','Engelli bir soru hakkında')])).toEqual([]);
  expect(rankPublicRelated(current,[row('b','Different topic')])).toEqual([]);
 });
 it('limits candidate window to latest 50 and tolerates legacy null public category flag',()=>{
  const rows=Array.from({length:50},(_,i)=>row('other'+i,'Distinct subject'));
  rows.push(row('outside',current.title));
  expect(rankPublicRelated(current,rows)).toEqual([]);
  expect(rankPublicRelated(current,[row('legacy','İstanbul ulaşım',{category:{...cat,is_private:null}})])).toEqual([{id:'legacy',title:'İstanbul ulaşım'}]);
 });
});

describe('already viewed public discussion memory',()=>{
 it('uses only earlier verified standalone public details and hides first view',()=>{
  const viewer='same-viewer';
  expect(readAndRememberPublicTopic(viewer,{...current,category:cat},1000)).toEqual([]);
  expect(readAndRememberPublicTopic(viewer,{...current,id:'private',category:{...cat,is_private:true}},1001)).toEqual([]);
  expect(readAndRememberPublicTopic(viewer,{...current,id:'group',community_id:'group',category:cat},1002)).toEqual([]);
  expect(readAndRememberPublicTopic(viewer,{...current,id:'unknown',community_id:undefined,category:cat},1003)).toEqual([]);
  expect(readAndRememberPublicTopic(viewer,{...current,id:'next',category:cat},1004)).toEqual([{id:'current',title:current.title}]);
 });
 it('clears on viewer scope change; no persistent cross-account history',()=>{
  const topic={...current,category:cat};
  expect(readAndRememberPublicTopic('viewer-a',topic,5000)).toEqual([]);
  expect(readAndRememberPublicTopic('viewer-b',{...topic,id:'new'},5001)).toEqual([]);
  expect(readAndRememberPublicTopic('viewer-a',{...topic,id:'third'},5002)).toEqual([]);
 });
 it('expires viewed entries after ten minutes and never returns itself',()=>{
  const topic={...current,category:cat};
  expect(readAndRememberPublicTopic('expiring',topic,10000)).toEqual([]);
  expect(readAndRememberPublicTopic('expiring',topic,10001)).toEqual([]);
  expect(readAndRememberPublicTopic('expiring',{...topic,id:'after-ttl'},610002)).toEqual([]);
 });
});
