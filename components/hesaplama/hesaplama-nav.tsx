'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ArrowRight, Percent, Car, Receipt, Home, Users, Briefcase, Calendar, Calculator, ChevronDown, ChevronRight } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';
import './calculator-workspace.css';

const TOOLS = [
  { id:'balthazard', icon:Percent },
  { id:'otv', icon:Car },
  { id:'erken-emeklilik', icon:Calendar },
  { id:'vergi-indirimi', icon:Receipt },
  { id:'engelli-ayligi', icon:Users },
  { id:'evde-bakim', icon:Home },
  { id:'kidem-ihbar', icon:Briefcase },
] as const;

export default function HesaplamaNav({children}:{children:ReactNode}) {
  const pathname = usePathname();
  const t = useTranslations('calcHub.nav');
  const text = useUiText();
  const current = TOOLS.find(tool => pathname === '/hesaplama/' + tool.id);
  if(pathname==='/hesaplama') return <div className="w-full">{children}</div>;
  const label=text('Hesaplama araçları','Calculation tools');
  const links = () => (
    <ul className="ef-calc-nav-links">
      <li><Link href="/hesaplama"><Calculator aria-hidden="true" />{text('Tüm hesaplayıcılar','All calculators')}<ArrowRight aria-hidden="true" /></Link></li>
      {TOOLS.map(({id,icon:Icon})=>{
        const href='/hesaplama/'+id;
        return <li key={id}><Link aria-current={pathname===href?'page':undefined} href={href}><Icon aria-hidden="true" /><span>{t(`tools.${id}.name`)}</span></Link></li>;
      })}
    </ul>
  );
  return <div className="ef-calc-layout">
    <nav aria-label={t('breadcrumbLabel')} className="ef-calc-breadcrumb">
      <Link href="/">{t('home')}</Link><ChevronRight aria-hidden="true" size={15}/><Link href="/hesaplama">{text('Hesaplama merkezi','Calculator centre')}</Link>
      {current && <><ChevronRight aria-hidden="true" size={15}/><span aria-current="page">{t(`tools.${current.id}.name`)}</span></>}
    </nav>
    <div className="ef-calc-layout-grid">
      <aside className="ef-calc-nav ef-calc-nav-desktop">
        <p className="ef-calc-nav-title"><Calculator size={19} aria-hidden="true"/>{label}</p>
        <nav aria-label={label}>{links()}</nav>
      </aside>
      <details key={pathname} className="ef-calc-nav ef-calc-nav-mobile">
        <summary><span>{label} · {TOOLS.length}</span><ChevronDown size={19} aria-hidden="true"/></summary>
        <nav aria-label={label}>{links()}</nav>
      </details>
      <div className="ef-calc-main">{children}</div>
    </div>
  </div>;
}
