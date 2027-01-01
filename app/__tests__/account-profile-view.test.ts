import {describe,expect,it} from 'vitest';
import {accountProfileForView} from '@/lib/account-profile-view';
const old={id:'a',role:'admin',username:'first'};
const next={id:'b',role:'user',username:'second'};
describe('account display profile',()=>{
 it('uses only the matching resolved profile',()=>expect(accountProfileForView('a',old,false)).toBe(old));
 it('never carries a previous account profile into a new identity',()=>expect(accountProfileForView('b',old,false)).toBeNull());
 it('clears the display while the session is loading',()=>expect(accountProfileForView('a',old,true)).toBeNull());
 it('does not show a profile without a user',()=>expect(accountProfileForView(null,old,false)).toBeNull());
 it('keeps the fallback if profile data is missing',()=>expect(accountProfileForView('b',null,false)).toBeNull());
 it('restores the new account profile without retaining the old role',()=>expect(accountProfileForView('b',next,false)).toBe(next));
});
