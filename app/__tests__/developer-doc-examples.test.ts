import {describe,it,expect} from 'vitest';
import {developerDocExample,type DeveloperDocLanguage} from '@/lib/developer-doc-examples';
const langs:DeveloperDocLanguage[]=['nextauth','nodejs','python','php'];
describe('developer reference examples',()=>{
 for(const locale of ['tr','en'])for(const lang of langs)it(`keeps ${locale}/${lang} an explicit server example`,()=>{
  const code=developerDocExample(lang,locale);
  expect(code).toContain('https://engelsizforum.com/api/oauth/');
  expect(code).not.toContain('localhost:3000');
  expect(code).not.toContain("$_GET['code']");
  if(lang==='nextauth'){expect(code).toContain('profile.picture');expect(code).toContain('profile.sub');expect(code).not.toContain('profile.avatar_url');}
  if(lang==='nodejs'){expect(code).toContain('authCodeFromVerifiedCallback');expect(code).toContain('registeredRedirectUri');expect(code).toContain('response.ok');}
  if(lang==='php'){expect(code).toContain('$verifiedAuthorizationCode');expect(code).toContain('$registeredRedirectUri');}
  if(lang==='python')expect(code).toContain('raise_for_status()');
 });
 it('uses localized comments instead of showing Turkish comments in English',()=>{
  for(const lang of langs)expect(developerDocExample(lang,'tr')).not.toBe(developerDocExample(lang,'en'));
 });
});
