/** Distinguish an exact UUID from the existing exact username path. Never
 * reinterpret a missing/malformed UUID-shaped target as another username. */
export type DirectChatTarget={kind:'id'|'username';value:string};
export const isDirectChatId=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function parseDirectChatTarget(input:unknown):DirectChatTarget|null{
 if(typeof input!=='string')return null;
 const value=input.trim();
 if(!value||value.length>120||/[\u0000-\u001f\u007f]/.test(value))return null;
 if(isDirectChatId(value))return {kind:'id',value:value.toLowerCase()};
 if(/^[^-]{8}-[^-]{4}-[^-]{4}-[^-]{4}-[^-]{12}$/.test(value))return null;
 return {kind:'username',value};
}
export function matchesDirectChatTarget(target:DirectChatTarget,profile:unknown):boolean{
 if(!profile||typeof profile!=='object'||Array.isArray(profile))return false;
 const row=profile as Record<string,unknown>;
 if(!isDirectChatId(row.id))return false;
 return target.kind==='id'?row.id.toLowerCase()===target.value:row.username===target.value;
}
