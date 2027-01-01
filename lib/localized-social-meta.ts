import type {Metadata} from 'next';
import {pageMeta} from '@/lib/site-seo';

/** Complete nested metadata; Next replaces social metadata objects, not their child keys. */
export function localizedSocialMeta(
  locale:string,
  path:string,
  copy:{title:string;description:string;ogDescription?:string;twitterTitle?:string;twitterDescription?:string},
  options:{preview?:boolean}={}
):Metadata {
  // Legacy message keys already contain the brand or, for the homepage, lead with it.
  // Preserve the reviewed copy instead of adding a second brand suffix.
  const meta=pageMeta(locale,copy.title,copy.description,path,options);
  return {
    ...meta,
    title:{absolute:copy.title},
    // Explicitly retain the production directives previously inherited from the root.
    robots:(options.preview??process.env.VERCEL_ENV==='preview')?{index:false,follow:false}:{index:true,follow:true,'max-image-preview':'large','max-snippet':-1,'max-video-preview':-1},
    openGraph:{...meta.openGraph,title:copy.title,description:copy.ogDescription??copy.description},
    twitter:{...meta.twitter,title:copy.twitterTitle??copy.title,description:copy.twitterDescription??copy.description},
  };
}
