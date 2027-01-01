import {describe,it,expect} from 'vitest';
import {MAX_QUOTE_DEPTH,makeNestedQuoteDraft,parseForumQuoteTree,readForumQuoteSpeech,type QuoteNode} from '@/lib/forum-quote-tree';
const labels={voice:'Voice message',by:(a:string)=>'Quoted '+a,end:'End quote'};
describe('balanced forum quotes, bounded presentation and speech',()=>{
 it('preserves nested quote boundaries, author and intervening text',()=>{
  const value='Before [QUOTE="A"]outer [QUOTE="B"]inner[/QUOTE] after[/QUOTE] tail';
  expect(parseForumQuoteTree(value)).toEqual([
   {kind:'text',value:'Before '},{kind:'quote',author:'A',children:[{kind:'text',value:'outer '},{kind:'quote',author:'B',children:[{kind:'text',value:'inner'}]},{kind:'text',value:' after'}]},{kind:'text',value:' tail'}
  ]);
  expect(readForumQuoteSpeech(value,labels)).toBe('Before Quoted A outer Quoted B inner End quote after End quote tail');
 });
 it('keeps unmatched markers as visible text without swallowing neighboring speech',()=>{
  const value='[/QUOTE] before [QUOTE="unclosed"] x [QUOTE="valid"]y[/QUOTE] tail';
  const result=parseForumQuoteTree(value);
  expect(result[0]).toEqual({kind:'text',value:'[/QUOTE] before [QUOTE="unclosed"] x '});
  expect(result[1]).toEqual({kind:'quote',author:'valid',children:[{kind:'text',value:'y'}]});
  expect(result[2]).toEqual({kind:'text',value:' tail'});
 });
 it('limits visible hierarchy depth and represents deep bylines as markers',()=>{
  const n=15,value=Array.from({length:n},(_,i)=>'[QUOTE="User'+i+'"]').join('')+'inner'+'[/QUOTE]'.repeat(n);
  let max=0,begins=0,ends=0;
  function inspect(nodes:QuoteNode[],depth=0){max=Math.max(max,depth);for(const node of nodes){if(node.kind==='quote')inspect(node.children,depth+1);else if(node.kind==='begin')begins++;else if(node.kind==='end')ends++;}}
  inspect(parseForumQuoteTree(value));
  expect(max).toBe(MAX_QUOTE_DEPTH);expect(begins).toBe(n-MAX_QUOTE_DEPTH);expect(ends).toBe(begins);
  expect(readForumQuoteSpeech(value,labels)).toContain('Quoted User14 inner');
 });
 it('nested draft keeps complete pairs and redacts recording content',()=>{
  const encoded='data:audio/webm;base64,AAAABBBB';
  const value='[QUOTE="Inner"]Before [AUDIO]'+encoded+'[/AUDIO] after[/QUOTE]';
  const draft=makeNestedQuoteDraft('Outer"[]',value,labels,5000);
  expect(draft).toContain('[QUOTE="Outer"][QUOTE="Inner"]');
  expect(draft).toContain('Voice message');expect(draft).not.toContain(encoded);expect(draft).not.toContain('AAAABBBB');
  const tree=parseForumQuoteTree(draft);
  expect(tree[0]).toMatchObject({kind:'quote',author:'Outer',children:[{kind:'quote',author:'Inner'}]});
  const spoken=readForumQuoteSpeech(value,labels);expect(spoken).toContain('Quoted Inner Before Voice message after End quote');expect(spoken).not.toContain('AAAABBBB');
 });
 it('truncates draft at budget without introducing dangling tags',()=>{
  const draft=makeNestedQuoteDraft('Outer','[QUOTE="Inner"]'+'a'.repeat(10000)+'[/QUOTE]',labels,160);
  expect(draft.length).toBeLessThanOrEqual(160+'[QUOTE="Outer"][/QUOTE]\n'.length);
  const tree=parseForumQuoteTree(draft);
  expect(tree[0]).toMatchObject({kind:'quote',author:'Outer'});
  expect(tree[1]).toEqual({kind:'text',value:'\n'});
  expect(draft.match(/\[QUOTE=/g)?.length).toBe(draft.match(/\[\/QUOTE\]/g)?.length);
 });
 it('flattened bylines cannot introduce a fake closing marker into a newly quoted draft',()=>{
  const depth=7,value=Array.from({length:depth},(_,i)=>'[QUOTE="A'+i+'[/QUOTE]"]').join('')+'inside'+'[/QUOTE]'.repeat(depth);
  const draft=makeNestedQuoteDraft('Outer',value,labels);
  expect(draft.match(/\[QUOTE=/g)?.length).toBe(draft.match(/\[\/QUOTE\]/g)?.length);
  expect(parseForumQuoteTree(draft)[0]).toMatchObject({kind:'quote',author:'Outer'});
 });
 it('unmatched tags are represented literally when quoted into a new draft',()=>{
  const draft=makeNestedQuoteDraft('Outer','message [/QUOTE] stray [QUOTE="X"] tail',labels);
  expect(draft).toContain('［/QUOTE］');expect(draft).toContain('［QUOTE="X"］');
  expect(parseForumQuoteTree(draft)[0]).toMatchObject({kind:'quote',author:'Outer'});
 });
});
