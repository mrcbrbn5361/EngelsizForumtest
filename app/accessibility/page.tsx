import { getLocale } from 'next-intl/server';
import Link from 'next/link';
import { Eye, Keyboard, Type, Shield, MessageSquare, BookOpen } from 'lucide-react';
import { ResourceGrid, ResourcePage, ResourceSection } from '@/components/layout/resource-page';

export default async function AccessibilityStatement() {
 const locale=await getLocale(),en=locale==='en';
 const t=(tr:string,english:string)=>en?english:tr;
 return <ResourcePage locale={locale} eyebrow={t('Erişilebilirlik','Accessibility')} title={t('Erişilebilirlik beyanımız','Our accessibility statement')} description={t('Engelsiz Forum, bilgiye ve topluluk desteğine bağımsız erişimi desteklemeyi amaçlar. Erişilebilirlik sürekli iyileştirilen bir süreçtir.','Engelsiz Forum aims to support independent access to information and community support. Accessibility is an ongoing process of improvement.')}>
  <ResourceGrid title={t('Kullanabileceğiniz özellikler','Features available to you')} items={[
    {href:'/accessibility-settings',icon:Eye,title:t('Görme ve kontrast','Vision and contrast'),description:t('Yüksek kontrast, tema, renk filtreleri ve büyük imleç tercihleri.','High contrast, themes, colour filters and larger cursor preferences.')},
    {href:'/accessibility-settings#text-size',icon:Type,title:t('Okuma ve metin','Reading and text'),description:t('Metin boyutu, okuma yazı tipi, okuma cetveli ve biyonik okuma seçenekleri.','Text size, reading fonts, reading ruler and bionic reading options.')},
    {href:'/help',icon:Keyboard,title:t('Klavye ve gezinme','Keyboard and navigation'),description:t('Klavye ile gezinme, görünür odak, menü kısayolları.','Keyboard navigation, visible focus and menu shortcuts.')},
    {href:'/accessibility-settings#preferences',icon:Shield,title:t('Okuma gizliliği','Reading privacy'),description:t('Tartışma okuma durumunuzun diğer üyelere gösterilip gösterilmeyeceğini seçin.','Choose whether other members can see your discussion reading presence.')}
  ]}/>
  <ResourceSection title={t('Standartlar ve doğrulama','Standards and verification')}><article className="ef-resource-article">
    <p>{t('Tasarım ve geliştirmede W3C WCAG 2.2 ilkelerini hedefliyoruz. Otomatik kontroller ve klavye testleri, erişilebilirlik sorunlarını tespit etmemize yardımcı olur; tek başına tam uygunluğu kanıtlamaz.','We aim to follow W3C WCAG 2.2 principles. Automated checks and keyboard tests help identify issues; they do not establish complete conformance on their own.')}</p>
    <p>{t('Telefon, tablet ve masaüstü ekranlarında okunabilirliği ve gezinmeyi desteklemeyi hedefliyoruz.','We aim to support readable content and navigation on phones, tablets and desktop screens.')}</p>
    <p>{t('NVDA, JAWS, VoiceOver, TalkBack ve büyütme araçları için gerçek kullanıcı ve yardımcı teknoloji testleri önemlidir. Karşılaştığınız sorunları bizimle paylaşabilirsiniz.','Testing with real users and assistive technologies such as NVDA, JAWS, VoiceOver, TalkBack and magnification tools is important. Please tell us about issues you encounter.')}</p>
  </article></ResourceSection>
  <div className="ef-resource-notice"><h2>{t('Geri bildirim','Feedback')}</h2><p>{t('Sorun yaşadığınız sayfanın adresini, cihazınızı, tarayıcınızı ve yardımcı teknoloji kullanıyorsanız adını belirtebilirsiniz. Hassas kişisel verileri eklemeyin.','Include the page address, device, browser and any assistive technology you were using. Do not include sensitive personal information.')}</p><div className="ef-resource-actions"><a className="ef-text-link" href="mailto:miracbirben@gmail.com"><MessageSquare size={17}/> {t('E-posta ile bildir','Email feedback')}</a><Link className="ef-resource-action" href="/accessibility-settings"><BookOpen size={17}/>{t('Tercihleri özelleştir','Open settings')}</Link></div></div>
 </ResourcePage>;
}
