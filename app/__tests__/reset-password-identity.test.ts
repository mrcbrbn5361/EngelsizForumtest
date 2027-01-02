import {describe,it,expect} from 'vitest';
import {observeResetIdentity,resetActorMatches,type ResetIdentity} from '@/lib/reset-password-identity';
const ready:ResetIdentity={phase:'ready',actorId:'synthetic-a'};
describe('password reset page identity lifecycle',()=>{
 it('retains existing initial session eligibility and current recovery event',()=>{
  expect(observeResetIdentity({phase:'checking'},'synthetic-a','INITIAL_SESSION')).toEqual(ready);
  expect(observeResetIdentity({phase:'unavailable'},'synthetic-a','PASSWORD_RECOVERY')).toEqual(ready);
 });
 it('does not silently bind a draft to a replaced session',()=>{
  const invalid=observeResetIdentity(ready,'synthetic-b','SIGNED_IN');
  expect(invalid).toEqual({phase:'invalidated'});
  expect(observeResetIdentity(invalid,'synthetic-a','PASSWORD_RECOVERY')).toEqual(invalid);
 });
 it('invalidates when signed out and does not reopen after same account sign-in',()=>{
  const invalid=observeResetIdentity(ready,null,'SIGNED_OUT');
  expect(invalid).toEqual({phase:'invalidated'});
  expect(observeResetIdentity(invalid,'synthetic-a','SIGNED_IN')).toEqual(invalid);
 });
 it('preserves same account token refresh/user update without resetting form',()=>{
  expect(observeResetIdentity(ready,'synthetic-a','TOKEN_REFRESHED')).toBe(ready);
  expect(observeResetIdentity(ready,'synthetic-a','USER_UPDATED')).toBe(ready);
 });
 it('requires current verified user identity before mutation',()=>{
  expect(resetActorMatches(ready,'synthetic-a')).toBe(true);
  expect(resetActorMatches(ready,'synthetic-b')).toBe(false);
  expect(resetActorMatches(ready,null)).toBe(false);
  expect(resetActorMatches({phase:'invalidated'},'synthetic-a')).toBe(false);
 });
 it('accepts expected signout only after confirmed update and fails closed after replacement',()=>{
  const signing:ResetIdentity={phase:'signing-out',actorId:'synthetic-a'};
  const signed=observeResetIdentity(signing,null,'SIGNED_OUT');
  expect(signed).toEqual({phase:'signed-out',actorId:'synthetic-a'});
  expect(observeResetIdentity(signing,'synthetic-b','SIGNED_IN')).toEqual({phase:'invalidated'});
  expect(observeResetIdentity(signed,'synthetic-b','SIGNED_IN')).toEqual({phase:'invalidated'});
 });
 it('does not turn unknown null event into confirmed signout',()=>{
  expect(observeResetIdentity({phase:'signing-out',actorId:'synthetic-a'},null,'TOKEN_REFRESHED')).toEqual({phase:'invalidated'});
 });
});
