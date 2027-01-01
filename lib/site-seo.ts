import type {Metadata} from 'next';
import {publicCategoryIds} from './public-category-boundary';
export const SITE_ORIGIN='https://engelsizforum.com';
export const CRAWLER_PRIVATE_PATHS=['/admin','/api','/_next','/auth','/oauth','/messages','/profile','/tercihler','/login','/register','/discussions/new','/search','/accessibility-settings'] as const;
export const PUBLIC_STATIC_PATHS=['/','/about','/accessibility','/brand','/communities','/developers','/discussions','/help','/hesaplama','/hesaplama/balthazard','/hesaplama/otv','/hesaplama/erken-emeklilik','/hesaplama/vergi-indirimi','/hesaplama/engelli-ayligi','/hesaplama/evde-bakim','/hesaplama/kidem-ihbar','/privacy','/security','/terms','/tools','/webmcp','/widgets','/visitor-stats'] as const;
export function canonicalUrl(path:string){return new URL(path.startsWith('/')?path:'/'+path,SITE_ORIGIN).href}
export function pageMeta(locale:string,title:string,description:string,path:string,options:{indexable?:boolean;preview?:boolean}={}):Metadata{
 const canonical=canonicalUrl(path),index=(options.indexable??true)&&!(options.preview??process.env.VERCEL_ENV==='preview');
 const fullTitle=title+' | EngelsizForum';
 return {title:{absolute:fullTitle},description,alternates:{canonical},robots:{index,follow:index},openGraph:{title:fullTitle,description,url:canonical,type:'website',siteName:'EngelsizForum',locale:locale==='en'?'en_US':'tr_TR',images:[{url:canonicalUrl('/og-image.png'),width:1200,height:630,alt:'EngelsizForum'}]},twitter:{card:'summary_large_image',title:fullTitle,description,images:[canonicalUrl('/og-image.png')]}};
}
export type LocalSeoCopy={tr:[string,string];en:[string,string]};
export const ROUTE_SEO:Record<string,LocalSeoCopy>={
 '/about':{tr:['Hakkımızda','EngelsizForum’un amacı, topluluk değerleri ve erişilebilirlik yaklaşımı.'],en:['About us','The purpose, community values and accessibility approach of EngelsizForum.']},
 '/accessibility':{tr:['Erişilebilirlik beyanı','Erişilebilirlik özellikleri, bilinen sınırlar ve geri bildirim yolları.'],en:['Accessibility statement','Accessibility features, known limitations and ways to give feedback.']},
 '/brand':{tr:['Marka varlıkları','EngelsizForum logo ve entegrasyon varlıkları.'],en:['Brand assets','EngelsizForum logos and integration assets.']},
 '/communities':{tr:['Topluluklar','Toplulukları keşfedin ve ortak deneyimlerden yararlanın.'],en:['Communities','Find communities and learn from shared experiences.']},
 '/developers':{tr:['Geliştirici merkezi','OAuth, REST API, erişilebilirlik widget’ı ve WebMCP entegrasyon araçları.'],en:['Developer centre','OAuth, REST APIs, accessibility widget and WebMCP integration tools.']},
 '/help':{tr:['Yardım merkezi','Forum kullanımı, erişilebilirlik, hesap ve topluluk rehberleri.'],en:['Help centre','Forum, accessibility, account and community guides.']},
 '/privacy':{tr:['Gizlilik politikası','EngelsizForum gizlilik politikası ve kişisel verilerle ilgili açıklamalar.'],en:['Privacy policy','EngelsizForum’s privacy policy and information about personal data.']},
 '/security':{tr:['Güvenlik ve gizlilik','Hesap güvenliği, gizlilik ve güvenli kullanım hakkında bilgiler.'],en:['Security and privacy','Information about account security, privacy and safer use.']},
 '/terms':{tr:['Topluluk ilkeleri ve kullanım koşulları','Forum katılımı, saygılı iletişim ve kullanım koşulları.'],en:['Community guidelines and terms','Community participation, respectful communication and terms of use.']},
 '/tools':{tr:['Dijital araçlar','Engelli bireylere yönelik dijital araçları ve hesaplayıcıları keşfedin.'],en:['Digital tools','Explore digital tools and calculators for disabled people.']},
 '/webmcp':{tr:['MCP ve WebMCP','Araç kataloğu, JSON istek oluşturucu ve tarayıcı entegrasyonu.'],en:['MCP and WebMCP','Tool catalogue, JSON request builder and browser integrations.']},
 '/widgets':{tr:['Widget ve entegrasyonlar','EngelsizForum bileşenlerini web sitenize yerleştirme seçenekleri.'],en:['Widgets and integrations','Ways to embed EngelsizForum components into your website.']},
 '/visitor-stats':{tr:['Topluluk istatistikleri','EngelsizForum kullanım istatistiklerinin özeti.'],en:['Community statistics','A summary of EngelsizForum usage statistics.']},
 '/accessibility-settings':{tr:['Erişilebilirlik ayarları','Görme, işitme, okuma ve hareket desteklerini kişiselleştirin.'],en:['Accessibility settings','Personalise vision, hearing, reading and motor support.']},
 '/admin/users':{tr:['Üye yönetimi','Yetkili üye, rol ve rozet yönetimi.'],en:['Member management','Authorized member, role and badge management.']},
 '/admin/content':{tr:['İçerik moderasyonu','Yetkili konu ve ihbar moderasyonu.'],en:['Content moderation','Authorized topic and report moderation.']},
 '/admin/categories':{tr:['Kategori yönetimi','Yetkili kategori düzenleme alanı.'],en:['Category management','Authorized category workspace.']},
 '/admin':{tr:['Yönetim ve moderasyon','Yetkili yönetici ve moderatör çalışma alanı.'],en:['Administration and moderation','Workspace for authorized staff and moderators.']},
 '/messages':{tr:['Özel mesajlar','Üyelerle özel konuşmalar.'],en:['Private messages','Private member conversations.']},
 '/profile':{tr:['Hesabım','Hesap ve profil ayarları.'],en:['My account','Account and profile settings.']},
 '/login':{tr:['Giriş yap','EngelsizForum hesabınıza giriş yapın.'],en:['Sign in','Sign in to your EngelsizForum account.']},
 '/register':{tr:['Kayıt ol','EngelsizForum topluluğuna katılın.'],en:['Register','Join the EngelsizForum community.']},
 '/auth':{tr:['Hesap doğrulama','EngelsizForum hesap erişimi.'],en:['Account verification','Access your EngelsizForum account.']},
 '/auth/callback':{tr:['Hesap doğrulama dönüşü','Hesap doğrulama işleminin sonucu.'],en:['Account verification callback','Account verification result.']},
 '/auth/forgot-password':{tr:['Şifremi unuttum','Hesap erişimini geri kazanma.'],en:['Forgot password','Recover access to your account.']},
 '/auth/reset-password':{tr:['Yeni şifre','Şifre yenileme ekranı.'],en:['Reset password','Password reset screen.']},
 '/oauth/authorize':{tr:['Uygulama yetkilendirme','Bağlanan uygulamalar için izin ekranı.'],en:['Application authorization','Review application permissions.']},
 '/discussions/new':{tr:['Yeni konu','Forumda yeni bir tartışma başlatın.'],en:['New discussion','Start a new forum discussion.']},
 '/search':{tr:['Forumda ara','Forum konularını arayın.'],en:['Search the forum','Search forum discussions.']},
 '/tercihler':{tr:['Hesap tercihleri','Bildirim, gizlilik ve çerez seçenekleri.'],en:['Account preferences','Notification, privacy and cookie preferences.']},
};
export function routeMeta(path:string,locale:string,options:{indexable?:boolean;canonical?:string;preview?:boolean}={}){
 const copy=ROUTE_SEO[path];if(!copy)throw new Error('Unknown metadata route');
 const [title,description]=copy[locale==='en'?'en':'tr'];return pageMeta(locale,title,description,options.canonical||path,options);
}
export interface SitemapRow {id?:string;slug?:string|null;is_private?:boolean|null;created_at?:string|null;updated_at?:string|null;category_id?:string|null;community_id?:string|null;parent_id?:string|null;category?:{id?:string;is_private?:boolean|null}|Array<{id?:string;is_private?:boolean|null}>|null}
const publicRow=(row:SitemapRow)=>row.is_private===false||row.is_private===null;
function date(row:SitemapRow){const d=new Date(row.updated_at||row.created_at||'');return Number.isFinite(d.getTime())?d:undefined}
function publicCommunityIds(communities:SitemapRow[]){
 const seen=new Set<string>(),duplicates=new Set<string>(),eligible=new Set<string>();
 for(const row of communities){
  if(typeof row.id!=='string'||!row.id)continue;
  if(seen.has(row.id))duplicates.add(row.id);
  seen.add(row.id);
  if(publicRow(row))eligible.add(row.id);
 }
 for(const id of duplicates)eligible.delete(id);
 return eligible;
}
export function publicSitemap(categories:SitemapRow[],communities:SitemapRow[],topics:SitemapRow[]){
 const result:{url:string;lastModified?:Date}[]=PUBLIC_STATIC_PATHS.map(path=>({url:canonicalUrl(path)})),seen=new Set(result.map(r=>r.url));
 // Same explicit legacy-null public semantics as the web discussion detail.
 // Missing/duplicate/cyclic/private ancestors deny discovery instead of
 // treating a locally-public leaf as proof that its entire chain is public.
 const catIds=publicCategoryIds(categories.map(row=>({...row,is_private:row.is_private===null?false:row.is_private})));
 const communityIds=publicCommunityIds(communities);
 const add=(path:string,row:SitemapRow)=>{const url=canonicalUrl(path);if(seen.has(url))return;seen.add(url);const lastModified=date(row);result.push({url,...(lastModified?{lastModified}:{})})};
 for(const c of categories)if(c.id&&catIds.has(c.id)&&c.slug)add('/category/'+encodeURIComponent(c.slug),c);
 for(const c of communities)if(c.id&&communityIds.has(c.id))add('/communities/'+encodeURIComponent(c.slug||c.id),c);
 for(const t of topics){
  const relation=Array.isArray(t.category)&&t.category.length===1?t.category[0]:t.category;
  if(!t.id||!t.category_id||!catIds.has(t.category_id)||!relation||Array.isArray(relation)||relation.id!==t.category_id||!publicRow(relation))continue;
  if(t.community_id!==null&&(typeof t.community_id!=='string'||!communityIds.has(t.community_id)))continue;
  add('/discussions/'+encodeURIComponent(t.id),t);
 }
 return result;
}
