import Link from 'next/link';
import {FileQuestion, Home, Search, Calculator} from 'lucide-react';
import {getLocale} from 'next-intl/server';

export default async function NotFound(){
 const en=(await getLocale())==='en';
 return <section className="ef-panel ef-route-missing" aria-labelledby="missing-title">
  <p className="ef-eyebrow"><FileQuestion size={18} aria-hidden="true"/>404</p>
  <h1 id="missing-title">{en?'Page not found':'Sayfa bulunamadı'}</h1>
  <p>{en?'This page may have moved, been removed, or may not be publicly available. You can continue using the forum below.':'Bu sayfa taşınmış, kaldırılmış veya herkese açık olmayabilir. Aşağıdaki bağlantılarla forumu kullanmaya devam edebilirsiniz.'}</p>
  <div className="ef-resource-actions">
   <Link className="ef-primary" href="/"><Home size={17} aria-hidden="true"/>{en?'Return to forum':'Foruma dön'}</Link>
   <Link className="ef-secondary" href="/search"><Search size={17} aria-hidden="true"/>{en?'Search the forum':'Forumda ara'}</Link>
   <Link className="ef-secondary" href="/hesaplama"><Calculator size={17} aria-hidden="true"/>{en?'Calculators':'Hesaplayıcılar'}</Link>
  </div>
 </section>
}
