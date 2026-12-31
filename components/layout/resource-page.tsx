import Link from 'next/link';
import { ArrowRight, ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export type ResourceLink = { href: string; title: string; description: string; icon: LucideIcon; label?: string };
export function ResourcePage({ locale, title, description, eyebrow, children }: {
 locale:string; title:string; description:string; eyebrow?:string; children:ReactNode
}) {
 return <div className="ef-resource">
  <nav className="ef-resource-breadcrumb" aria-label={locale==='en'?'Breadcrumb':'Sayfa yolu'}>
   <Link href="/">{locale==='en'?'Forum':'Forum'}</Link><ChevronRight aria-hidden="true" size={16}/><span aria-current="page">{title}</span>
  </nav>
  <section className="ef-resource-hero"><div>{eyebrow && <p className="ef-eyebrow">{eyebrow}</p>}<h1>{title}</h1><p>{description}</p></div></section>
  {children}
 </div>;
}
export function ResourceGrid({items,title}: {items:ResourceLink[];title:string}) {
 return <section className="ef-resource-section"><h2>{title}</h2><ul className="ef-resource-grid">{items.map(({href,title,description,icon:Icon,label})=><li key={href}><Link href={href} className="ef-resource-card">
   <span className="ef-resource-icon"><Icon size={22} aria-hidden="true"/></span><div><h3>{title}</h3><p>{description}</p>{label&&<span className="ef-resource-label">{label}</span>}</div><ArrowRight size={17} aria-hidden="true" className="ef-resource-arrow"/>
 </Link></li>)}</ul></section>;
}
export function ResourceSection({title,children}:{title:string;children:ReactNode}) {
 return <section className="ef-resource-section"><h2>{title}</h2>{children}</section>;
}
