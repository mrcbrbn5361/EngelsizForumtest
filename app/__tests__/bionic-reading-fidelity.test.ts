import {describe,it,expect} from 'vitest';
import {bionicReadingFragments} from '@/lib/bionic-reading-text';
const join=(value:ReturnType<typeof bionicReadingFragments>)=>value.map(x=>x.emphasized+x.rest).join('');
describe('bionic visual reading never changes source characters',()=>{
 it.each(['','one',' A  B\tC\r\nD ','2,5 birim','İstanbul I\u0307 e\u0301a','👩‍⚕️ 🇹🇷 👍🏽 👨‍👩‍👧‍👦','A-B /path?x=1&y=2','A\u00a0B\u202fC'])('preserves exact input %j',input=>expect(join(bionicReadingFragments(input))).toBe(input));
 it('does not add trailing or intermediate whitespace to adjacent markdown chunks',()=>{
  const chunks=['Synthetic 2,','5',' birim'];
  expect(chunks.map(chunk=>join(bionicReadingFragments(chunk))).join('')).toBe('Synthetic 2,5 birim');
 });
 it('preserves grapheme boundaries for multi-codepoint user-perceived characters',()=>{
  const actual=bionicReadingFragments('I\u0307a 👩‍⚕️a 🇹🇷a 👍🏽a e\u0301a');
  expect(actual.filter(x=>x.emphasized).map(x=>x.emphasized)).toEqual(['I\u0307','👩‍⚕️','🇹🇷','👍🏽','e\u0301']);
 });
 it('does not split a standalone grapheme',()=>expect(bionicReadingFragments('👨‍👩‍👧‍👦')).toEqual([{emphasized:'',rest:'👨‍👩‍👧‍👦'}]));
 it('still emphasizes an ordinary word',()=>expect(bionicReadingFragments('Engelsiz')).toEqual([{emphasized:'Enge',rest:'lsiz'}]));
 it('fails gracefully without grapheme support and does not corrupt any characters',()=>{
  const text='İstanbul  👩‍⚕️\tI\u0307';const fragments=bionicReadingFragments(text,null);
  expect(join(fragments)).toBe(text);expect(fragments.every(x=>!x.emphasized)).toBe(true);
 });
});
