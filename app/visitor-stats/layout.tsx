import { getLocale } from 'next-intl/server';
import {routeMeta} from '@/lib/site-seo';
import type {ReactNode} from 'react';
export async function generateMetadata(){return routeMeta('/visitor-stats',await getLocale(),{indexable:true})}
export default function Layout({children}:{children:ReactNode}){return children;}
