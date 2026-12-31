import HelpPage from '@/app/help/page';
import {getLocale} from 'next-intl/server';
import {routeMeta} from '@/lib/site-seo';
export async function generateMetadata(){return routeMeta('/help',await getLocale(),{indexable:false})}
export default function YardimPage(){return <HelpPage/>}
