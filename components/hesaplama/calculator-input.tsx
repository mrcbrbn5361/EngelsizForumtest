'use client';
import {createContext,useContext,useEffect,useId,useState,useRef,type InputHTMLAttributes,type ChangeEvent} from 'react';
import {useUiText} from '@/hooks/use-ui-text';

export type CalcFieldIssue={id:string;label:string;message:string};
export const CalcValidationContext=createContext<{revision:number;report:(key:string,issue:CalcFieldIssue|null)=>void}>({revision:0,report:()=>{}});

/** Keep incomplete and invalid drafts visible without feeding them into a calculation. */
type CalculatorInputProps=InputHTMLAttributes<HTMLInputElement>&{
 /** Explicit field-only refresh even when an external choice has the same value. */
 draftRevision?:number;
 onDraftValidityChange?:(valid:boolean)=>void;
};
export function CalculatorInput({value,onChange,id,required=true,type='number',min,max,step,draftRevision,onDraftValidityChange,...props}:CalculatorInputProps){
 const t=useUiText(),{revision,report}=useContext(CalcValidationContext),key=useId(),fieldId=id||key;
 const [draft,setDraft]=useState(String(value??'')),[issue,setIssue]=useState<string|null>(null);
 const label=String(props['aria-label']||t('Girdi','Input'));
 const validityCallback=useRef(onDraftValidityChange);validityCallback.current=onDraftValidityChange;
 useEffect(()=>{setDraft(String(value??''));setIssue(null);report(key,null);validityCallback.current?.(true)},[value,revision,draftRevision,key,report]);
 useEffect(()=>()=>report(key,null),[key,report]);
 // A surviving field may acquire a different visible ordinal/label without
 // changing its draft. Keep its existing issue linked to that current label.
 useEffect(()=>{if(issue)report(key,{id:fieldId+'-issue',label,message:issue});},[key,fieldId,label,issue,report]);
 const change=(event:ChangeEvent<HTMLInputElement>)=>{
  const input=event.currentTarget,raw=input.value,valid=input.validity;
  setDraft(raw);
  let error:string|null=null;
  if(valid.badInput)error=t('Geçerli bir değer girin.','Enter a valid value.');
  else if(required&&!raw)error=t('Bu alanı doldurun.','Fill in this field.');
  else if(valid.rangeUnderflow)error=t('En düşük değer: ','Minimum value: ')+String(min);
  else if(valid.rangeOverflow)error=t('En yüksek değer: ','Maximum value: ')+String(max);
  else if(valid.stepMismatch)error=t('Geçerli bir tam sayı girin.','Enter a valid whole number.');
  else if(raw&&type==='number'&&!Number.isFinite(input.valueAsNumber))error=t('Geçerli bir sayı girin.','Enter a valid number.');
  setIssue(error);report(key,error?{id:fieldId+'-issue',label,message:error}:null);onDraftValidityChange?.(!error);
  if(!error)onChange?.(event);
 };
 return <input {...props} id={fieldId} type={type} min={min} max={max} step={type==='number'?(step??1):step} required={required} value={draft} onChange={change} aria-invalid={issue?true:undefined} aria-describedby={[props['aria-describedby'],issue?fieldId+'-issue':''].filter(Boolean).join(' ')||undefined}/>;
}
