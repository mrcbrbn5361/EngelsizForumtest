'use client';

import {useCallback,useEffect,useRef} from 'react';

/** UI freshness guard only. The existing server authorization remains authoritative. */
export function useStaffWriteGuard(ready:boolean,readOnly:boolean){
  const canWrite=ready&&!readOnly;
  const live=useRef(canWrite);
  live.current=canWrite;
  useEffect(()=>{live.current=canWrite;return()=>{live.current=false;};},[canWrite]);
  const invalidate=useCallback(()=>{live.current=false;},[]);
  const writableNow=useCallback(()=>live.current,[]);
  return {canWrite,invalidate,writableNow};
}
