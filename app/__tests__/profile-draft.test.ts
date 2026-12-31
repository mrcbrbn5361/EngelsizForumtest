import {describe,it,expect} from 'vitest';
import {profileDraftPatch,sameProfileDraft} from '@/lib/profile-draft';
const base={username:'legacy.name',fullName:'A Person',bio:'Original'};
describe('profile draft field boundaries',()=>{
 it('keeps unchanged legacy username when editing biography',()=>expect(profileDraftPatch({...base,bio:' New bio '},base)).toEqual({ok:true,patch:{bio:'New bio'},normalized:{...base,bio:'New bio'}}));
 it('rejects a new invalid username rather than silently replacing it',()=>expect(profileDraftPatch({...base,username:'A.B'},base)).toEqual({ok:false,field:'username',code:'usernameFormat'}));
 it('accepts a new username and clears optional text without changing other fields',()=>expect(profileDraftPatch({...base,username:'new_user',fullName:''},base)).toEqual({ok:true,patch:{username:'new_user',fullName:null},normalized:{...base,username:'new_user',fullName:''}}));
 it('checks changed field bounds',()=>{expect(profileDraftPatch({...base,fullName:'x'.repeat(71)},base)).toEqual({ok:false,field:'fullName',code:'nameLength'});expect(profileDraftPatch({...base,bio:'x'.repeat(301)},base)).toEqual({ok:false,field:'bio',code:'bioLength'});});
 it('detects a truly unchanged draft',()=>{expect(sameProfileDraft({...base},base)).toBe(true);expect(profileDraftPatch({...base},base)).toEqual({ok:true,patch:{},normalized:base});});
});
