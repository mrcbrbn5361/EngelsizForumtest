import type {MetadataRoute} from 'next';
import {SITE_ORIGIN,CRAWLER_PRIVATE_PATHS} from '@/lib/site-seo';
export default function robots():MetadataRoute.Robots{
 if(process.env.VERCEL_ENV==='preview')return {rules:{userAgent:'*',disallow:'/'}};
 // Keep framework internals blocked, but crawlers must be able to render
 // public pages using their static JS/CSS/fonts and optimized public images.
 return {rules:{userAgent:'*',allow:['/','/_next/static/','/_next/image'],disallow:[...CRAWLER_PRIVATE_PATHS]},sitemap:SITE_ORIGIN+'/sitemap.xml'};
}
