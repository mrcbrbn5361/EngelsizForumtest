'use client';

export const dynamic = 'force-dynamic';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { 
  Users, Search, ChevronRight, MessageSquare, Handshake, Loader2, Plus, Save,
  Scale, CreditCard, PiggyBank, Award, FileText, HeartPulse, Activity, Eye, Volume2, MapPin, 
  GraduationCap, Calendar, AlertTriangle, FolderTree, Stethoscope, BookOpen, 
  Briefcase, Cpu, Code, Smile, Shield, Settings, Megaphone, Car, Sparkles, Info, X, Check, ArrowUpRight
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { slugify, generateShortId } from '@/lib/utils';
import { useAuth } from '@/components/providers/auth-provider';

interface Community {
  id: string;
  name: string;
  description: string;
  slug: string;
  icon?: string;
  member_count?: number;
  parent_id?: string | null;
  topic_count?: number;
}

const COMMUNITY_META: Record<string, {
  focusGroups: string[];
  tagCount: number;
  featured?: boolean;
  ruleCount: number;
}> = {
  'sgk': {
    focusGroups: ['haklar'],
    tagCount: 3,
    featured: true,
    ruleCount: 3
  },
  'ekpss': {
    focusGroups: ['bilissel', 'haklar'],
    tagCount: 3,
    featured: true,
    ruleCount: 3
  },
  'otv': {
    focusGroups: ['ortopedik'],
    tagCount: 3,
    featured: true,
    ruleCount: 3
  },
  'saglik': {
    focusGroups: ['ortopedik', 'bilissel'],
    tagCount: 3,
    ruleCount: 3
  },
  'egitim': {
    focusGroups: ['bilissel'],
    tagCount: 3,
    ruleCount: 3
  },
  'istihdam': {
    focusGroups: ['haklar'],
    tagCount: 3,
    featured: true,
    ruleCount: 3
  },
  'teknoloji': {
    focusGroups: ['gorme', 'isitme'],
    tagCount: 3,
    featured: true,
    ruleCount: 3
  },
  'yazilim': {
    focusGroups: ['gorme', 'isitme'],
    tagCount: 3,
    ruleCount: 3
  },
  'gunluk-yasam': {
    focusGroups: ['gorme', 'isitme', 'ortopedik', 'bilissel'],
    tagCount: 3,
    ruleCount: 3
  }
};

const FOCUS_GROUP_META = [
  { id: 'all', icon: '🌐' },
  { id: 'gorme', icon: '👁️' },
  { id: 'isitme', icon: '👂' },
  { id: 'ortopedik', icon: '♿' },
  { id: 'bilissel', icon: '🧠' },
  { id: 'haklar', icon: '⚖️' },
];

export default function CommunitiesPage() {
  const t = useTranslations('communities');
  const { user } = useAuth();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCommunity, setNewCommunity] = useState({ name: '', description: '', icon: 'users' });
  const [creating, setCreating] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [joinedList, setJoinedList] = useState<string[]>([]);
  const [activeRulesCommunity, setActiveRulesCommunity] = useState<Community | null>(null);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setJoinedList([]);
      return;
    }
    const fetchJoined = async () => {
      try {
        const { data, error } = await supabase
          .from('community_members')
          .select('community_id')
          .eq('user_id', user.id);
        if (error) {
          setJoinedList([]);
        } else if (data) {
          setJoinedList(data.map((m: any) => m.community_id));
        }
      } catch {
        setJoinedList([]);
      }
    };
    fetchJoined();
  }, [user]);

  const fetchCommunities = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setCommunities([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*, topics:topics(count), members:community_members(count)')
        .order('name');
      
      if (error) throw error;
      if (data && data.length > 0) {
        const formatted = data.map(cat => ({
          ...cat,
          topic_count: cat.topics?.[0]?.count || 0,
          member_count: cat.members?.[0]?.count || 0,
        }));
        setCommunities(formatted);
      } else {
        setCommunities([]);
      }
    } catch {
      setCommunities([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const createCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const baseSlug = slugify(newCommunity.name) || `topluluk-${generateShortId(4)}`;
      let inserted = false;
      let lastErr: any = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        const slug = attempt === 0 ? baseSlug : `${baseSlug}-${generateShortId(4)}`;
        const { error } = await supabase
          .from('categories')
          .insert([{ ...newCommunity, slug }]);

        if (!error) {
          inserted = true;
          break;
        }
        lastErr = error;
        const isSlugViolation = error.message?.includes('categories_slug_key') || 
                                error.message?.includes('duplicate key') || 
                                error.code === '23505';
        if (!isSlugViolation) break;
      }
      
      if (!inserted && lastErr) throw lastErr;
      setShowCreateForm(false);
      setNewCommunity({ name: '', description: '', icon: 'users' });
      await fetchCommunities();
      toast.success(t('toasts.created'));
    } catch (err: any) {
      toast.error(t('toasts.createError', { message: err?.message || t('toasts.unknownError') }));
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, [fetchCommunities]);

  const getMeta = (slug: string) => {
    const normalized = slug?.toLowerCase() || '';
    if (COMMUNITY_META[normalized]) {
      return { ...COMMUNITY_META[normalized], key: normalized };
    }
    return {
      key: 'default',
      focusGroups: ['gorme', 'isitme', 'ortopedik', 'bilissel'],
      featured: false,
      tagCount: 3,
      ruleCount: 2
    };
  };

  const toggleJoin = async (communityId: string, communityName: string, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    
    if (!user) {
      toast.error(t('toasts.loginToJoin'));
      return;
    }

    const isJoined = joinedList.includes(communityId);
    let updated: string[];
    if (isJoined) {
      updated = joinedList.filter(id => id !== communityId);
      setJoinedList(updated);
      try {
        const { error } = await supabase
          .from('community_members')
          .delete()
          .eq('community_id', communityId)
          .eq('user_id', user.id);
        if (error) {
          setJoinedList(joinedList);
          toast.error(t('toasts.leaveFailed', { name: communityName, message: error.message }));
          return;
        }
        toast.success(t('toasts.left', { name: communityName }));
      } catch {
        setJoinedList(joinedList);
        toast.error(t('toasts.leaveError', { name: communityName }));
      }
    } else {
      updated = [...joinedList, communityId];
      setJoinedList(updated);
      try {
        const { error } = await supabase
          .from('community_members')
          .insert({
            community_id: communityId,
            user_id: user.id
          });
        if (error) {
          setJoinedList(joinedList);
          toast.error(t('toasts.joinFailed', { name: communityName, message: error.message }));
          return;
        }
        toast.success(t('toasts.joinedSuccess', { name: communityName }));
      } catch {
        setJoinedList(joinedList);
        toast.error(t('toasts.joinError', { name: communityName }));
      }
    }
  };

  const filteredAndGroupedCommunities = useMemo(() => {
    return communities.filter(c => {
      const matchSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      if (!matchSearch) return false;
      if (selectedGroup === 'all') return true;

      const meta = getMeta(c.slug);
      return meta.focusGroups.includes(selectedGroup);
    });
  }, [communities, searchQuery, selectedGroup]);

  const getIcon = (iconName?: string) => {
    const cls = "text-indigo-400 light:text-indigo-700";
    switch (iconName?.toLowerCase()) {
      case 'stethoscope': return <Stethoscope size={16} className={cls} />;
      case 'bookopen':
      case 'book-open': return <BookOpen size={16} className={cls} />;
      case 'briefcase': return <Briefcase size={16} className={cls} />;
      case 'cpu': return <Cpu size={16} className={cls} />;
      case 'code': return <Code size={16} className={cls} />;
      case 'smile': return <Smile size={16} className={cls} />;
      case 'shield': return <Shield size={16} className={cls} />;
      case 'settings': return <Settings size={16} className={cls} />;
      case 'megaphone': return <Megaphone size={16} className={cls} />;
      case 'car': return <Car size={16} className={cls} />;
      case 'scale': return <Scale size={16} className={cls} />;
      case 'creditcard':
      case 'credit-card': return <CreditCard size={16} className={cls} />;
      case 'piggybank':
      case 'piggy-bank': return <PiggyBank size={16} className={cls} />;
      case 'award': return <Award size={16} className={cls} />;
      case 'filetext':
      case 'file-text': return <FileText size={16} className={cls} />;
      case 'heartpulse':
      case 'heart-pulse': return <HeartPulse size={16} className={cls} />;
      case 'activity': return <Activity size={16} className={cls} />;
      case 'eye': return <Eye size={16} className={cls} />;
      case 'volume2':
      case 'volume-2': return <Volume2 size={16} className={cls} />;
      case 'mappin':
      case 'map-pin': return <MapPin size={16} className={cls} />;
      case 'graduationcap':
      case 'graduation-cap': return <GraduationCap size={16} className={cls} />;
      case 'calendar': return <Calendar size={16} className={cls} />;
      case 'alerttriangle':
      case 'alert-triangle': return <AlertTriangle size={16} className={cls} />;
      case 'users': return <Users size={16} className={cls} />;
      case 'message': return <MessageSquare size={16} className={cls} />;
      case 'handshake': return <Handshake size={16} className={cls} />;
      case 'sparkles': return <Sparkles size={16} className={cls} />;
      default: return <FolderTree size={16} className={cls} />;
    }
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl space-y-6 text-fg">
      {/* Breadcrumb */}
      <div className="bg-surface-raised border border-line px-4 py-2.5 rounded-lg flex items-center gap-2 text-xs text-fg-4">
        <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 font-semibold transition-colors">
          {t('breadcrumb.home')}
        </Link>
        <ChevronRight size={13} className="text-fg-6" />
        <span className="font-semibold text-fg-2">{t('breadcrumb.current')}</span>
      </div>

      {/* Header Banner */}
      <div className="border-b border-line pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-950/60 light:bg-indigo-50/60 text-indigo-300 light:text-indigo-700 border border-indigo-800/60 text-[11px] font-mono font-medium uppercase">
            <Sparkles size={12} />
            <span>{t('hero.badge')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight font-heading">
            {t('hero.title')}
          </h1>
          <p className="text-xs sm:text-sm text-fg-3 leading-relaxed font-normal">
            {t('hero.description')}
          </p>
        </div>

        <button 
          onClick={() => {
            if (!user) {
              toast.error(t('toasts.loginToCreate'));
              return;
            }
            setShowCreateForm(!showCreateForm);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer shrink-0 self-start md:self-auto"
        >
          <Plus size={14} className={showCreateForm ? 'rotate-45 transition-transform' : 'transition-transform'} />
          <span>{showCreateForm ? t('hero.cancel') : t('hero.create')}</span>
        </button>
      </div>

      {/* Create Community Form */}
      {showCreateForm && (
        <form 
          onSubmit={createCommunity}
          className="bg-surface-raised border border-line rounded-lg p-5 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-fg font-heading">{t('form.title')}</h2>
            <p className="text-xs text-fg-4">{t('form.subtitle')}</p>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="community-name" className="text-xs font-semibold text-fg-3">{t('form.nameLabel')}</label>
              <input 
                id="community-name"
                type="text" 
                placeholder={t('form.namePlaceholder')} 
                value={newCommunity.name}
                onChange={(e) => setNewCommunity({...newCommunity, name: e.target.value})}
                required
                className="w-full p-2.5 rounded-md border border-line bg-surface-hover text-fg text-xs outline-none focus:border-indigo-400 light:focus:border-indigo-700"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="community-icon" className="text-xs font-semibold text-fg-3">{t('form.iconLabel')}</label>
              <select 
                id="community-icon"
                className="w-full p-2.5 rounded-md border border-line bg-surface-hover text-fg text-xs outline-none focus:border-indigo-400 light:focus:border-indigo-700 cursor-pointer"
                value={newCommunity.icon}
                onChange={(e) => setNewCommunity({...newCommunity, icon: e.target.value})}
              >
                <option value="users">{t('form.icons.users')}</option>
                <option value="message">{t('form.icons.message')}</option>
                <option value="handshake">{t('form.icons.handshake')}</option>
                <option value="cpu">{t('form.icons.cpu')}</option>
                <option value="code">{t('form.icons.code')}</option>
                <option value="smile">{t('form.icons.smile')}</option>
                <option value="scale">{t('form.icons.scale')}</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="community-desc" className="text-xs font-semibold text-fg-3">{t('form.descLabel')}</label>
            <textarea 
              id="community-desc"
              placeholder={t('form.descPlaceholder')} 
              value={newCommunity.description}
              onChange={(e) => setNewCommunity({...newCommunity, description: e.target.value})}
              required
              className="w-full p-2.5 rounded-md border border-line bg-surface-hover text-fg text-xs outline-none focus:border-indigo-400 light:focus:border-indigo-700 min-h-[80px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button 
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium text-fg-4 hover:text-fg transition-colors cursor-pointer"
            >
              {t('form.cancel')}
            </button>
            <button 
              type="submit" 
              disabled={creating}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {creating ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              <span>{creating ? t('form.creating') : t('form.submit')}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1">
            {FOCUS_GROUP_META.map((group) => (
              <button
                key={group.id}
                onClick={() => setSelectedGroup(group.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  selectedGroup === group.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-surface-raised text-fg-3 border border-line hover:bg-surface-hover hover:text-fg'
                }`}
              >
                <span>{group.icon}</span>
                <span>{t(`groups.${group.id}.label`)}</span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-4" size={14} />
            <input 
              type="text" 
              placeholder={t('list.searchPlaceholder')} 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-1.5 rounded-md border border-line bg-surface-raised text-xs text-fg placeholder-fg-4 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700"
            />
          </div>
        </div>

        <p className="text-xs text-fg-4">
          {t(`groups.${selectedGroup}.desc`)}
        </p>
      </div>

      {/* Communities Grid */}
      {loading ? (
        <div className="py-12 text-center text-xs text-fg-4">
          {t('list.loading')}
        </div>
      ) : filteredAndGroupedCommunities.length === 0 ? (
        <div className="text-center py-12 px-6 bg-surface-raised rounded-lg border border-dashed border-line max-w-md mx-auto space-y-2">
          <Users className="mx-auto text-fg-5" size={32} />
          <h3 className="text-sm font-bold text-fg">{t('list.emptyTitle')}</h3>
          <p className="text-xs text-fg-4">
            {t('list.emptyDescription')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAndGroupedCommunities.map((community) => {
            const meta = getMeta(community.slug);
            const isJoined = joinedList.includes(community.id);

            return (
              <div 
                key={community.id}
                className="flex flex-col justify-between bg-surface-raised border border-line hover:border-indigo-500/50 rounded-lg p-5 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-surface-hover border border-line rounded-md text-indigo-400 light:text-indigo-700">
                        {getIcon(community.icon || 'users')}
                      </div>
                      <div>
                        {meta.featured && (
                          <span className="text-[10px] font-mono text-amber-400 light:text-amber-800 uppercase font-semibold">
                            {t('list.featured')}
                          </span>
                        )}
                        <h3 className="text-sm font-bold text-fg hover:text-indigo-400 light:hover:text-indigo-700 transition-colors font-heading">
                          <Link href={`/communities/${community.slug || community.id}`}>
                            {community.name}
                          </Link>
                        </h3>
                      </div>
                    </div>

                    <button
                      onClick={() => setActiveRulesCommunity(community)}
                      className="p-1.5 text-fg-4 hover:text-fg rounded transition-colors cursor-pointer"
                      title={t('list.rulesTitle')}
                    >
                      <Info size={14} />
                    </button>
                  </div>

                  <p className="text-xs text-fg-3 leading-relaxed line-clamp-2 font-normal">
                    {community.description || t('list.noDescription')}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: meta.tagCount }, (_, i) => (
                      <span 
                        key={i} 
                        className="px-2 py-0.5 rounded text-[10px] font-mono bg-surface-hover text-fg-3 border border-line"
                      >
                        {t(`items.${meta.key}.tag${i + 1}`)}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 pt-1 text-[11px] text-fg-4 font-mono">
                    <div className="flex items-center gap-1">
                      <MessageSquare size={12} />
                      <span>{t('list.topics', { count: (community as any).topic_count || 0 })}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users size={12} />
                      <span>{t('list.members', { count: community.member_count || 0 })}</span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-4 border-t border-line mt-4 flex items-center justify-between gap-2">
                  <button
                    onClick={(e) => toggleJoin(community.id, community.name, e)}
                    className={`flex items-center gap-1.5 h-7 px-2.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                      isJoined 
                        ? 'bg-emerald-950/60 light:bg-emerald-50/60 text-emerald-300 light:text-emerald-700 border border-emerald-800'
                        : 'bg-surface-hover text-fg-2 hover:bg-line border border-line'
                    }`}
                  >
                    {isJoined ? (
                      <>
                        <Check size={12} /> {t('list.joined')}
                      </>
                    ) : (
                      <>
                        <Plus size={12} /> {t('list.join')}
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-2">
                    <Link 
                      href={`/discussions/new?kategori=${community.slug}`}
                      className="text-xs text-fg-4 hover:text-fg transition-colors"
                    >
                      {t('list.newTopic')}
                    </Link>
                    <Link 
                      href={`/communities/${community.slug || community.id}`}
                      className="flex items-center gap-0.5 text-xs font-semibold text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700"
                    >
                      <span>{t('list.view')}</span>
                      <ChevronRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rules Modal */}
      {activeRulesCommunity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-surface-raised border border-line rounded-lg max-w-lg w-full p-6 space-y-4 text-fg shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-sm font-bold text-fg flex items-center gap-2 font-heading">
                <Shield size={16} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('modal.title', { name: activeRulesCommunity.name })}</span>
              </h2>
              <button 
                onClick={() => setActiveRulesCommunity(null)}
                className="text-fg-4 hover:text-fg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2 text-xs text-fg-3">
              {(() => {
                const rulesMeta = getMeta(activeRulesCommunity.slug);
                return Array.from({ length: rulesMeta.ruleCount }, (_, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-indigo-400 light:text-indigo-700 text-[11px] shrink-0">{idx + 1}.</span>
                    <p className="leading-relaxed">{t(`items.${rulesMeta.key}.rule${idx + 1}`)}</p>
                  </div>
                ));
              })()}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setActiveRulesCommunity(null)}
                className="px-4 py-1.5 rounded-md bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-colors cursor-pointer"
              >
                {t('modal.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
