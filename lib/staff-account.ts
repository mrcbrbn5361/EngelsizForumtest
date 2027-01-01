/** Shared fail-closed staff identity/state predicate. A browser check can only hide
 * content already authorized by the server; it never grants staff access. */
export type StaffRole='admin'|'moderator';

export function verifiedStaffRole(profile:unknown,actorId:unknown):StaffRole|null{
 if(typeof actorId!=='string'||!actorId||!profile||typeof profile!=='object'||Array.isArray(profile))return null;
 const row=profile as Record<string,unknown>;
 if(row.id!==actorId)return null;
 // The existing legacy NULL state remains supported; unknown/missing values do not.
 if(row.account_status!=='active'&&row.account_status!==null)return null;
 return row.role==='admin'||row.role==='moderator'?row.role:null;
}
