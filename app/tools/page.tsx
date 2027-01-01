import { getLocale } from 'next-intl/server';
import { Car, Clock, Cpu, Settings, Activity, ShieldCheck, Calculator, Code2 } from 'lucide-react';
import { ResourceGrid, ResourcePage } from '@/components/layout/resource-page';

export default async function ToolsPage(){
 const locale=await getLocale(), en=locale==='en';
 const t=(tr:string,english:string)=>en?english:tr;
 return <ResourcePage locale={locale} eyebrow={t('Dijital araçlar','Digital tools')} title={t('Erişilebilirlik ve hesaplama araçları','Accessibility and calculation tools')} description={t('Forum, kişisel erişilebilirlik tercihleri, hesaplamalar ve geliştirici araçları bir arada.','Community, personal accessibility preferences, calculators and developer tools in one place.')}>
  <ResourceGrid title={t('Günlük kullanım','Everyday tools')} items={[
   {href:'/hesaplama',icon:Calculator,title:t('Hesaplama merkezi','Calculator centre'),description:t('Tüm hesaplayıcıları keşfedin.','Explore all calculators.')},
   {href:'/hesaplama/otv',icon:Car,title:t('Araç vergisi hesaplama','Vehicle tax calculator'),description:t('Araç fiyatı ve vergi tahminleri.','Vehicle price and tax estimates.')},
   {href:'/hesaplama/erken-emeklilik',icon:Clock,title:t('Engelli emeklilik','Disability retirement'),description:t('Emeklilik başvuru bilgileri; hak hesaplama doğrulanıyor.','Retirement preparation; eligibility calculation under review.')},
   {href:'/accessibility-settings',icon:Settings,title:t('Erişilebilirlik ayarları','Accessibility settings'),description:t('Tarayıcınızda okuma ve görünüm tercihlerini ayarlayın.','Personalise reading and appearance in your browser.')},
  ]}/>
  <ResourceGrid title={t('Geliştirici ve platform araçları','Developer and platform tools')} items={[
   {href:'/webmcp',icon:Cpu,title:'WebMCP',description:t('Yapay zekâ ve tarayıcı araçları hakkında bilgi.','Learn about browser and AI tools.')},
   {href:'/developers',icon:Code2,title:t('Geliştirici portalı','Developer portal'),description:t('API ve OAuth entegrasyon dokümantasyonu.','API and OAuth integration documentation.')},
   {href:'/visitor-stats',icon:Activity,title:t('Ziyaretçi istatistikleri','Visitor statistics'),description:t('Platformun ziyaretçi göstergeleri.','View platform visitor indicators.')},
   {href:'/accessibility',icon:ShieldCheck,title:t('Erişilebilirlik beyanı','Accessibility statement'),description:t('Erişilebilirlik hedefleri ve geri bildirim.','Accessibility goals and feedback.')}
  ]}/>
 </ResourcePage>;
}
