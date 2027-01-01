/** Reviewed target fields for the existing verification-only admin operation.
 * Explicit legacy NULL values are data; undefined/missing values are unverified. */
export type MemberVerificationReview={
 username:string|null;role:string|null;account_status:string|null;is_verified:boolean|null;
};
export const memberReviewKeys=['username','role','account_status','is_verified'] as const;
export function memberVerificationReview(value:unknown):MemberVerificationReview|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const row=value as Record<string,unknown>;
 if(memberReviewKeys.some(key=>!Object.prototype.hasOwnProperty.call(row,key)))return null;
 const {username,role,account_status,is_verified}=row;
 if((username!==null&&typeof username!=='string')||(role!==null&&typeof role!=='string')||(account_status!==null&&typeof account_status!=='string')||(is_verified!==null&&typeof is_verified!=='boolean'))return null;
 return {username,role,account_status,is_verified};
}
export function sameMemberVerificationReview(a:MemberVerificationReview,b:MemberVerificationReview){
 return memberReviewKeys.every(key=>a[key]===b[key]);
}
