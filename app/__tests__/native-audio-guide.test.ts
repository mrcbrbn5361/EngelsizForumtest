import {describe,it,expect} from 'vitest';
import {canCancelOwnedGuideSpeech,canStartGuideSpeech} from '@/lib/native-audio-guide';
describe('native automatic audio guide priority',()=>{
 it('allows automatic speech when the engine is idle',()=>{
  expect(canStartGuideSpeech(false,{speaking:false,pending:false})).toBe(true);
  expect(canCancelOwnedGuideSpeech(false,{speaking:false,pending:false})).toBe(false);
 });
 it('only replaces a started guide utterance with no observed queue',()=>{
  expect(canStartGuideSpeech(true,{speaking:true,pending:false})).toBe(true);
  expect(canCancelOwnedGuideSpeech(true,{speaking:true,pending:false})).toBe(true);
 });
 it('does not cancel or enqueue behind unrelated speech',()=>{
  expect(canStartGuideSpeech(false,{speaking:true,pending:false})).toBe(false);
  expect(canCancelOwnedGuideSpeech(false,{speaking:true,pending:false})).toBe(false);
 });
 it('does not assume global pending queue belongs to the guide',()=>{
  for(const started of [true,false])for(const speaking of [true,false]){
   expect(canStartGuideSpeech(started,{speaking,pending:true})).toBe(false);
   expect(canCancelOwnedGuideSpeech(started,{speaking,pending:true})).toBe(false);
  }
 });
 it('does not globally cancel an ended guide on stale cleanup',()=>expect(canCancelOwnedGuideSpeech(true,{speaking:false,pending:false})).toBe(false));
});
