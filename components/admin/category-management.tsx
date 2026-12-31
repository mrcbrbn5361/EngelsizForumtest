'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FolderTree, Plus, Save, RefreshCw, Loader2 } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Category } from '@/types/database';
import { useUiText } from '@/hooks/use-ui-text';
import { toast } from 'sonner';

export function CategoryManagementView({ readOnly = false }: { readOnly?: boolean }) {
  const t=useUiText();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCatName, setNewCatName] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('MessageSquare');
  const [addingCategory, setAddingCategory] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('categories')
          .select('*')
          .order('name', { ascending: true });

        if (!error && data) {
          setCategories(data as Category[]);
        } else {
          setCategories([]);
        }
      } else {
        setCategories([]);
      }
    } catch (err) {
      console.error('Categories load error:', err);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    if (!newCatName.trim() || !newCatSlug.trim()) {
      toast.error('Kategori adı ve URL uzantısı zorunludur');
      return;
    }
    setAddingCategory(true);
    try {
      const newCat = {
        name: newCatName.trim(),
        slug: newCatSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        description: newCatDesc.trim(),
        icon: newCatIcon,
        sort_order: categories.length + 1
      };

      if (isSupabaseConfigured) {
        const { error } = await supabase.from('categories').insert([newCat]);
        if (error) throw error;
      }

      await fetchCategories();
      setNewCatName('');
      setNewCatSlug('');
      setNewCatDesc('');
      toast.success('Yeni kategori foruma eklendi!');
    } catch (err: any) {
      toast.error('Kategori eklenemedi: ' + (err?.message || 'Hata'));
    } finally {
      setAddingCategory(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-surface-raised border border-line rounded-md shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-md bg-indigo-600/20 text-indigo-400 light:text-indigo-700 border border-indigo-500/30">
            <FolderTree size={20} />
          </div>
          <div>
            <h1 className="text-base font-bold text-fg uppercase tracking-wider font-heading">{t('Kategori Yönetimi','Category management')}</h1>
            <p className="text-xs text-fg-4">{t('Forum başlık kategorileri ve sıralama','Forum category structure and ordering')}</p>
          </div>
        </div>

        <button
          onClick={() => fetchCategories()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-surface-hover hover:bg-line text-fg-2 border border-line text-xs font-bold transition-all cursor-pointer min-h-[38px] self-start sm:self-auto"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin text-indigo-400 light:text-indigo-700' : ''} />
          <span>{t('Yenile','Refresh')}</span>
        </button>
      </div>

      {/* Add Form */}
      <div className="p-6 bg-surface-raised border border-line rounded-md space-y-6 shadow-xs">
        <h2 className="text-sm font-bold text-fg uppercase tracking-widest flex items-center gap-3">
          <Plus size={18} className="text-emerald-400 light:text-emerald-700" />
          <span>{t('Yeni Kategori Ekle','Add category')}</span>
        </h2>
        <form onSubmit={handleAddCategory} className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-2">
            <label htmlFor="category-name" className="text-[10px] font-bold text-fg-4 uppercase tracking-widest block">{t('Kategori Adı','Category name')}</label>
            <input
              type="text"
              id="category-name" disabled={readOnly} value={newCatName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCatName(e.target.value)}
              placeholder={t("Örn: Yapay zeka ve WebMCP","e.g. AI and WebMCP")}
              required
              className="w-full px-4 py-2.5 rounded-md border border-line bg-surface text-fg text-xs placeholder:text-fg-6 focus:outline-none focus:border-indigo-500 font-medium transition-all min-h-[44px]"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="category-slug" className="text-[10px] font-bold text-fg-4 uppercase tracking-widest block">Slug (URL)</label>
            <input
              type="text"
              id="category-slug" disabled={readOnly} value={newCatSlug}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCatSlug(e.target.value)}
              placeholder="yazilim-ai"
              required
              className="w-full px-4 py-2.5 rounded-md border border-line bg-surface text-fg text-xs placeholder:text-fg-6 focus:outline-none focus:border-indigo-500 font-medium transition-all min-h-[44px]"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="category-icon" className="text-[10px] font-bold text-fg-4 uppercase tracking-widest block">{t('İkon','Icon')}</label>
            <select
              id="category-icon" disabled={readOnly} value={newCatIcon}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setNewCatIcon(e.target.value)}
              className="w-full px-4 py-2.5 rounded-md border border-line bg-surface text-fg text-xs focus:outline-none focus:border-indigo-500 font-bold min-h-[44px]"
            >
              <option value="Cpu">Cpu (Yazılım/AI)</option>
              <option value="Scale">Scale (Hukuk/Mevzuat)</option>
              <option value="Monitor">Monitor (Donanım/Sistem)</option>
              <option value="Briefcase">Briefcase (Kariyer/İş)</option>
              <option value="MessageSquare">MessageSquare (Sohbet)</option>
            </select>
          </div>
          <div className="md:col-span-3 space-y-2">
            <label htmlFor="category-desc" className="text-[10px] font-bold text-fg-4 uppercase tracking-widest block">{t('Açıklama','Description')}</label>
            <input
              type="text"
              id="category-desc" disabled={readOnly} value={newCatDesc}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCatDesc(e.target.value)}
              placeholder={t("Kısa kategori açıklaması…","A brief category description…")}
              className="w-full px-4 py-2.5 rounded-md border border-line bg-surface text-fg text-xs placeholder:text-fg-6 focus:outline-none focus:border-indigo-500 font-medium transition-all min-h-[44px]"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={readOnly || addingCategory}
              className="px-8 py-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-widest transition-all cursor-pointer shadow-md flex items-center gap-2 min-h-[44px]"
            >
              {addingCategory ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{t('Kategoriyi Foruma Ekle','Create forum category')}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Table */}
      <div className="bg-surface-raised border border-line rounded-md overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-fg-4 space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
            <p className="text-xs font-bold uppercase tracking-widest">{t('Kategoriler Yükleniyor...','Loading categories…')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-hover text-fg-4 font-bold uppercase text-[10px] tracking-widest border-b border-line">
                  <th className="px-5 py-4 w-16">{t('Sıra','Order')}</th>
                  <th className="px-5 py-4">{t('Kategori','Category')}</th>
                  <th className="px-5 py-4">Slug (URL)</th>
                  <th className="px-5 py-4">{t('Açıklama','Description')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {categories.map((c, idx) => (
                  <tr key={c.id || idx} className="hover:bg-surface-hover/40 transition-colors group">
                    <td className="px-5 py-4 font-mono font-bold text-fg-5">{idx + 1}</td>
                    <td className="px-5 py-4 font-bold text-fg flex items-center gap-3">
                      <div className="p-2 rounded bg-indigo-950/40 light:bg-indigo-50/40 border border-indigo-800/40 text-indigo-400 light:text-indigo-700">
                        <FolderTree size={14} />
                      </div>
                      <span className="group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors">{c.name}</span>
                    </td>
                    <td className="px-5 py-4 font-mono text-indigo-400 light:text-indigo-700 font-semibold">/{c.slug}</td>
                    <td className="px-5 py-4 text-fg-4 font-normal leading-relaxed">{c.description || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
