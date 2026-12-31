import { getLocale } from 'next-intl/server';
import { Percent, Car, CalendarDays, Receipt, HeartHandshake, House, BriefcaseBusiness, BookOpen, MessageSquare } from 'lucide-react';
import { ResourceGrid, ResourcePage } from '@/components/layout/resource-page';

export default async function CalculationIndex() {
 const locale=await getLocale(), en=locale==='en';
 const t=(tr:string,english:string)=>en?english:tr;
 const tools=[
  {href:'/hesaplama/balthazard',icon:Percent,title:t('Balthazard oran hesaplama','Combined disability rating'),description:t('Birden fazla engellilik oranını birleştiren Balthazard hesaplayıcısı.','Combine multiple disability ratings using the Balthazard calculator.')},
  {href:'/hesaplama/otv',icon:Car,title:t('ÖTV muafiyetli araç','Vehicle tax exemption'),description:t('Araç fiyatı ve vergi senaryolarını karşılaştırın.','Compare vehicle price and tax scenarios in Türkiye.')},
  {href:'/hesaplama/erken-emeklilik',icon:CalendarDays,title:t('Engelli erken emeklilik','Disability retirement'),description:t('Sigorta başlangıcı, prim ve engellilik bilgilerini kullanarak ön değerlendirme yapın.','Explore retirement scenarios using insurance, contributions and disability information.')},
  {href:'/hesaplama/vergi-indirimi',icon:Receipt,title:t('Gelir vergisi indirimi','Income tax relief'),description:t('Engellilik derecesine göre olası vergi indirimi hesaplamaları.','Estimate potential income tax relief by disability grade.')},
  {href:'/hesaplama/engelli-ayligi',icon:HeartHandshake,title:t('Engelli aylığı','Disability allowance'),description:t('Hane geliri ve diğer bilgilerinize göre kriterleri inceleyin.','Explore eligibility criteria based on household income and other information.')},
  {href:'/hesaplama/evde-bakim',icon:House,title:t('Evde bakım yardımı','Home care allowance'),description:t('Hane ve bakım bilgileriyle bir ön değerlendirme yapın.','Explore home care support scenarios using household and care information.')},
  {href:'/hesaplama/kidem-ihbar',icon:BriefcaseBusiness,title:t('Kıdem ve ihbar tazminatı','Severance and notice pay'),description:t('Çalışma süresi, ücret ve diğer girdilere göre tutarı tahmin edin.','Estimate payment based on service duration, wages and other inputs.')},
 ];
 return <ResourcePage locale={locale} eyebrow={t('Bilgi ve araçlar','Information and tools')} title={t('Hesaplama merkezi','Calculator centre')} description={t('Türkiye’de engellilik, sosyal güvenlik ve çalışma hayatıyla ilgili hesaplamaları tek yerden keşfedin.','Explore calculators for disability rights, social security and employment in Türkiye.')}>
  <div className="ef-resource-notice" role="note">{t('Bu araçlar bilgilendirme ve tahmin amaçlıdır. Yasal hak veya başvuru sonucu garantisi vermez; güncel koşulları ilgili resmî kurumdan doğrulayın.','These calculators provide estimates, not legal advice or official eligibility decisions. Verify current conditions with the relevant public authority.')}</div>
  <ResourceGrid title={t('Tüm hesaplayıcılar','All calculators')} items={tools}/>
  <ResourceGrid title={t('Daha fazla bilgi','More information')} items={[
   {href:'/help',icon:BookOpen,title:t('Kullanım rehberi','User guide'),description:t('Araçların ve forumun kullanımını öğrenin.','Learn how to use the tools and community.')},
   {href:'/discussions',icon:MessageSquare,title:t('Topluluğa danışın','Ask the community'),description:t('Deneyimleri okuyun ve sorunuzu paylaşın.','Read experiences and share your question.')}
  ]}/>
 </ResourcePage>;
}
