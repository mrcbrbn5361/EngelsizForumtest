import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const provider=readFileSync('components/providers/auth-provider.tsx','utf8');
describe('auth context current session/profile ownership contract',()=>{
 it('orders session events and profile queries separately and clears previous actor',()=>{
  expect(provider).toContain('const sessionRequest=useRef(0),profileRequest=useRef(0)');
  expect(provider).toContain('accountIdRef.current=nextId;profileRequest.current++;setProfile(null)');
  expect(provider).toContain('accountIdRef.current===authUser.id&&profileRequest.current===ticket');
  expect(provider).toContain('if(!currentSession(ticket))return;');
  expect(provider).toContain('profile: user&&profile?.id===user.id?profile:null');
 });
 it('only current exact persisted row and current realtime channel may update context',()=>{
  expect(provider).toContain('if(data.id!==authUser.id){setProfile(null);return;}');
  expect(provider).toContain('if (!insertError && insertedData?.id===authUser.id)');
  expect(provider).not.toContain('setProfile(newProfile');
  expect(provider).toContain('!disposed&&accountIdRef.current===user.id&&payload.new?.id===user.id');
  expect(provider).toContain('disposed=true;supabase.removeChannel(channel)');
 });
 it('keeps current actor bootstrap/recovery/same-account refresh guarded',()=>{
  expect(provider).toContain("const defaultRole = 'user'");
  expect(provider).toContain('if (readOnly) { setProfile(null); return; }');
  expect(provider).toContain('if(!active())return;\n          const { data: insertedData, error: insertError }');
  expect(provider).toContain("event === 'PASSWORD_RECOVERY'");
  expect(provider).toContain('sessionRequest.current++;applyUser(null);setLoading(false)');
  expect(provider).toContain('await fetchProfile(user)');
 });
});

describe('auth notification deferral contract',()=>{
 it('never awaits PostgREST inside the SDK auth notification callback',()=>{
  const listener=provider.split('supabase.auth.onAuthStateChange(')[1].split('return () => {disposed=true;')[0];
  expect(listener).toContain('(event, session) => {');
  expect(listener).not.toContain('await fetchProfile');
  expect(listener).not.toContain('async (event, session)');
  expect(listener).toContain('const queuedProfileRequest=++profileRequest.current');
  expect(listener).toContain('if(profileRequest.current!==queuedProfileRequest)');
  expect(listener).toContain('void fetchProfile(authUser).finally');
 });
 it('bounds pending recovery navigation and sign-out to the current event',()=>{
  expect(provider).toContain("currentSession(ticket)&&window.location.pathname !== '/auth/reset-password'");
  expect(provider).toContain("if(event==='SIGNED_OUT'&&!session)");
  expect(provider).toContain('if(!currentSession(ticket))return;\n              void supabase.auth.signOut()');
  expect(provider).toContain('if(!error&&currentSession(ticket))');
 });
});
