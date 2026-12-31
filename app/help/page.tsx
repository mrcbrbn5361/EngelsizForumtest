import { getLocale } from 'next-intl/server';
import Link from 'next/link';
import { Accessibility, Calculator, MessageSquare, ShieldCheck, User, Code2, ArrowRight } from 'lucide-react';
import { ResourceGrid, ResourcePage, ResourceSection } from '@/components/layout/resource-page';

export default async function HelpPage() {
 const locale=await getLocale(), en=locale==='en';
 const t=(tr:string,english:string)=>en?english:tr;
 const faq=[
  [t('Erişilebilirlik panelini nasıl açarım?','How do I open accessibility settings?'),t('Üst menüdeki erişilebilirlik düğmesine basın veya Alt + A kısayolunu kullanın. Tercihleriniz bu cihazda saklanır; girişli hesaplarda eşitleme durumu ayrıca gösterilir.','Use the accessibility button in the header or press Alt + A. Preferences are stored on this device; the settings page shows account sync status when signed in.')],
  [t('Yeni konu nasıl açılır?','How do I start a topic?'),t('Hesabınıza giriş yapın, Yeni Konu düğmesine basın ve uygun kategoriyi seçin. Kişisel bilgilerinizi paylaşmadan sorunuzu açıklayın.','Sign in, choose New topic and select a relevant category. Explain your question without sharing personal information.')],
  [t('Hesaplayıcı sonuçları kesin mi?','Are calculator results definitive?'),t('Hayır. Hesaplamalar tahmindir; güncel resmî yönerge ve bireysel koşullar sonucu etkileyebilir.','No. Calculations are estimates; current official guidance and individual circumstances may affect the result.')],
  [t('Ekran okuyucuda veya klavyede sorun yaşarsam?','What if I encounter a screen reader or keyboard issue?'),t('Erişilebilirlik beyanını inceleyin ve yaşadığınız sorunun sayfasını, cihazınızı ve kullandığınız yardımcı teknolojiyi belirterek geri bildirim gönderin.','Read the accessibility statement and report the page, device and assistive technology you were using.')],
  [t('Rahatsız edici içerik nasıl bildirilir?','How do I report harmful content?'),t('İlgili konuda veya üye profilinde bulunan bildirme seçeneğini kullanın. Kişisel veya hassas verileri açık şekilde paylaşmayın.','Use the reporting control on the relevant discussion or member profile. Do not publicly share personal or sensitive information.')],
 ];
 return <ResourcePage locale={locale} eyebrow={t('Destek ve rehber','Support and guidance')} title={t('Nasıl yardımcı olabiliriz?','How can we help?')} description={t('Forumda gezinme, erişilebilirlik ayarları, hesaplama araçları, hesap güvenliği ve topluluk kuralları için başlangıç noktaları.','Start here for navigation, accessibility, calculators, account security and community guidelines.')}>
  <ResourceGrid title={t('İhtiyacınıza göre rehberler','Find the right guide')} items={[
   {href:'/accessibility-settings',icon:Accessibility,title:t('Erişilebilirlik tercihleri','Accessibility preferences'),description:t('Metin boyutunu, kontrastı, temayı ve okuma desteğini ayarlayın.','Adjust text size, contrast, theme and reading support.')},
   {href:'/hesaplama',icon:Calculator,title:t('Hesaplayıcılar','Calculators'),description:t('Tüm hesaplama araçlarına ulaşın.','Browse all calculation tools.')},
   {href:'/messages',icon:MessageSquare,title:t('Özel mesajlar','Direct messages'),description:t('Üyelerle bire bir iletişim kurun.','Communicate with other members privately.')},
   {href:'/terms',icon:ShieldCheck,title:t('Topluluk ilkeleri','Community guidelines'),description:t('Saygılı ve güvenli bir topluluk için kullanım koşulları.','Read the terms for a respectful, safe community.')},
   {href:'/profile',icon:User,title:t('Hesabım','My account'),description:t('Profil ve hesap ayarlarınızı yönetin.','Manage your profile and account settings.')},
   {href:'/developers',icon:Code2,title:t('Geliştirici belgeleri','Developer documentation'),description:t('Entegrasyonlar ve API kullanımı.','Integrations and API usage.')}
  ]}/>
  <ResourceSection title={t('Sıkça sorulan sorular','Frequently asked questions')}><div className="ef-resource-faq">{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></ResourceSection>
  <div className="ef-resource-notice"><h2>{t('Başka bir sorunuz mu var?','Still need help?')}</h2><p>{t('Topluluğa sorabilir veya erişilebilirlik beyanı üzerinden geri bildirim verebilirsiniz.','Ask the community or use the accessibility statement for feedback.')}</p><div className="ef-resource-actions"><Link className="ef-resource-action" href="/discussions/new">{t('Topluluğa sor','Ask the community')} <ArrowRight size={16}/></Link><Link className="ef-text-link" href="/accessibility">{t('Erişilebilirlik beyanı','Accessibility statement')}</Link></div></div>
 </ResourcePage>;
}
