import {describe,it,expect} from 'vitest';
import {clampReadingRulerCenter,focusReadingRulerCenter} from '@/lib/reading-ruler-position';
describe('reading ruler viewport coordinates',()=>{
 it('aligns to the center of a normal keyboard target',()=>expect(focusReadingRulerCenter({top:120,height:36},700)).toBe(138));
 it('aligns near the start of a tall reading region',()=>expect(focusReadingRulerCenter({top:50,height:1800},700)).toBe(74));
 it('tracks current rect when focus has scrolled',()=>expect(focusReadingRulerCenter({top:16,height:1800},700)).toBe(40));
 it('clamps above and below the viewport to a visible reading band',()=>{
  expect(focusReadingRulerCenter({top:-300,height:40},700)).toBe(24);
  expect(focusReadingRulerCenter({top:900,height:40},700)).toBe(676);
 });
 it('keeps a pointer coordinate unchanged when within the viewport',()=>expect(clampReadingRulerCenter(170,700)).toBe(170));
 it('centers the band where a viewport is smaller than its ordinary height',()=>expect(clampReadingRulerCenter(190,30)).toBe(15));
 it('ignores invisible or invalid focus geometry',()=>{
  expect(focusReadingRulerCenter({top:20,height:0},700)).toBeNull();
  expect(focusReadingRulerCenter({top:NaN,height:20},700)).toBeNull();
 });
});
