'use client';

import {useId,type CSSProperties} from 'react';
import {Check} from 'lucide-react';

export function ChoiceGroup<T extends string>({id:sectionId,title,choices,value,onChange,stacked=false}:{id?:string;title:string;choices:{id:T;label:string;description?:string;sample?:string;fontFamily?:string}[];value:T;onChange:(v:T)=>void;stacked?:boolean}){
 const id=useId();
 return <fieldset id={sectionId} tabIndex={sectionId?-1:undefined} className="ef-a11y-choice"><legend id={id}>{title}</legend>
  <div className="ef-a11y-options" data-stacked={stacked} role="group" aria-labelledby={id}>
   {choices.map(c=><button key={c.id} type="button" aria-pressed={value===c.id} aria-label={c.label}
     aria-describedby={c.description||c.sample?`${id}-${c.id}-detail`:undefined} onClick={()=>onChange(c.id)}>
     <span>{c.label}{value===c.id&&<Check size={16} aria-hidden="true"/>}</span>
     {(c.description||c.sample)&&<div id={`${id}-${c.id}-detail`}>
       {c.sample&&<small className="ef-a11y-font-sample" style={{fontFamily:c.fontFamily} as CSSProperties}>{c.sample}</small>}
       {c.description&&<small>{c.description}</small>}
     </div>}
    </button>)}
  </div>
 </fieldset>;
}
export function Toggle({label,description,active,onChange}:{label:string;description:string;active:boolean;onChange:()=>void}){
 const id=useId();
 return <button type="button" role="switch" aria-label={label} aria-describedby={id} aria-checked={active}
  onClick={onChange} className="ef-a11y-toggle" data-active={active}>
  <span><strong>{label}</strong><small id={id}>{description}</small></span>
  <span className="ef-a11y-track" aria-hidden="true"><span/></span>
 </button>;
}
