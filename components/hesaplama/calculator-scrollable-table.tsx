'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';

/** Preserve native table semantics and expose horizontal navigation only when needed. */
export function CalculatorScrollableTable({label,children}:{label:string;children:ReactNode}){
  const ui=useUiText(),id=useId(),region=useRef<HTMLDivElement>(null);
  const [overflow,setOverflow]=useState(false);
  useEffect(()=>{
    const el=region.current;
    if(!el)return;
    const measure=()=>setOverflow(el.scrollWidth>el.clientWidth+2);
    measure();
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
    observer?.observe(el);
    if(el.firstElementChild)observer?.observe(el.firstElementChild);
    window.addEventListener('resize',measure);
    return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
  },[]);
  return <div className="ef-calc-table-shell">
    {overflow&&<p className="ef-calc-table-hint" id={id}><ArrowLeftRight size={17} aria-hidden="true"/><span>{ui('Tüm sütunları görmek için tabloyu yatay kaydırın. Klavyeyle tablo alanını odaklayıp yön tuşlarını kullanabilirsiniz.','Scroll the table horizontally to see every column. With a keyboard, focus the table region and use the arrow keys.')}</span></p>}
    <div ref={region} className="overflow-x-auto ef-calc-table-scroll" role="region" aria-label={label} aria-describedby={overflow?id:undefined} tabIndex={overflow?0:undefined}>{children}</div>
  </div>;
}
