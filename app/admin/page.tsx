import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { getStaffAccess } from '@/lib/admin-access';
import { createClient } from '@/lib/supabase/server';
import { supabaseServer } from '@/lib/supabase-server';
import { Users, MessageSquare, FolderTree, Accessibility, Code2, ShieldCheck, ArrowRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const [staff, locale] = await Promise.all([getStaffAccess(), getLocale()]);
  if (!staff) return null;
  const t = (tr: string, en: string) => locale === 'en' ? en : tr;
  const client = await createClient();
  const tables = ['profiles', 'topics', 'comments', 'categories'] as const;
  const counts = await Promise.all(tables.map(async table => {
    try { const { count, error } = await client.from(table).select('id',{head:true,count:'exact'}); return error ? null : count; }
    catch { return null; }
  }));
  const staffCount = async (query:()=>PromiseLike<{count:number|null;error:unknown}>) => {
    try { const {count,error}=await query();return error?null:count; }
    catch { return null; }
  };
  const hasService=Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const isAdmin=staff.role==='admin';
  const [pendingReports,verifiedMembers,badgeDefinitions]=await Promise.all([
    hasService?staffCount(()=>supabaseServer.from('reports').select('id',{count:'exact',head:true}).eq('status','pending')):null,
    hasService&&isAdmin?staffCount(()=>supabaseServer.from('profiles').select('id',{count:'exact',head:true}).eq('is_verified',true)):null,
    hasService&&isAdmin?staffCount(()=>supabaseServer.from('badges').select('id',{count:'exact',head:true})):null,
  ]);
  const metrics = [
    {label:t('Üyeler','Members'),value:counts[0],href:staff.role==='admin'?'/admin/users':null},
    {label:t('Konular','Topics'),value:counts[1],href:'/admin/content'},
    {label:t('Yorumlar','Comments'),value:counts[2],href:'/admin/content'},
    {label:t('Kategoriler','Categories'),value:counts[3],href:staff.role==='admin'?'/admin/categories':null},
    {label:t('Bekleyen ihbarlar','Pending reports'),value:pendingReports,href:'/admin/content#reports-title'},
    ...(staff.role==='admin'?[{label:t('Doğrulanan üyeler','Verified members'),value:verifiedMembers,href:'/admin/users'},{label:t('Rozet tanımları','Badge definitions'),value:badgeDefinitions,href:'/admin/users'}]:[])
  ];
  const entries = [
    {href:'/admin/content', Icon:MessageSquare, label:t('İçerik moderasyonu','Content moderation'), desc:t('Konular, durum filtreleri ve bildirim kuyruğu.','Review topics, status filters and the report queue.')},
    ...(staff.role === 'admin' ? [
      {href:'/admin/users', Icon:Users, label:t('Üye, rol ve rozet yönetimi','Member, role and badge management'), desc:t('Yetkileri ve doğrulama durumunu denetle.','Review permissions and verification status.')},
      {href:'/admin/categories', Icon:FolderTree, label:t('Kategori yönetimi','Category management'),desc:t('Topluluk taksonomisini düzenle.','Manage the community taxonomy.')},
    ] : []),
    {href:'/developers', Icon:Code2,label:t('Geliştirici merkezi','Developer centre'),desc:t('OAuth, API, widget ve WebMCP.','OAuth, API, widgets and WebMCP.')},
    {href:'/accessibility', Icon:Accessibility,label:t('Erişilebilirlik','Accessibility'),desc:t('Erişilebilirlik özelliklerini ve bildirim yöntemini incele.','Review accessibility features and the feedback process.')},
  ];
  return <div className="space-y-6"><div className="ef-panel"><h2 className="text-xl font-bold text-fg">{t('Genel bakış','Overview')}</h2><p className="text-fg-4">{t('Mevcut veritabanından alınan gerçek sayılar.','Live counts from the current database.')}</p><dl className="ef-staff-metrics">{metrics.map(({label,value,href})=><div key={label}><dt>{label}</dt><dd><span aria-label={value==null?t('Veri alınamadı','Data unavailable'):undefined}>{value==null?'—':new Intl.NumberFormat(locale).format(value)}</span>{href&&<Link href={href} className="ef-text-link" aria-label={label+' · '+t('İlgili alanı aç','Open workspace')}>{t('İncele','Review')}<ArrowRight size={15} aria-hidden="true"/></Link>}</dd></div>)}</dl>{metrics.some(m=>m.value==null)&&<p role="status" className="ef-subtle">{t('Bazı sayılar alınamadı; eksik değerler sıfır olarak gösterilmez.','Some counts are unavailable; missing values are not shown as zero.')}</p>}</div>
  <section className="ef-panel"><h2 className="text-xl font-bold text-fg mb-3">{t('Çalışma alanları','Workspaces')}</h2><div className="grid sm:grid-cols-2 gap-3">{entries.map(({Icon,href,label,desc})=><Link href={href} key={href} className="ef-path"><span className="ef-path-icon"><Icon size={22} aria-hidden="true"/></span><span><strong>{label}</strong><span>{desc}</span></span><ArrowRight className="ef-path-arrow" size={18} aria-hidden="true"/></Link>)}</div></section>
  <div className="ef-panel"><h2 className="text-lg font-bold flex items-center gap-2"><ShieldCheck size={20} aria-hidden="true"/>{t('Güvenlik ve kalite','Security and quality')}</h2><p className="text-fg-4 mt-2">{t('Yönetim işlemlerinde sunucu tarafı yetkilendirme kullanılır. Erişilebilirlik uyumluluğu manuel klavye, ekran okuyucu ve otomatik testlerle düzenli doğrulanmalıdır.','Staff operations use server-side authorization. Accessibility conformance must be verified regularly with keyboard, screen reader and automated tests.')}</p></div></div>;
}
