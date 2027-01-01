import React from 'react';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { getStaffAccess } from '@/lib/admin-access';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import {routeMeta} from '@/lib/site-seo';
import {StaffNavigation} from '@/components/admin/staff-navigation';
import {StaffAccessNotice,StaffSessionBoundary} from '@/components/admin/admin-access-notice';
import './staff-workspace.css';

export async function generateMetadata(){return routeMeta("/admin",await getLocale(),{indexable:false})}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [staff, locale] = await Promise.all([getStaffAccess(), getLocale()]);
  const t = (tr: string, en: string) => locale === 'en' ? en : tr;
  if (!staff) return <StaffAccessNotice />;
  return <StaffSessionBoundary authorizedUserId={staff.id} authorizedRole={staff.role}><div className="ef-workspace ef-staff-workspace space-y-5">
    <div className="ef-panel p-4 sm:p-6"><div className="flex items-start justify-between gap-3 flex-wrap"><div><p className="ef-eyebrow"><ShieldCheck size={17} aria-hidden="true" />{t('Yetkili çalışma alanı','Authorized workspace')}</p><h1 className="text-2xl sm:text-3xl font-heading font-bold text-fg">{t('Yönetim ve moderasyon','Administration & moderation')}</h1><p className="text-fg-4 mt-1">{staff.role === 'admin' ? t('Yönetici erişimi','Administrator access') : t('Moderatör erişimi','Moderator access')}</p></div><Link href="/" className="ef-secondary"><ArrowLeft size={17} aria-hidden="true" />{t('Foruma dön','Return to forum')}</Link></div>
    <StaffNavigation role={staff.role}/>
    </div>
    {process.env.VERCEL_ENV === 'preview' && <p className="ef-preview-note">{t('Önizleme: gerçek kullanıcı ve moderasyon verilerini değiştiren bu paneldeki işlemler kapalıdır.','Preview: actions in this panel that change real member or moderation data are disabled.')}</p>}
    {children}
  </div></StaffSessionBoundary>;
}
