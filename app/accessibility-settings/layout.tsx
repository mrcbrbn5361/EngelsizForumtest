import { getLocale } from 'next-intl/server';
import {routeMeta} from '@/lib/site-seo';
import type {ReactNode} from 'react';
export async function generateMetadata(){return routeMeta('/accessibility-settings',await getLocale(),{indexable:false})}
export default function Layout({children}:{children:ReactNode}){return children;}
