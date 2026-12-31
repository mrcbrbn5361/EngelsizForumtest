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
