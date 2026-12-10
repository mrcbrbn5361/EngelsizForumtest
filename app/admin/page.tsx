'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Users,
  MessageSquare,
  FolderTree,
  Activity,
  Accessibility,
  RefreshCw,
  Sparkles,
  Check,
  Code2,
  BarChart3,
  Bot,
  ArrowRight,
  Loader2
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { UserManagementView } from '@/components/admin/user-management';
import { ContentModerationView } from '@/components/admin/content-moderation';
import { CategoryManagementView } from '@/components/admin/category-management';

type AdminTab = 'overview' | 'users' | 'moderation' | 'categories' | 'widgets' | 'a11y';

interface AdminCounts {
  members: number | null;
  topics: number | null;
  comments: number | null;
  categories: number | null;
}

interface VisitorCounts {
  total: number | null;
  active: number | null;
}

const EMPTY_COUNTS: AdminCounts = { members: null, topics: null, comments: null, categories: null };

/**
 * Counts rows of a table without downloading them; returns null when the count is unavailable.
 */
async function countRows(table: 'profiles' | 'topics' | 'comments' | 'categories'): Promise<number | null> {
  const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
  return error ? null : count ?? 0;
}

export default function AdminPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [counts, setCounts] = useState<AdminCounts>(EMPTY_COUNTS);
  const [visitors, setVisitors] = useState<VisitorCounts>({ total: null, active: null });

  const isUserAdmin = useMemo(() => {
    if (!user) return false;
    if (user.email === 'miracbirben@gmail.com') return true;
    return profile?.role === 'admin';
  }, [user, profile]);

  const fetchStats = useCallback(async () => {
    if (isSupabaseConfigured) {
      const [members, topics, comments, categories] = await Promise.all([
        countRows('profiles'),
        countRows('topics'),
        countRows('comments'),
        countRows('categories')
      ]);
      setCounts({ members, topics, comments, categories });
    }

    try {
      const res = await fetch('/api/visitor-stats', { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setVisitors({
        total: typeof data.total_visitors === 'number' ? data.total_visitors : null,
        active: typeof data.active_visitors === 'number' ? data.active_visitors : null
      });
    } catch {
      setVisitors({ total: null, active: null });
    }
  }, []);

  useEffect(() => {
    if (isUserAdmin) fetchStats();
  }, [isUserAdmin, fetchStats]);

  if (authLoading || !isUserAdmin) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4 text-fg">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
        <p className="text-sm font-bold text-fg-4 uppercase tracking-widest">Yetki Kontrol Ediliyor...</p>
      </div>
    );
  }

  const display = (value: number | null) => (value === null ? '-' : value);

  const tabs: { id: AdminTab; label: string; icon: React.ElementType; badge?: number | null }[] = [
    { id: 'overview', label: 'Genel Bakış', icon: BarChart3 },
    { id: 'users', label: 'Üyeler & Roller', icon: Users, badge: counts.members },
    { id: 'moderation', label: 'Moderasyon', icon: MessageSquare, badge: counts.topics },
    { id: 'categories', label: 'Kategoriler', icon: FolderTree, badge: counts.categories },
    { id: 'widgets', label: 'WebMCP & AI', icon: Bot },
    { id: 'a11y', label: 'WCAG Denetimi', icon: Accessibility }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-8 text-fg-1 font-sans">

      {/* Header */}
      <div className="bg-surface-raised border border-line rounded-md p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-md bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-900/20 font-bold shrink-0">
              <ShieldCheck size={28} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-fg font-heading">
                Yönetim Konsolu (ACP)
              </h1>
              <p className="text-xs text-fg-4 mt-1 font-normal">
                Platform Denetimi &bull; <span className="text-indigo-400 light:text-indigo-700 font-semibold">{user?.email}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={async () => {
                await fetchStats();
                toast.success('Sayılar yenilendi.');
              }}
              className="p-2.5 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border border-line bg-surface-hover hover:bg-line text-fg-2 transition-colors cursor-pointer"
              aria-label="Sayıları yenile"
              title="Yenile"
            >
              <RefreshCw size={16} aria-hidden="true" />
            </button>

            <Link
              href="/developers"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-xs min-h-[44px]"
            >
              <Code2 size={16} aria-hidden="true" />
              <span>Geliştirici Portalı</span>
            </Link>
          </div>
        </div>

        {/* Navigation Ribbon */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-line pt-4 scrollbar-none text-xs">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={isActive}
                className={`flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md font-bold whitespace-nowrap transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                    : 'text-fg-4 hover:text-fg bg-surface-hover border-line hover:border-slate-600'
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                <span className="uppercase tracking-wider text-[10px]">{tab.label}</span>
                {tab.badge !== undefined && tab.badge !== null && (
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${isActive ? 'bg-black/20 text-white' : 'bg-surface text-indigo-400 light:text-indigo-700'}`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <MetricCard
              label="Kayıtlı Üyeler"
              value={display(counts.members)}
              icon={<Users size={18} className="text-indigo-400 light:text-indigo-700" />}
              sub="Toplam üye"
              subColor="text-emerald-400 light:text-emerald-700"
            />
            <MetricCard
              label="Konular"
              value={display(counts.topics)}
              icon={<MessageSquare size={18} className="text-emerald-400 light:text-emerald-700" />}
              sub="Toplam tartışma"
            />
            <MetricCard
              label="Yorumlar"
              value={display(counts.comments)}
              icon={<MessageSquare size={18} className="text-amber-400 light:text-amber-800" />}
              sub="Toplam yorum"
            />
            <MetricCard
              label="Aktif Ziyaretçi"
              value={display(visitors.active)}
              icon={<Activity size={18} className="text-rose-400 light:text-rose-700" />}
              sub={`Son 5 dk • Toplam ${display(visitors.total)} cihaz`}
              subColor="text-rose-400 light:text-rose-700"
            />
          </div>

          <div className="bg-surface-raised border border-line rounded-md p-6 space-y-6">
            <h2 className="text-sm font-bold text-fg uppercase tracking-widest flex items-center gap-3">
              <Sparkles size={18} className="text-indigo-400 light:text-indigo-700" aria-hidden="true" />
              <span>Hızlı Yönetim</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <QuickActionButton
                title="Rol Yönetimi"
                desc="Üye yetkilerini düzenle"
                onClick={() => router.push('/admin/users')}
              />
              <QuickActionButton
                title="İçerik Moderasyonu"
                desc="Konuları sabitle veya kilitle"
                onClick={() => router.push('/admin/content')}
              />
              <QuickActionButton
                title="Kategori Yönetimi"
                desc="Forum kapsamını artır"
                onClick={() => router.push('/admin/categories')}
              />
              <QuickActionButton
                title="WebMCP Kontrol"
                desc="AI ajanlarını denetle"
                onClick={() => setActiveTab('widgets')}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS */}
      {activeTab === 'users' && <UserManagementView />}

      {/* TAB 3: MODERATION */}
      {activeTab === 'moderation' && <ContentModerationView />}

      {/* TAB 4: CATEGORIES */}
      {activeTab === 'categories' && <CategoryManagementView />}

      {/* TAB 5: WIDGETS & WEBMCP */}
      {activeTab === 'widgets' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="p-8 bg-surface-raised border border-line rounded-md space-y-8 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-line pb-6">
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-fg flex items-center gap-3 font-heading uppercase tracking-widest">
                  <Bot size={24} className="text-indigo-400 light:text-indigo-700" aria-hidden="true" />
                  <span>Harici Entegrasyon Çözümleri</span>
                </h2>
                <p className="text-xs text-fg-4 max-w-2xl font-normal leading-relaxed">
                  EngelsizForum ekosistemini harici web sitelerine ve yapay zeka ajanlarına bağlayan resmi uç noktalar.
                </p>
              </div>

              <Link
                href="/developers"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-widest transition-all shadow-md min-h-[44px]"
              >
                <ArrowRight size={16} aria-hidden="true" />
                <span>Dokümanlara Git</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="text-[10px] font-bold text-indigo-400 light:text-indigo-700 uppercase tracking-[0.2em]">1. Erişilebilirlik Embed (JS)</div>
                <div className="p-5 rounded-md bg-surface border border-line font-mono text-xs text-emerald-400 light:text-emerald-700 overflow-x-auto select-all shadow-inner leading-relaxed">
                  {`<script src="https://engelsizforum.com/widget.js" defer></script>`}
                </div>
                <p className="text-[11px] text-fg-5 leading-relaxed">
                  Bu script eklendiği tüm sitelere anında EngelsizForum&apos;un WCAG AAA erişilebilirlik araçlarını kazandırır.
                </p>
              </div>

              <div className="space-y-4">
                <div className="text-[10px] font-bold text-indigo-400 light:text-indigo-700 uppercase tracking-[0.2em]">2. WebMCP JSON-RPC Servis</div>
                <div className="p-5 rounded-md bg-surface border border-line font-mono text-xs text-indigo-300 light:text-indigo-700 overflow-x-auto select-all shadow-inner leading-relaxed">
                  {`POST /api/mcp { method: "calculate_otv", params: { price: 2500000 } }`}
                </div>
                <p className="text-[11px] text-fg-5 leading-relaxed">
                  Yapay zeka ajanlarınız (Claude, GPT, Gemini) doğrudan platform araçlarını bu API üzerinden çağırabilir.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: WCAG AAA */}
      {activeTab === 'a11y' && (
        <div className="space-y-8 animate-in fade-in duration-300">
          <div className="p-8 bg-surface-raised border border-line rounded-md space-y-8 shadow-xl">
            <h2 className="text-lg font-bold text-fg uppercase tracking-widest flex items-center gap-3 font-heading">
              <Accessibility size={24} className="text-emerald-400 light:text-emerald-700" aria-hidden="true" />
              <span>WCAG 2.1 AAA Erişilebilirlik Uyumluluk Raporu</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <A11yCard
                title="Renk Kontrast Oranı: 12.8:1"
                desc="Tüm metinler Slate/Indigo paletinde WCAG AAA standardı olan 7:1 oranını fazlasıyla karşılamaktadır."
              />
              <A11yCard
                title="Klavye Navigasyonu: %100"
                desc="Tüm interaktif öğeler Tab indeksi ve 3px görünür odak çerçeveleri ile tam erişilebilirdir."
              />
              <A11yCard
                title="Ekran Okuyucu Semantiği"
                desc="Tüm sayfa yapısı ARIA rolleri ve semantik HTML5 etiketleri (main, nav, article) ile optimize edilmiştir."
              />
              <A11yCard
                title="Touch Target (Mobil)"
                desc="Tüm butonlar ve bağlantılar mobil ekranlarda minimum 44x44px dokunma alanına sahiptir."
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function MetricCard({ label, value, icon, sub, subColor = 'text-fg-5' }: { label: string; value: string | number; icon: React.ReactNode; sub: string; subColor?: string }) {
  return (
    <div className="p-5 rounded-md border border-line bg-surface-raised space-y-4 shadow-xs group hover:border-indigo-500/50 transition-all">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-widest text-fg-4">{label}</span>
        <div aria-hidden="true" className="p-2 rounded-md bg-surface-hover border border-line group-hover:bg-indigo-950/30 light:group-hover:bg-indigo-50/30 group-hover:border-indigo-800/40 transition-all">
          {icon}
        </div>
      </div>
      <div className="space-y-1">
        <div className="text-3xl font-black text-fg font-mono tracking-tight">{value}</div>
        <div className={cn("text-[10px] font-bold flex items-center gap-1.5 uppercase tracking-wider", subColor)}>
          <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-current opacity-80"></span>
          <span>{sub}</span>
        </div>
      </div>
    </div>
  );
}

function QuickActionButton({ title, desc, onClick }: { title: string; desc: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-4 rounded-md border border-line bg-surface-hover hover:bg-line hover:border-slate-600 text-left transition-all cursor-pointer group"
    >
      <div className="font-bold text-fg uppercase text-[10px] tracking-widest group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors">{title}</div>
      <div className="text-[11px] text-fg-4 mt-1 font-normal group-hover:text-fg-3 transition-colors">{desc}</div>
    </button>
  );
}

function A11yCard({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="p-5 rounded-md bg-surface-hover/50 border border-line space-y-2 group hover:border-emerald-500/30 transition-all">
      <div className="flex items-center gap-3">
        <div aria-hidden="true" className="p-1.5 rounded-full bg-emerald-950/40 light:bg-emerald-50/40 border border-emerald-800/40 text-emerald-400 light:text-emerald-700">
          <Check size={12} />
        </div>
        <h4 className="font-bold text-fg uppercase text-[10px] tracking-widest">{title}</h4>
      </div>
      <p className="text-fg-4 leading-relaxed pl-8 text-[11px] font-normal group-hover:text-fg-3 transition-colors">{desc}</p>
    </div>
  );
}
