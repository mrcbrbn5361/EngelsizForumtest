/** A rate-limit response may ask us to wait longer than exponential backoff. */
export class VisitorPollFailure extends Error {
  constructor(public readonly retryAfterMs=0){super('Visitor request unavailable')}
}
export function visitorResponseFailure(response:Response):VisitorPollFailure {
  const raw=response.headers.get('Retry-After');let delay=0;
  if(raw){
    const parsed=/^\d+$/.test(raw)?Number(raw)*1000:Date.parse(raw)-Date.now();
    if(Number.isFinite(parsed)&&parsed>0)delay=Math.min(parsed,24*60*60*1000);
  }
  return new VisitorPollFailure(delay);
}
/** One request at a time, foreground-only, with an explicit bounded retry schedule.
 * Poll state is local to this mounted client; no new browser identifier is created.
 */
export function createVisitorPolling(options: {
  intervalMs:number;
  initialDelayMs?:number;
  manualMinMs?:number;
  maxBackoffMs:number;
  timeoutMs?:number;
  visible:()=>boolean;
  task:(signal:AbortSignal)=>Promise<void>;
}) {
  const {intervalMs,initialDelayMs=0,manualMinMs=intervalMs,maxBackoffMs,timeoutMs=15000,visible,task}=options;
  let dueAt=Date.now()+initialDelayMs,lastStart=-Infinity,failures=0,stopped=false;
  let timer:ReturnType<typeof setTimeout>|undefined,timeout:ReturnType<typeof setTimeout>|undefined;
  let controller:AbortController|null=null;
  const clear=()=>{if(timer!==undefined)clearTimeout(timer);timer=undefined};
  const schedule=()=>{
    clear();
    if(stopped||!visible()||controller)return;
    timer=setTimeout(()=>{timer=undefined;void run()},Math.max(0,dueAt-Date.now()));
  };
  async function run(){
    if(stopped||!visible()||controller)return;
    const current=new AbortController();
    controller=current;lastStart=Date.now();
    // Keep due time from last attempt even if a tab changes visibility repeatedly.
    dueAt=lastStart+intervalMs;
    timeout=setTimeout(()=>current.abort(),timeoutMs);
    try {
      await task(current.signal);
      if(!current.signal.aborted)failures=0;
      else if(visible()&&!stopped){failures++;dueAt=lastStart+Math.min(maxBackoffMs,intervalMs*2**Math.min(failures,10))}
    }catch(error){
      if(!stopped){
        failures++;
        dueAt=Math.max(lastStart+Math.min(maxBackoffMs,intervalMs*2**Math.min(failures,10)),Date.now()+(error instanceof VisitorPollFailure?error.retryAfterMs:0));
      }
    }finally{
      if(timeout!==undefined)clearTimeout(timeout);
      timeout=undefined;controller=null;
      schedule();
    }
  }
  return {
    start:schedule,
    visibilityChanged(){
      // An already-started request may finish; no new request begins while hidden.
      // Retaining dueAt prevents hide/show or browser throttling from multiplying loads.
      if(!visible())clear();else schedule();
    },
    requestNow(){
      if(stopped||!visible()||controller)return false;
      if(failures)return false; // Respect the retry schedule during outages.
      dueAt=Math.min(dueAt,Math.max(Date.now(),lastStart+manualMinMs));
      schedule();
      return true;
    },
    stop(){stopped=true;clear();if(timeout!==undefined)clearTimeout(timeout);controller?.abort()},
  };
}
