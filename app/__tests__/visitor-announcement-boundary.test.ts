import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import VisitorStatsPage from '../visitor-stats/page';

const fixture=vi.hoisted(()=>({
 states:[] as unknown[],effects:[] as (()=>void|(()=>void))[],task:null as null|((signal:AbortSignal)=>Promise<void>),voice:true,locale:'tr',
}));
vi.mock('react',async(importOriginal)=>{
 const actual=await importOriginal<typeof import('react')>();
 return {...actual,useState:(value:unknown)=>{
  const index=fixture.states.length;fixture.states.push(index===4?fixture.voice:value);
  return [fixture.states[index],(next:unknown)=>{fixture.states[index]=next}];
 },useRef:(current:unknown)=>({current}),useEffect:(effect:()=>void|(()=>void))=>fixture.effects.push(effect)};
});
vi.mock('next-intl',()=>({useLocale:()=>fixture.locale}));
vi.mock('@/components/providers/auth-provider',()=>({useAuth:()=>({readOnly:true})}));
vi.mock('@/components/layout/resource-page',()=>({ResourcePage:()=>null,ResourceSection:()=>null}));
vi.mock('@/lib/visitor-polling',async(importOriginal)=>{
 const actual=await importOriginal<typeof import('@/lib/visitor-polling')>();
 return {...actual,createVisitorPolling:({task}:{task:(signal:AbortSignal)=>Promise<void>})=>{
  fixture.task=task;return {start:vi.fn(),stop:vi.fn(),requestNow:vi.fn(),visibilityChanged:vi.fn()};
 }};
});

class Utterance {
 lang='';onstart:(()=>void)|null=null;onend:(()=>void)|null=null;onerror:(()=>void)|null=null;
 constructor(public text:string){}
}
let engine:{speaking:boolean;pending:boolean;cancel:ReturnType<typeof vi.fn>;speak:ReturnType<typeof vi.fn>};
let cleanup:(()=>void)[]=[];
let current=0;
const poll=()=>fixture.task!(new AbortController().signal);
function mount(){
 VisitorStatsPage();
 cleanup=fixture.effects.map(effect=>effect()).filter((fn):fn is ()=>void=>typeof fn==='function');
}
beforeEach(()=>{
 fixture.states=[];fixture.effects=[];fixture.task=null;fixture.voice=true;fixture.locale='tr';cleanup=[];current=0;
 engine={speaking:false,pending:false,cancel:vi.fn(),speak:vi.fn((u:Utterance)=>{engine.speaking=true;u.onstart?.()})};
 vi.stubGlobal('window',{speechSynthesis:engine});
 vi.stubGlobal('SpeechSynthesisUtterance',Utterance);
 vi.stubGlobal('document',{visibilityState:'visible',addEventListener:vi.fn(),removeEventListener:vi.fn(),documentElement:{dataset:{preview:'true'}}});
 vi.stubGlobal('localStorage',{getItem:vi.fn(()=>null)});
 vi.stubGlobal('fetch',vi.fn(async()=>{current++;return new Response(JSON.stringify({total_visitors:100+current,active_visitors:current,available:true}))}));
});
afterEach(()=>{cleanup.forEach(fn=>fn());vi.unstubAllGlobals()});
function expectCurrent(n:number){
 expect(fixture.states[0]).toEqual({total_visitors:100+n,active_visitors:n});
 expect(fixture.states[2]).toBe(false);
}
describe('optional visitor announcement must never invalidate valid device data',()=>{
 it.each(['tr','en'])('adopts counts even when construction fails (%s)',async(locale)=>{
  fixture.locale=locale;mount();await poll();
  vi.stubGlobal('SpeechSynthesisUtterance',class {constructor(){throw Error('Synthetic unavailable voice')}});
  await expect(poll()).resolves.toBeUndefined();expectCurrent(2);
 });
 it('adopts counts even when speak throws',async()=>{
  mount();await poll();engine.speak.mockImplementation(()=>{throw Error('Synthetic speech error')});
  await expect(poll()).resolves.toBeUndefined();expectCurrent(2);
 });
 it('keeps asynchronous announcement errors separate and clears stale ownership',async()=>{
  mount();await poll();await poll();const utterance=engine.speak.mock.calls[0][0] as Utterance;
  engine.speaking=false;utterance.onerror?.();expectCurrent(2);expect(fixture.states[14]).toBe(true);
  await poll();expectCurrent(3);expect(engine.speak).toHaveBeenCalledTimes(2);expect(fixture.states[14]).toBe(false);
  utterance.onerror?.();expect(fixture.states[14]).toBe(false);
 });
 it('stops only a locally started announcement with no observed pending host queue',async()=>{
  mount();await poll();await poll();engine.cancel.mockClear();cleanup.forEach(fn=>fn());cleanup=[];
  expect(engine.cancel).toHaveBeenCalledTimes(1);
 });
 it('preserves counts and never cancels a currently speaking unrelated host',async()=>{
  mount();await poll();engine.speaking=true;await poll();expectCurrent(2);
  expect(engine.cancel).not.toHaveBeenCalled();expect(engine.speak).not.toHaveBeenCalled();
 });
 it('does not place speech ahead of pending host speech',async()=>{
  mount();await poll();engine.pending=true;await poll();expectCurrent(2);
  expect(engine.cancel).not.toHaveBeenCalled();expect(engine.speak).not.toHaveBeenCalled();
 });
 it.each(['tr','en'])('retains default explicit opt-out (%s)',async(locale)=>{
  fixture.locale=locale;fixture.voice=false;mount();await poll();await poll();expectCurrent(2);
  expect(engine.cancel).not.toHaveBeenCalled();expect(engine.speak).not.toHaveBeenCalled();
 });
 it.each(['tr','en'])('announces a change in an idle engine without preempting anything (%s)',async(locale)=>{
  fixture.locale=locale;mount();await poll();expect(engine.speak).not.toHaveBeenCalled();await poll();expectCurrent(2);
  const utterance=engine.speak.mock.calls[0][0];expect(utterance.text).toBe(locale==='tr'?'Aktif cihaz: 2':'Active devices: 2');
  expect(utterance.lang).toBe(locale==='tr'?'tr-TR':'en-US');expect(engine.cancel).not.toHaveBeenCalled();
 });
 it('never clears an unrelated queued utterance on cleanup',async()=>{
  mount();await poll();await poll();engine.cancel.mockClear();engine.pending=true;
  cleanup.forEach(fn=>fn());cleanup=[];expect(engine.cancel).not.toHaveBeenCalled();
 });
 it('real count request failure remains a request failure',async()=>{
  mount();await poll();vi.stubGlobal('fetch',vi.fn(async()=>new Response('{}',{status:503})));
  await expect(poll()).rejects.toThrow();expect(fixture.states[0]).toEqual({total_visitors:101,active_visitors:1});expect(fixture.states[2]).toBe(true);
 });
});
