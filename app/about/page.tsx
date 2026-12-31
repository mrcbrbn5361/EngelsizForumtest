import { getLocale } from 'next-intl/server';
import Link from 'next/link';
import { Accessibility, HeartHandshake, Cpu, BookOpen, MessageSquare, ShieldCheck, ArrowRight } from 'lucide-react';
import { ResourceGrid, ResourcePage, ResourceSection } from '@/components/layout/resource-page';

export default async function AboutPage() {
 const locale=await getLocale(), en=locale==='en';
 const t=(tr:string,english:string)=>en?english:tr;
 return <ResourcePage locale={locale} eyebrow={t('Engelsiz Forum hakkında','About Engelsiz Forum')} title={t('Bilgiye ve topluluğa eşit erişim','Equal access to information and community')} description={t('Engelsiz Forum, engelli bireylerin, yakınlarının ve dayanışma göstermek isteyen herkesin deneyim paylaşabildiği bağımsız bir topluluk platformudur.','Engelsiz Forum is an independent community where disabled people, their families and anyone who wants to help can share experiences and information.')}>
  <ResourceSection title={t('Neden varız?','Why we exist')}>
   <div className="ef-resource-two">
    <article className="ef-resource-article"><h3>{t('Misyonumuz','Our mission')}</h3><p>{t('Haklara, sosyal desteğe, istihdama, sağlık ve erişilebilirlik bilgilerine ulaşmayı kolaylaştırmak. Karmaşık süreçler hakkında güvenli, saygılı ve kaynak odaklı tartışmalara alan açmak.','Make information about rights, social support, employment, health and accessibility easier to find. Create space for respectful, source-based discussion of complex processes.')}</p></article>
    <article className="ef-resource-article"><h3>{t('Vizyonumuz','Our vision')}</h3><p>{t('Dijital bariyerlerin azaltıldığı, engelli bireylerin kendi ihtiyaçlarına göre deneyimlerini şekillendirebildiği, Türkçe ve İngilizceye açık bir topluluk geliştirmek.','Build a community that reduces digital barriers, supports individual accessibility needs and welcomes Turkish- and English-speaking users.')}</p></article>
   </div>
  </ResourceSection>
  <ResourceGrid title={t('Platformun parçaları','Explore the platform')} items={[
   {href:'/accessibility-settings',icon:Accessibility,title:t('Kişiselleştirilebilir erişilebilirlik','Personalised accessibility'),description:t('Tema, boyut, kontrast, okuma desteği ve hareket tercihleri.','Themes, text size, contrast, reading support and motion preferences.')},
   {href:'/discussions',icon:MessageSquare,title:t('Topluluk ve deneyim paylaşımı','Community and shared experiences'),description:t('Sorular, yanıtlar ve dayanışma için forum.','A forum for questions, answers and mutual support.')},
   {href:'/hesaplama',icon:BookOpen,title:t('Bilgilendirici hesaplayıcılar','Informational calculators'),description:t('Türkiye’de haklar ve desteklerle ilgili ön değerlendirme araçları.','Estimation tools for rights and support in Türkiye.')},
   {href:'/developers',icon:Cpu,title:t('Geliştirici ekosistemi','Developer ecosystem'),description:t('OAuth, REST API ve WebMCP entegrasyon rehberleri.','OAuth, REST API and WebMCP integration guides.')},
   {href:'/security',icon:ShieldCheck,title:t('Güvenlik ve gizlilik','Security and privacy'),description:t('Hesap ve platform güvenliği hakkında bilgi.','Information on account and platform security.')},
   {href:'/accessibility',icon:HeartHandshake,title:t('Erişilebilirlik beyanı','Accessibility statement'),description:t('Erişilebilirlik hedefleri ve geri bildirim yolları.','Accessibility goals and feedback channels.')}
  ]}/>
  <div className="ef-resource-notice"><h2>{t('Topluluğun bir parçası olun','Be part of the community')}</h2><p>{t('Sorularınızı veya deneyiminizi paylaşabilirsiniz.','Share a question or your lived experience.')}</p><Link className="ef-resource-action" href="/discussions/new">{t('Yeni konu aç','Start a topic')} <ArrowRight size={16}/></Link></div>
 </ResourcePage>;
}
