import Image from 'next/image';
import { getLocale } from 'next-intl/server';
import { Download, ExternalLink } from 'lucide-react';
import { ResourcePage } from '@/components/layout/resource-page';

export default async function BrandPage(){
 const locale=await getLocale(),en=locale==='en';
 const t=(tr:string,english:string)=>en?english:tr;
 const assets=[
  {name:t('Kurumsal logo','Brand logo'),file:'/logo.png',width:512,height:512},
  {name:t('Sosyal medya kartı','Social media card'),file:'/og-image.png',width:1200,height:630},
  {name:'Apple Touch Icon',file:'/apple-icon.png',width:180,height:180},
  {name:'PWA App Icon',file:'/icon.png',width:192,height:192},
  {name:'Favicon',file:'/favicon.png',width:48,height:48},
 ];
 return <ResourcePage locale={locale} eyebrow={t('Marka merkezi','Brand centre')} title={t('Engelsiz Forum görsel kimliği','Engelsiz Forum visual identity')} description={t('Mevcut marka dosyalarını önizleyin, gerçek formatlarında indirin veya yeni sekmede açın.','Preview existing brand assets, download them in their original format or open in a new tab.')}>
  <section className="ef-resource-section"><h2>{t('Marka varlıkları','Brand assets')}</h2><div className="ef-brand-assets">{assets.map(asset=><article key={asset.file} className="ef-resource-article ef-asset-card"><h3>{asset.name}</h3><p>{asset.width} × {asset.height} · PNG</p><div className="ef-asset-preview"><Image src={asset.file} alt={asset.name} width={asset.width} height={asset.height} unoptimized style={{width:'auto',height:'auto',maxHeight:'15rem',maxWidth:'100%',objectFit:'contain'}}/></div><div className="ef-resource-actions"><a className="ef-resource-action" href={asset.file} download><Download size={16}/>{t('İndir','Download')}</a><a className="ef-text-link" href={asset.file} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/>{t('Yeni sekmede aç','Open in new tab')}</a></div></article>)}</div></section>
 </ResourcePage>;
}
