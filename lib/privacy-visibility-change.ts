import type {ProfileVisibility} from './preferences';
export type ProfileVisibilityState=ProfileVisibility|'unknown';
export type VisibilityChange={observed:ProfileVisibilityState;value:ProfileVisibility};
type JsonObject=Record<string,unknown>;
const record=(value:unknown):value is JsonObject=>typeof value==='object'&&value!==null&&!Array.isArray(value)&&(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
const isChoice=(value:unknown):value is ProfileVisibility=>value==='everyone'||value==='members';
/** Match the public profile gate: explicit unknown never proves public access. */
export function profileVisibilityState(raw:unknown):ProfileVisibilityState{
 if(raw===null)return 'everyone';
 if(!record(raw))return 'unknown';
 if(!Object.prototype.hasOwnProperty.call(raw,'profileVisibility'))return 'everyone';
 return isChoice(raw.profileVisibility)?raw.profileVisibility:'unknown';
}
export function visibilityEditable(raw:unknown):boolean{return raw===null||record(raw);}
export function parseVisibilityChange(input:unknown):VisibilityChange|null{
 if(!record(input)||Object.keys(input).length!==2||!['observed','value'].every(key=>Object.prototype.hasOwnProperty.call(input,key))||
    (!isChoice(input.observed)&&input.observed!=='unknown')||!isChoice(input.value)||input.observed===input.value)return null;
 return {observed:input.observed,value:input.value};
}
export function visibilityChangePlan(raw:unknown,intent:VisibilityChange){
 if(raw!==null&&!record(raw))return null;
 const current=profileVisibilityState(raw);
 if(current===intent.value)return {kind:'unchanged' as const,privacy:{profileVisibility:intent.value}};
 if(current!==intent.observed)return {kind:'conflict' as const};
 const merged={...(raw??{}),profileVisibility:intent.value};
 return {kind:'changed' as const,merged};
}
