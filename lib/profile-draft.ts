export interface ProfileDraft{username:string;fullName:string;bio:string;}
export type ProfilePatch={username?:string;fullName?:string|null;bio?:string|null};
export const emptyProfileDraft:ProfileDraft={username:'',fullName:'',bio:''};
export function sameProfileDraft(a:ProfileDraft,b:ProfileDraft):boolean{return a.username===b.username&&a.fullName===b.fullName&&a.bio===b.bio;}
/** Do not overwrite unchanged legacy usernames or unrelated account preferences. */
export function profileDraftPatch(draft:ProfileDraft,baseline:ProfileDraft):{ok:true;patch:ProfilePatch;normalized:ProfileDraft}|{ok:false;field:keyof ProfileDraft;code:string}{
 const normalized={...draft};const patch:ProfilePatch={};
 if(draft.username!==baseline.username){
  const name=draft.username.trim();
  if(!/^[a-z0-9_]{3,30}$/.test(name))return {ok:false,field:'username',code:'usernameFormat'};
  normalized.username=name;if(name!==baseline.username)patch.username=name;
 }
 if(draft.fullName!==baseline.fullName){const name=draft.fullName.trim();if(name.length>70)return {ok:false,field:'fullName',code:'nameLength'};normalized.fullName=name;if(name!==baseline.fullName)patch.fullName=name||null;}
 if(draft.bio!==baseline.bio){const bio=draft.bio.trim();if(bio.length>300)return {ok:false,field:'bio',code:'bioLength'};normalized.bio=bio;if(bio!==baseline.bio)patch.bio=bio||null;}
 return {ok:true,patch,normalized};
}

export type ProfileReview=Record<keyof ProfileDraft,string|null>;
export const profileReviewKeys=['username','fullName','bio'] as const;
export const profileReviewColumns={username:'username',fullName:'full_name',bio:'bio'} as const;
export function readProfileReview(row:{username?:unknown;full_name?:unknown;bio?:unknown}):ProfileReview|null{
 const values={username:row.username,fullName:row.full_name,bio:row.bio};
 return profileReviewKeys.every(key=>values[key]===null||typeof values[key]==='string')?values as ProfileReview:null;
}
export function displayProfileReview(row:ProfileReview):ProfileDraft{
 return {username:row.username??'',fullName:row.fullName??'',bio:row.bio??''};
}
/** Update clean fields, retain actual local edits, and explicitly flag changed dirty fields. */
export function mergeProfileReview(draft:ProfileDraft,previous:ProfileReview,incoming:ProfileReview,conflicts:readonly (keyof ProfileDraft)[]){
 const old=displayProfileReview(previous),next=displayProfileReview(incoming),merged={...draft},unresolved=new Set(conflicts);
 for(const key of profileReviewKeys){
  if(draft[key]===old[key]||draft[key]===next[key]){merged[key]=next[key];unresolved.delete(key);}
  else if(previous[key]!==incoming[key])unresolved.add(key);
 }
 return {draft:merged,baseline:next,conflicts:[...unresolved]};
}
