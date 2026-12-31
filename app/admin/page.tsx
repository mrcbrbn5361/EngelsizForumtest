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
  const moderationMetrics=process.env.SUPABASE_SERVICE_ROLE_KEY?await Promise.all([supabaseServer.from('reports').select('id',{count:'exact',head:true}).eq('status','pending'),supabaseServer.from('profiles').select('id',{count:'exact',head:true}).eq('is_verified',true),supabaseServer.from('badges').select('id',{count:'exact',head:true})]):[];
  const metrics = [[t('Üyeler','Members'),counts[0]], [t('Konular','Topics'),counts[1]], [t('Yorumlar','Comments'),counts[2]], [t('Kategoriler','Categories'),counts[3]], [t('Bekleyen ihbarlar','Pending reports'),moderationMetrics[0]?.count??null],...(staff.role==='admin'?[[t('Doğrulanan üyeler','Verified members'),moderationMetrics[1]?.count??null] as const,[t('Rozet tanımları','Badge definitions'),moderationMetrics[2]?.count??null] as const]:[])] as const;
  const entries = [
    {href:'/admin/content', Icon:MessageSquare, label:t('İçerik moderasyonu','Content moderation'), desc:t('Konular, durum filtreleri ve bildirim kuyruğu.','Review topics, status filters and the report queue.')},
    ...(staff.role === 'admin' ? [
      {href:'/admin/users', Icon:Users, label:t('Üye, rol ve rozet yönetimi','Member, role and badge management'), desc:t('Yetkileri ve doğrulama durumunu denetle.','Review permissions and verification status.')},
      {href:'/admin/categories', Icon:FolderTree, label:t('Kategori yönetimi','Category management'),desc:t('Topluluk taksonomisini düzenle.','Manage the community taxonomy.')},
    ] : []),
    {href:'/developers', Icon:Code2,label:t('Geliştirici merkezi','Developer centre'),desc:t('OAuth, API, widget ve WebMCP.','OAuth, API, widgets and WebMCP.')},
    {href:'/accessibility', Icon:Accessibility,label:t('Erişilebilirlik','Accessibility'),desc:t('Erişilebilirlik özelliklerini ve bildirim yöntemini incele.','Review accessibility features and the feedback process.')},
  ];
  return <div className="space-y-6"><div className="ef-panel"><h2 className="text-xl font-bold text-fg">{t('Genel bakış','Overview')}</h2><p className="text-fg-4">{t('Mevcut veritabanından alınan gerçek sayılar.','Live counts from the current database.')}</p><dl className="ef-stat-grid sm:grid-cols-4">{metrics.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value == null ? '—' : new Intl.NumberFormat(locale).format(value)}</dd></div>)}</dl></div>
  <section className="ef-panel"><h2 className="text-xl font-bold text-fg mb-3">{t('Çalışma alanları','Workspaces')}</h2><div className="grid sm:grid-cols-2 gap-3">{entries.map(({Icon,href,label,desc})=><Link href={href} key={href} className="ef-path"><span className="ef-path-icon"><Icon size={22} aria-hidden="true"/></span><span><strong>{label}</strong><span>{desc}</span></span><ArrowRight className="ef-path-arrow" size={18} aria-hidden="true"/></Link>)}</div></section>
  <div className="ef-panel"><h2 className="text-lg font-bold flex items-center gap-2"><ShieldCheck size={20} aria-hidden="true"/>{t('Güvenlik ve kalite','Security and quality')}</h2><p className="text-fg-4 mt-2">{t('Yönetim işlemlerinde sunucu tarafı yetkilendirme kullanılır. Erişilebilirlik uyumluluğu manuel klavye, ekran okuyucu ve otomatik testlerle düzenli doğrulanmalıdır.','Staff operations use server-side authorization. Accessibility conformance must be verified regularly with keyboard, screen reader and automated tests.')}</p></div></div>;
}
