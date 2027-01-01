import {NOTIFICATION_TYPES,normalizeNotificationPrefs,type NotificationType} from './preferences';
export type NotificationToggle={type:NotificationType;observed:boolean;value:boolean};
type JsonObject=Record<string,unknown>;
const record=(value:unknown):value is JsonObject=>typeof value==='object'&&value!==null&&!Array.isArray(value)&&(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
export function parseNotificationToggle(value:unknown):NotificationToggle|null{
 if(!record(value)||Object.keys(value).length!==3||!NOTIFICATION_TYPES.includes(value.type as NotificationType)||
   typeof value.observed!=='boolean'||typeof value.value!=='boolean'||value.observed===value.value||
   !['type','observed','value'].every(key=>Object.prototype.hasOwnProperty.call(value,key)))return null;
 return {type:value.type as NotificationType,observed:value.observed,value:value.value};
}
/** Plan exactly one toggle against the current stored object, never a stale UI snapshot. */
export function notificationTogglePlan(raw:unknown,intent:NotificationToggle){
 if(raw!==null&&!record(raw))return null;
 const base=raw===null?{}:raw;
 if(base.types!==undefined&&base.types!==null&&!record(base.types))return null;
 const types=record(base.types)?base.types:{};
 const notifications=normalizeNotificationPrefs(raw);
 const current=notifications.types[intent.type];
 if(current===intent.value)return {kind:'unchanged' as const,notifications};
 if(current!==intent.observed)return {kind:'conflict' as const};
 const merged={...base,types:{...types,[intent.type]:intent.value}};
 return {kind:'changed' as const,merged};
}
/** JSONB object key order is immaterial; arrays and all unknown values are significant. */
export function samePreferenceJson(a:unknown,b:unknown):boolean{
 if(a===b)return true;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((value,index)=>samePreferenceJson(value,b[index]));
 if(!record(a)||!record(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(key=>Object.prototype.hasOwnProperty.call(b,key)&&samePreferenceJson(a[key],b[key]));
}
