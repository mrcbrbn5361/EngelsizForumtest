import type {MetadataRoute} from 'next';
import {SITE_ORIGIN,CRAWLER_PRIVATE_PATHS} from '@/lib/site-seo';
export default function robots():MetadataRoute.Robots{
 if(process.env.VERCEL_ENV==='preview')return {rules:{userAgent:'*',disallow:'/'}};
 return {rules:{userAgent:'*',allow:'/',disallow:[...CRAWLER_PRIVATE_PATHS]},sitemap:SITE_ORIGIN+'/sitemap.xml'};
}
