import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import { localizedSocialMeta } from '../../lib/localized-social-meta';

describe('complete localized social metadata',()=>{
 for (const locale of ['tr','en']) for(const preview of [true,false]) {
  it('preserves title and legal copy, adds correct language and image, and respects preview: '+locale+' '+preview,()=>{
   const title=locale==='tr'?'Balthazard oran tahmini | EngelsizForum':'Combined disability rating estimate | EngelsizForum';
   const copy={title,description:'Reviewed wording',ogDescription:'Reviewed social wording',twitterTitle:'Short title',twitterDescription:'Short reviewed wording'};
   const m=localizedSocialMeta(locale,'/hesaplama/balthazard',copy,{preview});
   expect(m.title).toEqual({absolute:title});
   expect(m.description).toBe(copy.description);
   expect(m.alternates).toEqual({canonical:'https://engelsizforum.com/hesaplama/balthazard'});
   expect(m.robots).toEqual(preview?{index:false,follow:false}:{index:true,follow:true,'max-image-preview':'large','max-snippet':-1,'max-video-preview':-1});
   expect(m.openGraph).toMatchObject({title,description:copy.ogDescription,locale:locale==='en'?'en_US':'tr_TR',url:'https://engelsizforum.com/hesaplama/balthazard',images:[{url:'https://engelsizforum.com/og-image.png'}]});
   expect(m.twitter).toMatchObject({title:copy.twitterTitle,description:copy.twitterDescription,images:['https://engelsizforum.com/og-image.png']});
  });
 }
 it('keeps the homepage title and canonical stable without inventing language URLs',()=>{
  const title='Engelsiz Forum | Disability Rights';
  const m=localizedSocialMeta('en','/',{title,description:'Home description'});
  expect(m.title).toEqual({absolute:title});
  expect(m.alternates).toEqual({canonical:'https://engelsizforum.com/'});
  expect(m.openGraph).toMatchObject({title,description:'Home description',url:'https://engelsizforum.com/'});
 });
});

describe('TR/EN production calculator and hub metadata copy',()=>{
 const routes=[
  ['/', 'home','metadata',undefined,undefined],
  ['/hesaplama','calcHub','metadata',undefined,undefined],
  ['/hesaplama/balthazard','calcBalthazard','metadata','ogDescription','ogDescription'],
  ['/hesaplama/erken-emeklilik','calcEmeklilik','earlyRetirement.meta',undefined,'twitterDescription'],
  ['/hesaplama/engelli-ayligi','calcAylik','disabilityPension.meta','ogDescription','twitterDescription'],
  ['/hesaplama/evde-bakim','calcAylik','homeCare.meta','ogDescription','twitterDescription'],
  ['/hesaplama/kidem-ihbar','calcEmeklilik','severance.meta','ogDescription','twitterDescription'],
  ['/hesaplama/vergi-indirimi','calcVergi','incomeTax.meta','shortDescription','shortDescription'],
 ] as const;
 for(const locale of ['tr','en']) for(const [route,file,key,ogKey,twKey] of routes){
  it(locale+' '+route,()=>{
   const messages=JSON.parse(readFileSync(new URL('../../messages/'+locale+'/'+file+'.json',import.meta.url),'utf8'));
   const translated=key.split('.').reduce((value,k)=>value[k],messages);
   expect(translated.title).toBeTruthy();
   expect(translated.description).toBeTruthy();
   const m=localizedSocialMeta(locale,route,{title:translated.title,description:translated.description,ogDescription:ogKey?translated[ogKey]:undefined,twitterTitle:translated.twitterTitle,twitterDescription:twKey?translated[twKey]:undefined},{preview:false});
   expect(m.title).toEqual({absolute:translated.title});
   expect(m.description).toBe(translated.description);
   expect(m.robots).toEqual({index:true,follow:true,'max-image-preview':'large','max-snippet':-1,'max-video-preview':-1});
   expect(m.openGraph).toMatchObject({title:translated.title,description:ogKey?translated[ogKey]:translated.description,url:'https://engelsizforum.com'+route,locale:locale==='en'?'en_US':'tr_TR',images:[{url:'https://engelsizforum.com/og-image.png'}]});
   expect(m.twitter).toMatchObject({title:translated.twitterTitle??translated.title,description:twKey?translated[twKey]:translated.description,images:['https://engelsizforum.com/og-image.png']});
   expect(m.alternates).toEqual({canonical:'https://engelsizforum.com'+route});
  });
 }
});
