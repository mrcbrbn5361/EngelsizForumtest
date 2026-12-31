import React from 'react';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { getStaffAccess } from '@/lib/admin-access';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import {routeMeta} from '@/lib/site-seo';
import {StaffNavigation} from '@/components/admin/staff-navigation';
import './staff-workspace.css';

export async function generateMetadata(){return routeMeta("/admin",await getLocale(),{indexable:false})}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [staff, locale] = await Promise.all([getStaffAccess(), getLocale()]);
  const t = (tr: string, en: string) => locale === 'en' ? en : tr;
  if (!staff) return <section className="ef-panel ef-workspace max-w-2xl mx-auto p-8 text-center space-y-4"><ShieldCheck size={42} className="mx-auto text-fg-4" aria-hidden="true" /><h1 className="text-2xl font-bold text-fg">{t('Yönetim alanı','Staff workspace')}</h1><p className="text-fg-3">{t('Bu alan yalnızca yetkili yönetici ve moderatörlere açıktır.','This area is available to authorized administrators and moderators only.')}</p><div className="flex justify-center flex-wrap gap-3"><Link href="/login?redirectTo=/admin" className="ef-primary">{t('Giriş yap','Sign in')}</Link><Link href="/" className="ef-secondary"><ArrowLeft size={16} aria-hidden="true" />{t('Foruma dön','Return to forum')}</Link></div></section>;
  return <div className="ef-workspace ef-staff-workspace space-y-5">
    <div className="ef-panel p-4 sm:p-6"><div className="flex items-start justify-between gap-3 flex-wrap"><div><p className="ef-eyebrow"><ShieldCheck size={17} aria-hidden="true" />{t('Yetkili çalışma alanı','Authorized workspace')}</p><h1 className="text-2xl sm:text-3xl font-heading font-bold text-fg">{t('Yönetim ve moderasyon','Administration & moderation')}</h1><p className="text-fg-4 mt-1">{staff.role === 'admin' ? t('Yönetici erişimi','Administrator access') : t('Moderatör erişimi','Moderator access')}</p></div><Link href="/" className="ef-secondary"><ArrowLeft size={17} aria-hidden="true" />{t('Foruma dön','Return to forum')}</Link></div>
    <StaffNavigation role={staff.role}/>
    </div>
    {process.env.VERCEL_ENV === 'preview' && <p className="ef-preview-note">{t('Önizleme: gerçek kullanıcı ve moderasyon verilerini değiştiren bu paneldeki işlemler kapalıdır.','Preview: actions in this panel that change real member or moderation data are disabled.')}</p>}
    {children}
  </div>;
}
