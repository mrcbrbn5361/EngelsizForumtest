'use client';
import { useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { createVisitorPolling,visitorResponseFailure } from '@/lib/visitor-polling';

export default function VisitorTracker() {
  useEffect(() => {
    if(document.documentElement.dataset.preview==='true')return;
    const poll=createVisitorPolling({
      intervalMs:4*60*1000,initialDelayMs:2000,maxBackoffMs:16*60*1000,
      visible:()=>document.visibilityState==='visible',
      async task(signal){
        let deviceId=localStorage.getItem('visitor_device_id');
        if(!deviceId){deviceId=uuidv4();localStorage.setItem('visitor_device_id',deviceId)}
        if(signal.aborted)return;
        const response=await fetch('/api/visitor-stats',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({device_id:deviceId}),signal,
        });
        if(!response.ok)throw visitorResponseFailure(response);
      },
    });
    const changed=()=>poll.visibilityChanged();
    document.addEventListener('visibilitychange',changed);poll.start();
    return()=>{document.removeEventListener('visibilitychange',changed);poll.stop()};
  },[]);
  return null;
}
