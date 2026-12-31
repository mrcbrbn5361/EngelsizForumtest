'use client';
import Link from 'next/link';
import {AlertTriangle,RotateCcw,Home} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';
export default function Error({error,reset}:{error:Error&{digest?:string};reset:()=>void}){
 const t=useUiText();
 return <section id="route-error-boundary" className="ef-panel ef-route-missing" aria-labelledby="route-error-title">
  <p className="ef-eyebrow"><AlertTriangle size={18} aria-hidden="true"/>{t('Sayfa hatası','Page error')}</p>
  <h1 id="route-error-title">{t('Bir şeyler ters gitti','Something went wrong')}</h1>
  <p role="alert">{t('Bu sayfa şu anda yüklenemedi. Tekrar deneyebilir veya foruma dönebilirsiniz.','This page could not load. Try again or return to the forum.')}</p>
  {error.digest&&<p className="ef-route-error-code">{t('Hata kodu','Error code')}: <code>{error.digest}</code></p>}
  <div className="ef-resource-actions"><button type="button" className="ef-primary" onClick={reset}><RotateCcw size={17} aria-hidden="true"/>{t('Tekrar dene','Try again')}</button><Link href="/" className="ef-secondary"><Home size={17} aria-hidden="true"/>{t('Foruma dön','Return to forum')}</Link></div>
 </section>
}
