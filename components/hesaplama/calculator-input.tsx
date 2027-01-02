'use client';
import {createContext,useContext,useLayoutEffect,useId,useState,useRef,type InputHTMLAttributes,type ChangeEvent} from 'react';
import {useUiText} from '@/hooks/use-ui-text';

export type CalcFieldIssue={id:string;label:string;message:string};
type CalcIssueReason='bad-input'|'required'|'underflow'|'overflow'|'step'|'number';
export const CalcValidationContext=createContext<{revision:number;report:(key:string,issue:CalcFieldIssue|null)=>void}>({revision:0,report:()=>{}});

/** Keep incomplete and invalid drafts visible without feeding them into a calculation. */
type CalculatorInputProps=InputHTMLAttributes<HTMLInputElement>&{
 /** Explicit field-only refresh even when an external choice has the same value. */
 draftRevision?:number;
 onDraftValidityChange?:(valid:boolean)=>void;
};
export function CalculatorInput({value,onChange,id,required=true,type='number',min,max,step,draftRevision,onDraftValidityChange,...props}:CalculatorInputProps){
 const t=useUiText(),{revision,report}=useContext(CalcValidationContext),key=useId(),fieldId=id||key;
 const [draft,setDraft]=useState(String(value??'')),[issue,setIssue]=useState<CalcIssueReason|null>(null);
 const label=String(props['aria-label']||t('Girdi','Input'));
 const validityCallback=useRef(onDraftValidityChange);validityCallback.current=onDraftValidityChange;
 const issueText=(reason:CalcIssueReason|null)=>{
  switch(reason){
   case 'bad-input':return t('Geçerli bir değer girin.','Enter a valid value.');
   case 'required':return t('Bu alanı doldurun.','Fill in this field.');
   case 'underflow':return t('En düşük değer: ','Minimum value: ')+String(min);
   case 'overflow':return t('En yüksek değer: ','Maximum value: ')+String(max);
   case 'step':return type==='number'&&Number(step??1)===1&&(min==null||Number.isInteger(Number(min)))
    ?t('Geçerli bir tam sayı girin.','Enter a valid whole number.')
    :t('Bu artış aralığına uygun bir değer girin: ','Enter a value in increments of ')+String(step??1);
   case 'number':return t('Geçerli bir sayı girin.','Enter a valid number.');
   default:return null;
  }
 };
 const message=issueText(issue);
 // Reset the draft and invalidate/clear its derived report in the same paint.
 // Otherwise clearing the shared issues can briefly reveal a result beside an old invalid input.
 useLayoutEffect(()=>{setDraft(String(value??''));setIssue(null);report(key,null);validityCallback.current?.(true)},[value,revision,draftRevision,key,report]);
 useLayoutEffect(()=>()=>report(key,null),[key,report]);
 // Translate the persisted reason in the current locale, and relabel surviving fields without losing their drafts.
 useLayoutEffect(()=>{report(key,message?{id:fieldId+'-issue',label,message}:null);},[key,fieldId,label,message,report]);
 const change=(event:ChangeEvent<HTMLInputElement>)=>{
  const input=event.currentTarget,raw=input.value,valid=input.validity;
  setDraft(raw);
  let reason:CalcIssueReason|null=null;
  if(valid.badInput)reason='bad-input';
  else if(required&&!raw)reason='required';
  else if(valid.rangeUnderflow)reason='underflow';
  else if(valid.rangeOverflow)reason='overflow';
  else if(valid.stepMismatch)reason='step';
  else if(raw&&type==='number'&&!Number.isFinite(input.valueAsNumber))reason='number';
  const error=issueText(reason);
  setIssue(reason);report(key,error?{id:fieldId+'-issue',label,message:error}:null);onDraftValidityChange?.(!reason);
  if(!reason)onChange?.(event);
 };
 return <input {...props} id={fieldId} type={type} min={min} max={max} step={type==='number'?(step??1):step} required={required} value={draft} onChange={change} aria-invalid={issue?true:undefined} aria-describedby={[props['aria-describedby'],issue?fieldId+'-issue':''].filter(Boolean).join(' ')||undefined}/>;
}
