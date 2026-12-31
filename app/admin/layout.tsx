import React from 'react';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { getStaffAccess } from '@/lib/admin-access';
import { ShieldCheck, ArrowLeft, Users, FolderTree, MessageSquare, Code2 } from 'lucide-react';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [staff, locale] = await Promise.all([getStaffAccess(), getLocale()]);
  const t = (tr: string, en: string) => locale === 'en' ? en : tr;
  if (!staff) return <section className="ef-panel ef-workspace max-w-2xl mx-auto p-8 text-center space-y-4"><ShieldCheck size={42} className="mx-auto text-fg-4" aria-hidden="true" /><h1 className="text-2xl font-bold text-fg">{t('Yönetim alanı','Staff workspace')}</h1><p className="text-fg-3">{t('Bu alan yalnızca yetkili yönetici ve moderatörlere açıktır.','This area is available to authorized administrators and moderators only.')}</p><div className="flex justify-center flex-wrap gap-3"><Link href="/login?redirectTo=/admin" className="ef-primary">{t('Giriş yap','Sign in')}</Link><Link href="/" className="ef-secondary"><ArrowLeft size={16} aria-hidden="true" />{t('Foruma dön','Return to forum')}</Link></div></section>;
  return <div className="ef-workspace space-y-6">
    <div className="ef-panel p-4 sm:p-6"><div className="flex items-start justify-between gap-3 flex-wrap"><div><p className="ef-eyebrow"><ShieldCheck size={17} aria-hidden="true" />{t('Yetkili çalışma alanı','Authorized workspace')}</p><h1 className="text-2xl sm:text-3xl font-heading font-bold text-fg">{t('Yönetim ve moderasyon','Administration & moderation')}</h1><p className="text-fg-4 mt-1">{staff.role === 'admin' ? t('Yönetici erişimi','Administrator access') : t('Moderatör erişimi','Moderator access')}</p></div><Link href="/" className="ef-secondary"><ArrowLeft size={17} aria-hidden="true" />{t('Foruma dön','Return to forum')}</Link></div>
    <nav className="ef-workspace-nav mt-4" aria-label={t('Yönetim gezinmesi','Staff navigation')}><Link href="/admin"><ShieldCheck size={17} aria-hidden="true"/>{t('Genel bakış','Overview')}</Link><Link href="/admin/content"><MessageSquare size={17} aria-hidden="true"/>{t('Moderasyon','Moderation')}</Link>{staff.role === 'admin' && <><Link href="/admin/users"><Users size={17} aria-hidden="true"/>{t('Üyeler','Members')}</Link><Link href="/admin/categories"><FolderTree size={17} aria-hidden="true"/>{t('Kategoriler','Categories')}</Link></>}<Link href="/developers"><Code2 size={17} aria-hidden="true"/>{t('Geliştirici merkezi','Developer centre')}</Link></nav>
    </div>
    {process.env.VERCEL_ENV === 'preview' && <p className="ef-preview-note">{t('Önizleme: gerçek kullanıcı ve moderasyon verilerini değiştiren bu paneldeki işlemler kapalıdır.','Preview: actions in this panel that change real member or moderation data are disabled.')}</p>}
    {children}
  </div>;
}
