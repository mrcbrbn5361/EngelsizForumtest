'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, Search, ChevronRight, MessageSquare, Plus,
  Scale, CreditCard, PiggyBank, Award, FileText, HeartPulse, Activity, Eye, 
  Volume2, MapPin, GraduationCap, Calendar, AlertTriangle, FolderTree, Pin,
  TrendingUp, CheckCircle2, Send, Loader2, Stethoscope, BookOpen, Briefcase, 
  Cpu, Code, Smile, Shield, Settings, Megaphone, Car, ArrowUpRight
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/components/providers/auth-provider';
import { Topic, Category } from '@/types/database';
import { cn, formatCompactNumber } from '@/lib/utils';
import { isUserOnline } from '@/lib/presence';
import { useIntlLocale } from '@/hooks/use-locale-format';
import trHomeForum from '@/messages/tr/homeForum.json';
import { UserAvatar } from '@/components/ui/user-avatar';
import { UserRoleBadge } from '@/components/ui/user-badge';

interface SubforumDef {
  id: string;
  key: string;
  slug: string;
  icon: string;
}

interface SectionDef {
  id: string;
  key: string;
  icon: string;
  subforums: SubforumDef[];
}

const SECTION_DEFS: SectionDef[] = [
  {
    id: "sec-mevzuat",
    key: "mevzuat",
    icon: "Scale",
    subforums: [
      { id: "sub-otv", key: "otv", slug: "otv-muafiyeti", icon: "Car" },
      { id: "sub-emeklilik", key: "emeklilik", slug: "engelli-emeklilik", icon: "PiggyBank" },
      { id: "sub-ayliklar", key: "ayliklar", slug: "engelli-maaslari", icon: "CreditCard" },
      { id: "sub-istihdam", key: "istihdam", slug: "ekpss-ve-istihdam", icon: "Briefcase" }
    ]
  },
  {
    id: "sec-saglik",
    key: "saglik",
    icon: "HeartPulse",
    subforums: [
      { id: "sub-balthazard", key: "balthazard", slug: "balthazard-ve-saglik-raporu", icon: "Calculator" },
      { id: "sub-cozger", key: "cozger", slug: "cozger-rehberi", icon: "Stethoscope" },
      { id: "sub-medikal", key: "medikal", slug: "medikal-cihazlar", icon: "Activity" }
    ]
  },
  {
    id: "sec-teknoloji",
    key: "teknoloji",
    icon: "Cpu",
    subforums: [
      { id: "sub-ekran-okuyucu", key: "ekranOkuyucu", slug: "ekran-okuyucular", icon: "Volume2" },
      { id: "sub-web-a11y", key: "webA11y", slug: "web-a11y-yazilim", icon: "Code" }
    ]
  },
  {
    id: "sec-sosyal",
    key: "sosyal",
    icon: "Users",
    subforums: [
      { id: "sub-ortopedik", key: "ortopedik", slug: "ortopedik-dayanisma", icon: "MapPin" },
      { id: "sub-gorme-isitme", key: "gormeIsitme", slug: "gorme-ve-isitme", icon: "Eye" },
      { id: "sub-norocesitlilik", key: "norocesitlilik", slug: "norocesitlilik", icon: "Smile" }
    ]
  }
];

const FEED_TAB_IDS = ['all', 'pinned', 'solved', 'popular'] as const;

interface ForumIndexClientProps {
  initialTopics: Topic[];
  initialCategories: Category[];
  stats?: {
    totalTopics: number;
    totalComments: number;
    totalMembers: number;
    newestMember: string;
    todayTopics: number;
    todayComments: number;
    activeMembers: any[];
    onlineCount?: number;
    topContributors: any[];
    trendingTags: any[];
  };
}

export function ForumIndexClient({ initialTopics, initialCategories, stats }: ForumIndexClientProps) {
  const { user, profile } = useAuth();
  const intlLocale = useIntlLocale();
  const tNotice = useTranslations('homeForum.notice');
  const tHero = useTranslations('homeForum.hero');
  const tStats = useTranslations('homeForum.stats');
  const tShortcuts = useTranslations('homeForum.shortcuts');
  const tSections = useTranslations('homeForum.sections');
  const tSubforums = useTranslations('homeForum.subforums');
  const tForum = useTranslations('homeForum.forum');
  const tFeed = useTranslations('homeForum.feed');
  const tSidebar = useTranslations('homeForum.sidebar');
  const tCalc = useTranslations('homeForum.calculator');
  const tProfile = useTranslations('homeForum.profile');
  const tOnline = useTranslations('homeForum.online');
  const tAssistant = useTranslations('homeForum.assistant');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'solved' | 'popular' | 'pinned'>('all');
  const [collapsedCategories, setCollapsedCategories] = useState<{ [key: string]: boolean }>({});
  
  // Balthazard mini calculator
  const [rate1, setRate1] = useState('');
  const [rate2, setRate2] = useState('');
  const [isOver65, setIsOver65] = useState(false);
  const [miniBalthazardResult, setMiniBalthazardResult] = useState<number | null>(null);

  // AI Assistant State (the welcome message is rendered separately so it follows the active language)
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswers, setAiAnswers] = useState<{ sender: 'user' | 'ai'; text: string }[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const aiMessages: { sender: 'user' | 'ai'; text: string }[] = [
    { sender: 'ai', text: tAssistant('welcome') },
    ...aiAnswers
  ];

  const [onlineMembers, setOnlineMembers] = useState<{ id: string; username: string; name: string; avatar: string; isOnline: boolean; role: string; }[]>([]);

  useEffect(() => {
    if (stats?.activeMembers && Array.isArray(stats.activeMembers)) {
      const formatted = stats.activeMembers
        .filter((m: any) => m && typeof m === 'object' && m.id && isUserOnline(m.last_seen_at))
        .map((m: any) => ({
          id: m.id,
          username: m.username,
          name: m.full_name || m.username,
          avatar: m.avatar_url || null,
          isOnline: isUserOnline(m.last_seen_at),
          role: m.role || 'user'
        }));
      setOnlineMembers(formatted);
    }
  }, [stats]);

  const toggleCategory = (catId: string) => {
    setCollapsedCategories(prev => ({ ...prev, [catId]: !prev[catId] }));
  };

  const calculateMiniBalthazard = (e: React.FormEvent) => {
    e.preventDefault();
    const r1 = parseFloat(rate1);
    const r2 = parseFloat(rate2);
    if (isNaN(r1) || isNaN(r2)) return;
    const maxR = Math.max(r1, r2);
    const minR = Math.min(r1, r2);
    let combined = maxR + (minR * (100 - maxR)) / 100;
    if (isOver65) combined = combined + 10;
    setMiniBalthazardResult(Math.min(100, Math.round(combined)));
  };

  const getSubforumIcon = (iconName?: string | null) => {
    const iconClass = "w-4 h-4 text-zinc-400";
    switch (iconName?.toLowerCase()) {
      case 'stethoscope': return <Stethoscope className={iconClass} />;
      case 'bookopen':
      case 'book-open': return <BookOpen className={iconClass} />;
      case 'briefcase': return <Briefcase className={iconClass} />;
      case 'cpu': return <Cpu className={iconClass} />;
      case 'code': return <Code className={iconClass} />;
      case 'smile': return <Smile className={iconClass} />;
      case 'shield': return <Shield className={iconClass} />;
      case 'settings': return <Settings className={iconClass} />;
      case 'megaphone': return <Megaphone className={iconClass} />;
      case 'car': return <Car className={iconClass} />;
      case 'scale': return <Scale className={iconClass} />;
      case 'creditcard':
      case 'credit-card': return <CreditCard className={iconClass} />;
      case 'piggybank':
      case 'piggy-bank': return <PiggyBank className={iconClass} />;
      case 'award': return <Award className={iconClass} />;
      case 'filetext':
      case 'file-text': return <FileText className={iconClass} />;
      case 'heartpulse':
      case 'heart-pulse': return <HeartPulse className={iconClass} />;
      case 'activity': return <Activity className={iconClass} />;
      case 'eye': return <Eye className={iconClass} />;
      case 'volume2':
      case 'volume-2': return <Volume2 className={iconClass} />;
      case 'mappin':
      case 'map-pin': return <MapPin className={iconClass} />;
      case 'graduationcap':
      case 'graduation-cap': return <GraduationCap className={iconClass} />;
      case 'calendar': return <Calendar className={iconClass} />;
      case 'alerttriangle':
      case 'alert-triangle': return <AlertTriangle className={iconClass} />;
      default: return <FolderTree className={iconClass} />;
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(intlLocale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
  };

  const getDynamicForumSections = () => {
    const emptyLastPost = { title: tForum('noTopicsYet'), author: tForum('defaultAuthor'), date: "" };
    const sections: {
      id: string;
      name: string;
      description: string;
      icon: string;
      subforums: { id: string; name: string; matchName: string; slug: string; desc: string; icon: string; topics: number; replies: number; lastPost: { title: string; author: string; date: string } }[];
    }[] = SECTION_DEFS.map(section => ({
      id: section.id,
      name: tSections(`${section.key}.name`),
      description: tSections(`${section.key}.description`),
      icon: section.icon,
      subforums: section.subforums.map(sub => ({
        id: sub.id,
        name: tSubforums(`${sub.key}.name`),
        matchName: trHomeForum.subforums[sub.key as keyof typeof trHomeForum.subforums].name,
        slug: sub.slug,
        desc: tSubforums(`${sub.key}.desc`),
        icon: sub.icon,
        topics: 0,
        replies: 0,
        lastPost: { ...emptyLastPost }
      }))
    }));

    // Map DB categories that didn't fit into subforums above
    const matchedSlugs = new Set(sections.flatMap(s => s.subforums.map(sub => sub.slug)));
    const extraSubforums: (typeof sections)[number]['subforums'] = [];

    if (initialCategories && initialCategories.length > 0) {
      initialCategories.forEach(cat => {
        if (!matchedSlugs.has(cat.slug)) {
          extraSubforums.push({
            id: cat.id,
            name: cat.name,
            matchName: cat.name,
            slug: cat.slug,
            desc: cat.description || tForum('fallbackDescription'),
            icon: cat.icon || "FolderTree",
            topics: 0,
            replies: 0,
            lastPost: { ...emptyLastPost }
          });
        }
      });
    }

    if (extraSubforums.length > 0) {
      sections.push({
        id: "sec-other",
        name: tSections('other.name'),
        description: tSections('other.description'),
        icon: "FolderTree",
        subforums: extraSubforums
      });
    }

    // Compute real Supabase topics if present
    if (initialTopics && initialTopics.length > 0) {
      sections.forEach(sec => {
        sec.subforums.forEach(sub => {
          const matched = initialTopics.filter(t => 
            t.category?.slug === sub.slug || 
            t.category_id === sub.id ||
            t.title.toLowerCase().includes(sub.slug.replace(/-/g, ' ')) ||
            (sub.matchName && t.category?.name?.toLowerCase().includes(sub.matchName.toLowerCase()))
          );
          if (matched.length > 0) {
            const latest = matched[0];
            sub.topics = matched.length;
            sub.replies = matched.reduce((acc, t) => acc + (t.comments_count || 0), 0);
            sub.lastPost = {
              title: latest.title,
              author: latest.author?.full_name || latest.author?.username || tForum('defaultAuthor'),
              date: formatDate(latest.created_at) || tForum('newDate')
            };
          }
        });
      });
    }

    return sections;
  };

  const forumSections = getDynamicForumSections();

  const filteredTopics = useMemo(() => {
    return initialTopics.filter(topic => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || topic.title.toLowerCase().includes(q) || (topic.content || '').toLowerCase().includes(q);
      if (!matchesSearch) return false;
      switch (activeTab) {
        case 'solved': return topic.is_solved === true;
        case 'pinned': return topic.is_pinned === true;
        case 'popular': return (topic.views_count || 0) >= 20 || (topic.comments_count || 0) >= 3;
        default: return true;
      }
    });
  }, [initialTopics, searchQuery, activeTab]);

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim() || aiLoading) return;
    const userMsg = aiQuestion.trim();
    
    setAiAnswers(prev => [...prev, { sender: 'user', text: userMsg }]);
    setAiQuestion('');
    setAiLoading(true);
    
    try {
      const history = aiMessages.map(ans => ({
        role: ans.sender === 'ai' ? 'model' : 'user',
        text: ans.text
      }));
      
      const response = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, history }),
      });
      
      const data = await response.json();
      if (response.ok && data.text) {
        setAiAnswers(prev => [...prev, { sender: 'ai', text: data.text }]);
      } else {
        setAiAnswers(prev => [...prev, { sender: 'ai', text:         data.error || tAssistant('noResponse') }]);
      }
    } catch {
              setAiAnswers(prev => [...prev, { sender: 'ai', text: tAssistant('connectionError') }]);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="w-full text-fg-1">
      {/* Top Legislation Notice Bar - Flat hairline divider */}
      <div className="border-b border-line pb-4 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-fg-4">
            <span className="font-mono text-[11px] text-indigo-400 light:text-indigo-700 font-semibold">
              {tNotice('badge')}
            </span>
            <span>
              {tNotice.rich('text', {
                strong: (chunks) => <strong className="text-fg-1 font-mono font-medium">{chunks}</strong>
              })}
            </span>
          </div>
          <Link 
            href="/hesaplama" 
            className="text-xs text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 transition-colors flex items-center gap-1 shrink-0 font-medium"
          >
            {tNotice('calculatorLink')} <ChevronRight size={13} />
          </Link>
        </div>
      </div>

      {/* Hero Header - Generous whitespace, typographic hierarchy, flat linear inputs */}
      <header className="py-6 sm:py-8 border-b border-line">
        <div className="max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-fg font-heading">
            {profile ? (
              <>{tHero('welcomeUser', { name: profile.full_name || profile.username })}</>
            ) : (
              <>{tHero('title')}</>
            )}
          </h1>
          <p className="mt-2.5 text-sm text-fg-3 font-normal leading-relaxed">
            {tHero('description')}
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-4 pointer-events-none" size={15} aria-hidden="true" />
              <input 
                type="search" 
                placeholder={tHero('searchPlaceholder')} 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={tHero('searchLabel')}
                className="w-full pl-9 pr-3 h-9 text-xs rounded-md border border-line bg-surface-raised text-fg-1 placeholder:text-fg-4 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 transition-colors font-sans"
              />
            </div>
            <Link 
              href="/discussions/new" 
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shrink-0"
            >
              <Plus size={14} /> {tHero('newTopic')}
            </Link>
          </div>
        </div>

        {/* Minimal Stats Strip */}
        <div className="mt-8 pt-5 border-t border-line flex flex-wrap items-center gap-x-8 gap-y-2 text-xs font-mono text-fg-4">
          <div>
            <span className="text-fg-2 font-medium">{stats?.totalTopics !== undefined ? formatCompactNumber(stats.totalTopics) : '0'}</span> {tStats('topics')}
          </div>
          <div>
            <span className="text-fg-2 font-medium">{stats?.totalComments !== undefined ? formatCompactNumber(stats.totalComments) : '0'}</span> {tStats('messages')}
          </div>
          <div>
            <span className="text-fg-2 font-medium">{stats?.totalMembers !== undefined ? formatCompactNumber(stats.totalMembers) : '0'}</span> {tStats('members')}
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400 light:text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>{tStats('online', { count: stats?.onlineCount !== undefined ? stats.onlineCount : onlineMembers.length })}</span>
          </div>
        </div>
      </header>

      {/* Main Forum Grid */}
      <div className="pt-8 sm:pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-12">
          
          {/* Quick Shortcuts */}
          <div className="flex flex-wrap items-center gap-2">
            <Link 
              href="/hesaplama"
              className="px-3 py-1.5 rounded-md border border-line hover:border-slate-700 bg-surface-raised hover:bg-surface-hover text-xs text-fg-3 hover:text-fg transition-colors flex items-center gap-1.5"
            >
              <Scale size={13} className="text-indigo-400 light:text-indigo-700"               /> {tShortcuts('balthazard')}
            </Link>
            <Link 
              href="/hesaplama"
              className="px-3 py-1.5 rounded-md border border-line hover:border-slate-700 bg-surface-raised hover:bg-surface-hover text-xs text-fg-3 hover:text-fg transition-colors flex items-center gap-1.5"
            >
              <Car size={13} className="text-emerald-400 light:text-emerald-700" /> {tShortcuts('otvLimit')}
            </Link>
            <Link 
              href="/communities"
              className="px-3 py-1.5 rounded-md border border-line hover:border-slate-700 bg-surface-raised hover:bg-surface-hover text-xs text-fg-3 hover:text-fg transition-colors flex items-center gap-1.5"
            >
              <Users size={13} className="text-amber-400 light:text-amber-800" /> {tShortcuts('diagnosisGroups')}
            </Link>
          </div>

          {/* Forum Categories & Subforums */}
          <div className="space-y-10">
            {forumSections.map((section) => {
              const isCollapsed = collapsedCategories[section.id];
              return (
                <section key={section.id} aria-labelledby={`${section.id}-heading`}>
                  {/* Category Header */}
                  <h2 id={`${section.id}-heading`}>
                    <button
                      type="button"
                      onClick={() => toggleCategory(section.id)}
                      aria-expanded={!isCollapsed}
                      aria-controls={`${section.id}-forums`}
                      className="group flex w-full min-h-10 items-center justify-between gap-2 border-b border-line py-2 text-left cursor-pointer"
                    >
                      <span className="min-w-0 [overflow-wrap:anywhere] text-xs font-semibold uppercase tracking-wider text-fg-3 group-hover:text-fg transition-colors font-heading">
                        {section.name}
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        size={14}
                        className={cn("shrink-0 text-fg-4 transition-transform duration-150", !isCollapsed && "rotate-90")}
                      />
                    </button>
                  </h2>

                  {/* Subforums Flat List */}
                  <div id={`${section.id}-forums`} hidden={isCollapsed}>
                    <div className="divide-y divide-line/70">
                      {section.subforums.map((subforum) => (
                        <div 
                          key={subforum.id} 
                          className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-surface-raised/60 transition-colors rounded-sm"
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className="mt-1 shrink-0">
                              {getSubforumIcon(subforum.icon)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <Link 
                                href={`/category/${subforum.slug}`} 
                                className="text-xs sm:text-sm font-semibold text-fg-1 hover:text-indigo-400 light:hover:text-indigo-700 transition-colors block [overflow-wrap:anywhere]"
                              >
                                {subforum.name}
                              </Link>
                              <p className="text-xs text-fg-4 mt-0.5 line-clamp-1">
                                {subforum.desc}
                              </p>
                            </div>
                          </div>

                          <div className="flex min-w-0 flex-col items-start gap-y-1 pl-7 text-xs text-fg-4 md:max-w-[55%] md:flex-row md:flex-wrap md:items-center md:justify-end md:gap-x-4 md:pl-0">
                            <div className="flex max-w-full flex-wrap gap-x-3 gap-y-1 font-mono font-medium text-fg-2 [overflow-wrap:anywhere]">
                              <span>{tForum('topicCount', { count: subforum.topics })}</span>
                              <span>{tForum('postCount', { count: subforum.replies })}</span>
                            </div>
                            <div className="max-w-full truncate md:max-w-[200px] md:text-right">
                              {subforum.topics > 0 ? (
                                <>
                                  <Link 
                                    href={`/discussions`} 
                                    className="text-fg-3 hover:text-indigo-400 light:hover:text-indigo-700 transition-colors truncate block text-xs" 
                                    title={subforum.lastPost.title}
                                  >
                                    {subforum.lastPost.title}
                                  </Link>
                                  <div className="text-[11px] text-fg-4 truncate mt-0.5">
                                    {subforum.lastPost.author} {subforum.lastPost.date && `· ${subforum.lastPost.date}`}
                                  </div>
                                </>
                              ) : (
                                <span className="text-[11px] text-fg-4 italic">{tForum('noTopicsShort')}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          {/* Recent Discussions Feed */}
          <section className="space-y-5 pt-2"           aria-label={tFeed('title')}>
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-fg-3 font-heading">
                          {tFeed('title')}
              </h2>
              
              {/* Tab Switcher */}
              <div className="flex items-center gap-4 text-xs font-medium" role="tablist">
                          {FEED_TAB_IDS.map((tabId) => ({ id: tabId, label: tFeed(`tabs.${tabId}`) })).map((tab) => (
                  <button 
                    key={tab.id} 
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id as any)} 
                    className={cn(
                      "transition-colors cursor-pointer pb-0.5",
                      activeTab === tab.id 
                        ? "text-indigo-400 light:text-indigo-700 font-semibold border-b-2 border-indigo-400 light:border-indigo-700" 
                        : "text-fg-4 hover:text-fg-2"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Flat Thread Rows */}
            <div className="divide-y divide-line/70">
              {filteredTopics.length > 0 ? (
                filteredTopics.map((topic) => (
                  <article key={topic.id} className="py-4 hover:bg-surface-raised/60 px-2 -mx-2 transition-colors rounded-sm">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px] text-fg-4 mb-1 flex-wrap">
                          {topic.is_pinned && (
                            <span className="font-mono text-amber-300 light:text-amber-800 font-medium">{tFeed('pinnedBadge')}</span>
                          )}
                          {topic.is_solved && (
                            <span className="font-mono text-emerald-400 light:text-emerald-700 font-medium">{tFeed('solvedBadge')}</span>
                          )}
                          <span className="text-fg-3 font-medium">{topic.category?.name || tFeed('generalCategory')}</span>
                          <span>·</span>
                          <time className="font-mono text-fg-4">{formatDate(topic.created_at)}</time>
                        </div>
                        <h3 className="text-sm font-semibold text-fg-1 hover:text-indigo-400 light:hover:text-indigo-700 transition-colors leading-snug">
                          <Link href={`/discussions/${topic.id}`}>{topic.title}</Link>
                        </h3>
                        {topic.content && (
                          <p className="text-xs text-fg-3 line-clamp-1 mt-1 leading-relaxed">
                            {topic.content}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-2 text-xs text-fg-4">
                          <span>{topic.author?.full_name || topic.author?.username ? `@${topic.author?.full_name || topic.author?.username}` : tFeed('deletedUser')}</span>
                        </div>
                      </div>

                      <div className="text-right font-mono text-xs text-fg-4 shrink-0 pt-1">
                        {(() => {
                          const replyCount = (topic.comments as any)?.[0]?.count || topic.comments_count || 0;
                          return (
                            <>
                              <span className="text-fg-2 font-medium">{replyCount}</span> {tFeed('replyUnit', { count: replyCount })}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <div className="py-12 text-center text-xs text-fg-4">
                  {tFeed('empty')}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Flat Sidebar Column */}
        <aside className="lg:col-span-4 space-y-8" aria-label={tSidebar('ariaLabel')}>
          
          {/* Action button */}
          <Link 
            href="/discussions/new" 
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors"
          >
            <Plus size={14} /> {tSidebar('newTopic')}
          </Link>

          {/* Quick Balthazard Form */}
          <section className="p-4 rounded-lg bg-surface-raised border border-line space-y-3"           aria-label={tCalc('ariaLabel')}>
            <div className="border-b border-line pb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 font-heading">
                          {tCalc('title')}
              </h3>
              <span className="text-[11px] font-mono text-indigo-400 light:text-indigo-700">2026</span>
            </div>
            <form onSubmit={calculateMiniBalthazard} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-fg-4 block mb-1">{tCalc('rate1')}</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="99" 
                    value={rate1} 
                    onChange={(e) => setRate1(e.target.value)} 
                    placeholder={tCalc('rate1Placeholder')} 
                    className="w-full bg-surface-hover border border-line rounded-md px-2.5 py-1.5 text-xs text-fg-1 placeholder:text-fg-4 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] text-fg-4 block mb-1">{tCalc('rate2')}</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="99" 
                    value={rate2} 
                    onChange={(e) => setRate2(e.target.value)} 
                    placeholder={tCalc('rate2Placeholder')} 
                    className="w-full bg-surface-hover border border-line rounded-md px-2.5 py-1.5 text-xs text-fg-1 placeholder:text-fg-4 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 font-mono"
                    required
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-fg-3 cursor-pointer pt-0.5">
                <input 
                  type="checkbox" 
                  checked={isOver65} 
                  onChange={(e) => setIsOver65(e.target.checked)} 
                  className="rounded border-line bg-surface-hover text-indigo-600 focus:ring-0"
                />
                <span>{tCalc('over65')}</span>
              </label>

              <button 
                type="submit" 
                className="w-full py-1.5 bg-surface-hover hover:bg-line border border-line text-fg-1 font-medium text-xs rounded-md transition-colors cursor-pointer"
              >
                {tCalc('submit')}
              </button>
            </form>

            {miniBalthazardResult !== null && (
              <div className="pt-2 text-xs">
                <div className="text-fg-3">{tCalc('finalRate')} <span className="font-mono text-indigo-400 light:text-indigo-700 font-semibold text-sm">%{miniBalthazardResult}</span></div>
                <div className="text-[11px] text-fg-4 mt-0.5">
                  {miniBalthazardResult >= 90 ? tCalc('resultHigh') : miniBalthazardResult >= 40 ? tCalc('resultMid') : tCalc('resultLow')}
                </div>
              </div>
            )}
          </section>

          {/* User Profile / Auth State */}
          <section className="p-4 rounded-lg bg-surface-raised border border-line space-y-3"           aria-label={tProfile('ariaLabel')}>
            <div className="border-b border-line pb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 font-heading">
                          {tProfile('title')}
              </h3>
            </div>
            {user ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <UserAvatar 
                    src={profile?.avatar_url}
                    username={profile?.username}
                    name={profile?.full_name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="font-medium text-fg-1 truncate">{profile?.full_name || profile?.username}</div>
                    <div className="text-[11px] text-fg-4 font-mono">{tProfile('levelXp', { level: profile?.level || 1, xp: profile?.xp || 0 })}</div>
                  </div>
                </div>
                <Link 
                  href="/profile" 
                  className="block text-xs text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 transition-colors pt-1"
                >
                  {tProfile('manage')}
                </Link>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-fg-3">
                <p>{tProfile('loginPrompt')}</p>
                <Link 
                  href="/login" 
                  className="inline-block text-xs text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 font-medium"
                >
                  {tProfile('loginLink')}
                </Link>
              </div>
            )}
          </section>

          {/* Online Members */}
          <section className="p-4 rounded-lg bg-surface-raised border border-line space-y-3"           aria-label={tOnline('ariaLabel')}>
            <div className="border-b border-line pb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 font-heading">
                          {tOnline('title')}
              </h3>
              <span className="text-[11px] font-mono text-emerald-400 light:text-emerald-700">
                          {tOnline('active', { count: stats?.onlineCount !== undefined ? stats.onlineCount : onlineMembers.length })}
              </span>
            </div>
            <div className="space-y-1.5 text-xs">
              {onlineMembers.length > 0 ? (
                onlineMembers.slice(0, 6).map(member => (
                  <div key={member.id} className="flex items-center justify-between text-fg-3 hover:text-fg">
                    <span className="truncate">@{member.username}</span>
                    <span className="text-[10px] text-fg-4 font-mono uppercase">{member.role}</span>
                  </div>
                ))
              ) : (
                <div className="text-[11px] text-fg-4 italic">{tOnline('none')}</div>
              )}
            </div>
          </section>

          {/* Quick Legal Help / AI Assistant */}
          <section className="p-4 rounded-lg bg-surface-raised border border-line space-y-3"           aria-label={tAssistant('ariaLabel')}>
            <div className="border-b border-line pb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-3 font-heading">
                          {tAssistant('title')}
              </h3>
            </div>
            <p className="text-xs text-fg-4 leading-relaxed">
                        {tAssistant('intro')}
            </p>
            <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                        {aiMessages.map((ans, idx) => (
                <div key={idx} className={cn("text-xs leading-relaxed", ans.sender === 'user' ? "text-fg-2 font-medium" : "text-fg-3")}>
                            {ans.sender === 'user' ? tAssistant('you') : tAssistant('assistant')} {ans.text}
                </div>
              ))}
            </div>
            <form onSubmit={handleAskAi} className="flex gap-2 pt-1">
              <input 
                type="text" 
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder={tAssistant('placeholder')}
                className="flex-1 bg-surface-hover border border-line rounded-md px-2.5 py-1.5 text-xs text-fg-1 placeholder:text-fg-4 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700"
              />
              <button 
                type="submit" 
                disabled={aiLoading}
                className="px-2.5 py-1.5 bg-surface-hover hover:bg-line border border-line text-fg-3 hover:text-fg rounded-md text-xs cursor-pointer disabled:opacity-50"
              >
                {aiLoading ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
              </button>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
}
