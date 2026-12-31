'use client';
import React from 'react';
import Link from 'next/link';
import { Accessibility, Calculator, Code2, BookOpen } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';

export function SiteLayout({children,showQuickLinks=true}:{children:React.ReactNode;showQuickLinks?:boolean}){
 const t=useUiText();
 return <div className="flex flex-col w-full min-w-0 gap-6 text-fg-1">
  {showQuickLinks && <nav aria-label={t('Hızlı bağlantılar','Quick links')} className="ef-workspace-nav border border-line bg-surface-raised rounded-lg p-2 m-0">
   <Link href="/hesaplama"><Calculator size={17} aria-hidden="true"/>{t('Hesaplamalar','Calculators')}</Link>
   <Link href="/accessibility-settings"><Accessibility size={17} aria-hidden="true"/>{t('Erişilebilirlik','Accessibility')}</Link>
   <Link href="/help"><BookOpen size={17} aria-hidden="true"/>{t('Rehber','Guide')}</Link>
   <Link href="/developers"><Code2 size={17} aria-hidden="true"/>{t('Geliştirici','Developers')}</Link>
  </nav>}
  <div className="w-full min-w-0">{children}</div>
 </div>;
}
