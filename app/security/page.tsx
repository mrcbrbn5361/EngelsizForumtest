import { getLocale } from 'next-intl/server';
import { Lock, Shield, FileText, Code2, Mail } from 'lucide-react';
import { ResourceGrid, ResourcePage, ResourceSection } from '@/components/layout/resource-page';

export default async function SecurityPage(){
 const locale=await getLocale(),en=locale==='en';
 const t=(tr:string,english:string)=>en?english:tr;
 return <ResourcePage locale={locale} eyebrow={t('Güvenlik ve gizlilik','Security and privacy')} title={t('Güvenli bir dayanışma ortamı','A safer space for mutual support')} description={t('Hesap güvenliği, veri erişimi ve sorumlu bildirim süreçlerini önemsiyoruz. Güvenlik sürekli değerlendirilen bir süreçtir.','Account security, data access and responsible reporting matter to us. Security is an ongoing process of review and improvement.')}>
  <ResourceSection title={t('Güvenlik yaklaşımımız','Our security approach')}>
   <div className="ef-resource-two">
    <article className="ef-resource-article"><h3>{t('Hesap doğrulaması','Account authentication')}</h3><p>{t('Oturum ve kimlik doğrulama hizmetleri Supabase Auth üzerinden yönetilir. Hesabınız için güçlü, benzersiz bir parola kullanın; giriş bilgilerinizi paylaşmayın.','Sessions and authentication are managed through Supabase Auth. Use a strong, unique password and do not share your sign-in details.')}</p></article>
    <article className="ef-resource-article"><h3>{t('Yetkilendirme','Access control')}</h3><p>{t('Veri erişim kuralları, sunucu tarafındaki rol kontrolleri ve satır düzeyi güvenlik politikalarıyla sınırlandırılır. Bu mekanizmalar düzenli olarak gözden geçirilmelidir.','Data access is limited by server-side role checks and row-level security policies. These mechanisms require ongoing review.')}</p></article>
    <article className="ef-resource-article"><h3>{t('Özel veriler','Personal information')}</h3><p>{t('Forumda sağlık raporu, kimlik numarası, adres, parola veya başka hassas verileri açık şekilde paylaşmayın.','Do not publicly share medical records, identity numbers, addresses, passwords or other sensitive information in the forum.')}</p></article>
    <article className="ef-resource-article"><h3>{t('Uygulama bağlantıları','Application connections')}</h3><p>{t('Harici uygulamaları bağlamadan önce izinleri ve yönlendirme adresini kontrol edin. Tanımadığınız uygulamaya hesap bilgilerinizi vermeyin.','Before connecting external applications, review the requested permissions and callback address. Avoid granting access to unfamiliar apps.')}</p></article>
   </div>
  </ResourceSection>
  <ResourceGrid title={t('İlgili sayfalar','Related pages')} items={[
   {href:'/privacy',icon:Lock,title:t('Gizlilik politikası','Privacy policy'),description:t('Veri işleme ve gizlilik bilgileri.','Information about privacy and data processing.')},
   {href:'/terms',icon:FileText,title:t('Kullanım şartları','Terms of use'),description:t('Topluluk ve kullanım kuralları.','Community and usage rules.')},
   {href:'/developers',icon:Code2,title:t('Geliştirici portalı','Developer portal'),description:t('Yetkilendirme ve API belgeleri.','Authorization and API documentation.')}
  ]}/>
  <div className="ef-resource-notice"><h2>{t('Güvenlik bildirimi','Report a security issue')}</h2><p>{t('Şüpheli bir etkinlik veya güvenlik sorunu fark ederseniz güvenli bir şekilde bildirin. Mesajınıza parola, erişim anahtarı ve hassas kullanıcı verileri eklemeyin.','If you discover suspicious activity or a security issue, report it responsibly. Do not include passwords, access keys or sensitive user data.')}</p><a href="mailto:miracbirben@engelsizforum.com" className="ef-text-link"><Mail size={17}/> {t('Güvenlik ekibine yaz','Email security contact')}</a></div>
 </ResourcePage>;
}
