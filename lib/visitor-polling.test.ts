import { afterEach,beforeEach,describe,expect,it,vi } from 'vitest';
import { createVisitorPolling,visitorResponseFailure } from './visitor-polling';
let visible:boolean;
beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(new Date('2027-01-01T00:00:00Z'));visible=true});
afterEach(()=>vi.useRealTimers());
const setup=(task=vi.fn(async(_signal:AbortSignal)=>{}),options={})=>{
 const poll=createVisitorPolling({task,visible:()=>visible,intervalMs:30000,manualMinMs:10000,maxBackoffMs:240000,...options});
 poll.start();return {poll,task};
};
describe('foreground visitor polling',()=>{
 it('per-hour load: 120 monitor reads and 15 heartbeats, no overlap',async()=>{
  const read=setup(),beat=setup(vi.fn(async()=>{}),{intervalMs:240000,maxBackoffMs:960000});
  await vi.advanceTimersByTimeAsync(3599999);
  expect(read.task).toHaveBeenCalledTimes(120);expect(beat.task).toHaveBeenCalledTimes(15);
  read.poll.stop();beat.poll.stop();
 });
 it('hidden initially means no request; resumes once and repeated show/hide does not multiply requests',async()=>{
  visible=false;const {poll,task}=setup();
  await vi.advanceTimersByTimeAsync(120000);expect(task).not.toHaveBeenCalled();
  visible=true;poll.visibilityChanged();await vi.advanceTimersByTimeAsync(1);expect(task).toHaveBeenCalledTimes(1);
  for(let i=0;i<10;i++){visible=false;poll.visibilityChanged();visible=true;poll.visibilityChanged();await vi.advanceTimersByTimeAsync(1)}
  expect(task).toHaveBeenCalledTimes(1);await vi.advanceTimersByTimeAsync(30000);expect(task).toHaveBeenCalledTimes(2);poll.stop();
 });
 it('clears timers while hidden; resumes once after long gap, not a catch-up burst',async()=>{
  const {poll,task}=setup();await vi.advanceTimersByTimeAsync(1);
  visible=false;poll.visibilityChanged();await vi.advanceTimersByTimeAsync(600000);expect(task).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
  visible=true;poll.visibilityChanged();await vi.advanceTimersByTimeAsync(1);expect(task).toHaveBeenCalledTimes(2);poll.stop();
 });
 it('manual refresh schedules at minimum gap and repeated clicks coalesce',async()=>{
  const {poll,task}=setup();await vi.advanceTimersByTimeAsync(1);
  for(let i=0;i<10;i++)expect(poll.requestNow()).toBe(true);
  await vi.advanceTimersByTimeAsync(9998);expect(task).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);expect(task).toHaveBeenCalledTimes(2);poll.stop();
 });
 it('never overlaps requests and aborts hung fetch at deadline',async()=>{
  const task=vi.fn((signal:AbortSignal)=>new Promise<void>((_resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout')),{once:true})));
  const {poll}=setup(task,{timeoutMs:15000});
  await vi.advanceTimersByTimeAsync(1);expect(poll.requestNow()).toBe(false);expect(task).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(14999);expect(task.mock.calls[0][0].aborted).toBe(true);
  await vi.advanceTimersByTimeAsync(44999);expect(task).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);expect(task).toHaveBeenCalledTimes(2);poll.stop();
 });
 it('failure doubles wait, respects Retry-After and resets to normal on success',async()=>{
  const task=vi.fn(async()=>{}).mockRejectedValueOnce(visitorResponseFailure(new Response('',{status:429,headers:{'Retry-After':'90'}}))).mockRejectedValueOnce(Error('fixture error'));
  const {poll}=setup(task);
  await vi.advanceTimersByTimeAsync(1);expect(poll.requestNow()).toBe(false);
  await vi.advanceTimersByTimeAsync(89999);expect(task).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(119999);expect(task).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);expect(task).toHaveBeenCalledTimes(3);
  await vi.advanceTimersByTimeAsync(30000);expect(task).toHaveBeenCalledTimes(4);poll.stop();
 });
 it('backoff remains in force while tab hidden and resumes only when due',async()=>{
  const task=vi.fn(async()=>{}).mockRejectedValueOnce(Error('fixture outage'));
  const {poll}=setup(task);await vi.advanceTimersByTimeAsync(1);
  visible=false;poll.visibilityChanged();await vi.advanceTimersByTimeAsync(10000);
  visible=true;poll.visibilityChanged();await vi.advanceTimersByTimeAsync(49998);
  expect(task).toHaveBeenCalledTimes(1);await vi.advanceTimersByTimeAsync(1);expect(task).toHaveBeenCalledTimes(2);poll.stop();
 });
 it('stop before initial LCP delay never sends request, and cancels future timer', async()=>{
  const {poll,task}=setup(vi.fn(async()=>{}),{initialDelayMs:2000});poll.stop();
  await vi.advanceTimersByTimeAsync(120000);expect(task).not.toHaveBeenCalled();expect(vi.getTimerCount()).toBe(0);
 });
 it('Retry-After HTTP date and malformed value parsed conservatively',()=>{
  const date=new Date(Date.now()+90000).toUTCString();
  expect(visitorResponseFailure(new Response('',{headers:{'Retry-After':date}})).retryAfterMs).toBe(90000);
  expect(visitorResponseFailure(new Response('',{headers:{'Retry-After':'invalid'}})).retryAfterMs).toBe(0);
 });
});
