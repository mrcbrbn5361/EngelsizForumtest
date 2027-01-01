'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Accessibility, ArrowRight, BookOpen, Calculator, Car, ChevronDown, CircleHelp, Code2, FolderOpen, HeartHandshake, Lock, MessageSquare, Pin, Plus, Search, ShieldCheck, CheckCircle2, RefreshCw } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { accountProfileForView } from '@/lib/account-profile-view';
import { UserAvatar } from '@/components/ui/user-avatar';
import PersonalFeed from '@/components/personal-feed/feed';
import { categoryLabel } from '@/lib/category-labels';

export type DirectoryCategory = {id:string;name:string;slug:string;description:string|null;parent_id:string|null;topic_count?:number|null;is_private?:boolean|null};
export type HomeTopic = {id:string;title:string;category_id:string;created_at:string;comments_count:number;views_count:number;is_pinned?:boolean;is_locked?:boolean;is_solved?:boolean;
  author?:{id?:string;username?:string;avatar_url?:string|null;full_name?:string|null}|null;
  category?:{id:string;name:string;slug:string;is_private?:boolean|null}|null};
export interface ForumStats { totalTopics: number | null; totalComments: number | null; totalMembers: number | null; onlineCount: number | null; }
type FeedFilter = 'all' | 'unanswered' | 'solved' | 'pinned';

const copy = {
  tr: {
    eyebrow: 'Bağımsız · Erişilebilir · Topluluk', title: 'EngelsizForum', subtitle: 'Engelli bireyler, aileler ve destekçiler için soru sorabileceğin, deneyimlerden öğrenebileceğin ve güvenilir kaynaklara ulaşabileceğin bir forum.',
    search: 'Forumda bir konu veya soru ara', searchBtn: 'Ara', newTopic: 'Soru sor', hello: 'Merhaba', read: 'Üye olmadan okuyabilir, ücretsiz katılabilirsin.', join: 'Topluluğa katıl', account: 'Profilim', browse: 'İhtiyacına göre keşfet',
    tools: 'Haklar ve hesaplamalar', toolsDesc: 'Balthazard, ÖTV, aylıklar ve diğer araçlar.', peer: 'Topluluklar', peerDesc: 'Deneyim paylaşımı ve dayanışma.', guide: 'Yardım ve rehber', guideDesc: 'Forum kullanımı ve erişilebilirlik.', build: 'Geliştirici merkezi', buildDesc: 'API, OAuth, WebMCP ve widget.',
    latest: 'Güncel tartışmalar', latestDesc: 'Güncel soruları takip et, yanıt bekleyenlere destek ol.', allTopics: 'Tüm tartışmalar', all: 'Tümü', unanswered: 'Yanıt bekleyen', solved: 'Çözülen', pinned: 'Sabitlenen', filtering: 'Son yüklenen konularda ara', topic: 'Konu', replies: 'Yanıt', views: 'Görüntülenme', empty: 'Bu filtrede henüz konu yok.', tryAnother: 'Tüm forumu ara veya başka filtre seç.', loading: 'Topluluk verileri yükleniyor…', error: 'Topluluk verileri şu anda yüklenemedi.', retry: 'Tekrar dene', anonymous: 'Topluluk üyesi',
    directory: 'Forum kategorileri', directoryDesc: 'Sana uygun başlığı seç ve konuşmalara katıl.', sections: 'alt kategori', section: 'alt kategori', expandCategory: 'Alt kategorileri aç', collapseCategory: 'Alt kategorileri kapat', noCategories: 'Kategori verileri henüz görüntülenemiyor.', expand: 'Tümünü aç', collapse: 'Tümünü kapat', topics: 'Konu', posts: 'Yorum', members: 'Üye', online: 'Çevrimiçi', communityStats: 'Topluluk istatistikleri', statsUnavailable: 'Bazı istatistikler şu anda alınamıyor. Görünen değerler son alınabilen bilgilerdir.', statsReady: 'Son alınan istatistikler.', unknownCount: 'Alınamadı', safety: 'Güvenli ve saygılı bir alan', safetyDesc: 'Kişisel sağlık ve kimlik bilgilerini paylaşmadan deneyimlerini aktar. Forum yanıtları profesyonel veya resmi kararların yerine geçmez.', preferences: 'Erişilebilirlik ayarları', rules: 'Topluluk kuralları', privacy: 'Gizlilik', language: 'Arayüz dili', original: 'Üye içerikleri özgün dillerinde gösterilir.', balthazard: 'Engellilik oranı hesaplama (Balthazard)', otv: 'ÖTV araç hesaplama', report: 'Hesaplamalar ön bilgilendirme amaçlıdır.', help: 'Yardım merkezi', developer: 'Geliştirici araçları', pinnedLabel: 'Sabit', solvedLabel: 'Çözüldü', lockedLabel: 'Kilitli'
  },
  en: {
    eyebrow: 'Independent · Accessible · Community', title: 'EngelsizForum', subtitle: 'A forum for disabled people, families and supporters to ask questions, learn from each other and discover useful resources.',
    search: 'Search for a topic or question', searchBtn: 'Search', newTopic: 'Ask a question', hello: 'Welcome', read: 'Read without an account or join for free.', join: 'Join the community', account: 'My profile', browse: 'Explore by need',
    tools: 'Rights and calculators', toolsDesc: 'Balthazard, SCT, allowances and more.', peer: 'Communities', peerDesc: 'Share experiences and find mutual support.', guide: 'Help and guides', guideDesc: 'Using the forum and accessibility.', build: 'Developer centre', buildDesc: 'API, OAuth, WebMCP and widgets.',
    latest: 'Recent discussions', latestDesc: 'Follow new questions and help people waiting for answers.', allTopics: 'All discussions', all: 'All', unanswered: 'Unanswered', solved: 'Solved', pinned: 'Pinned', filtering: 'Filter recent discussions', topic: 'Topic', replies: 'Replies', views: 'Views', empty: 'No discussions match this filter yet.', tryAnother: 'Search the full forum or choose another filter.', loading: 'Loading community data…', error: 'Community data is currently unavailable.', retry: 'Try again', anonymous: 'Community member',
    directory: 'Forum categories', directoryDesc: 'Find the right section and join the conversation.', sections: 'subcategories', section: 'subcategory', expandCategory: 'Expand subcategories', collapseCategory: 'Collapse subcategories', noCategories: 'Category data is not available yet.', expand: 'Expand all', collapse: 'Collapse all', topics: 'Topics', posts: 'Comments', members: 'Members', online: 'Online', communityStats: 'Community statistics', statsUnavailable: 'Some statistics are temporarily unavailable. Visible values are the most recently available.', statsReady: 'Most recently loaded statistics.', unknownCount: 'Unavailable', safety: 'A respectful, safer space', safetyDesc: 'Share experiences without disclosing personal health or identity details. Forum responses do not replace professional advice or official decisions.', preferences: 'Accessibility settings', rules: 'Community rules', privacy: 'Privacy', language: 'Interface language', original: 'Member content is shown in its original language.', balthazard: 'Balthazard disability calculator', otv: 'Vehicle SCT calculator', report: 'Calculators are for preliminary information.', help: 'Help centre', developer: 'Developer tools', pinnedLabel: 'Pinned', solvedLabel: 'Solved', lockedLabel: 'Locked'
  }
} as const;

interface Props { initialTopics: HomeTopic[]; initialCategories: DirectoryCategory[]; stats: ForumStats | null; topicLoading: boolean; categoryLoading: boolean; statsLoading:boolean; topicError: boolean; categoryError: boolean; statsError:boolean; onRetry: () => void; recentQuery:string;onRecentQueryChange:(q:string)=>void;filteredTopics:HomeTopic[];recentFilterLoading:boolean;recentFilterError:boolean; }

export function ForumIndexClient({ initialTopics, initialCategories, stats, topicLoading, categoryLoading, statsLoading, topicError, categoryError, statsError, onRetry, recentQuery:query,onRecentQueryChange,filteredTopics,recentFilterLoading,recentFilterError }: Props) {
  const locale = useLocale();
  const l = copy[locale === 'en' ? 'en' : 'tr'];
  const { user, profile: sessionProfile, loading } = useAuth();
  const profile=accountProfileForView(user?.id,sessionProfile,loading);
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const df = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }), [locale]);
  const publicIds = new Set(initialCategories.map(c => c.id));
  const roots = initialCategories.filter(c => !c.parent_id || !publicIds.has(c.parent_id)).sort((a,b)=>Number(initialCategories.some(c=>c.parent_id===b.id))-Number(initialCategories.some(c=>c.parent_id===a.id)));
  const children = (id: string) => initialCategories.filter(c => c.parent_id === id);
  const expandableRoots = roots.filter(root => children(root.id).length > 0);
  const feeds = useMemo(() => {
    return (query.trim()?filteredTopics:initialTopics).filter(topic => {
      if (filter === 'unanswered') return !(topic.comments_count > 0);
      if (filter === 'solved') return !!topic.is_solved;
      if (filter === 'pinned') return !!topic.is_pinned;
      return true;
    });
  }, [initialTopics, filteredTopics, query, filter]);
  const formatDate = (value: string) => Number.isNaN(Date.parse(value)) ? '' : df.format(new Date(value));

  const paths = [
    { href: '/hesaplama', label: l.tools, desc: l.toolsDesc, Icon: Calculator },
    { href: '/communities', label: l.peer, desc: l.peerDesc, Icon: HeartHandshake },
    { href: '/help', label: l.guide, desc: l.guideDesc, Icon: BookOpen },
    { href: '/developers', label: l.build, desc: l.buildDesc, Icon: Code2 },
  ];
  const filters: { id: FeedFilter; label: string }[] = [{id:'all',label:l.all},{id:'unanswered',label:l.unanswered},{id:'solved',label:l.solved},{id:'pinned',label:l.pinned}];
  const validCount=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
  const statCards = [[l.topics, stats?.totalTopics], [l.posts, stats?.totalComments], [l.members, stats?.totalMembers], [l.online, stats?.onlineCount]] as const;
  const statsIncomplete=statsError||statCards.some(([,value])=>!validCount(value));
  const allDiscussionsUrl='/discussions?'+new URLSearchParams({q:query.trim(),filter}).toString();
  return (
    <div className="ef-community space-y-8">
      <section className="ef-forum-intro" aria-labelledby="forum-home-heading">
        <div className="ef-forum-intro-main">
          <div><h1 id="forum-home-heading">{l.title}</h1><p>{l.subtitle}</p></div>
          <div className="ef-forum-intro-actions">
            <Link href="/discussions/new" className="ef-primary"><Plus size={19} aria-hidden="true" />{l.newTopic}</Link>
            <Link href={user ? '/profile' : '/register'} className="ef-secondary">{user ? l.account : l.join}</Link>
          </div>
        </div>
        <div className="ef-forum-intro-search">
          <form action="/search" className="ef-search" role="search" aria-label={l.search}>
            <Search size={20} aria-hidden="true" />
            <input name="q" type="search" aria-label={l.search} placeholder={l.search} required />
            <button className="ef-primary" type="submit">{l.searchBtn}</button>
          </form>
          <p className="ef-subtle">{profile ? l.hello+', '+(profile.full_name || profile.username || '') : user ? l.hello : l.read}</p>
        </div>
        <nav className="ef-forum-shortcuts" aria-label={l.browse}>
          <Link href="/discussions">{l.allTopics}</Link>
          <Link href="/hesaplama/balthazard">{l.balthazard}</Link>
          <Link href="/hesaplama">{l.tools}</Link>
          <Link href="/communities">{l.peer}</Link>
          <Link href="/help">{l.guide}</Link>
          <Link href="/developers">{l.build}</Link>
        </nav>
      </section>

      <div className="ef-forum-layout">
        <div className="min-w-0 space-y-8">
          {user&&profile&&<PersonalFeed key={user.id} accountId={user.id} topics={initialTopics} categories={initialCategories} loading={topicLoading||categoryLoading} error={topicError||categoryError}/>}
          <section className="ef-panel" aria-labelledby="latest-discussions">
            <div className="ef-panel-heading"><div><h2 id="latest-discussions">{l.latest}</h2><p>{l.latestDesc}</p><p className="ef-subtle">{l.original}</p></div><Link className="ef-text-link" href={allDiscussionsUrl}>{l.allTopics}<ArrowRight size={15} aria-hidden="true" /></Link></div>
            <div className="ef-filter-bar">
              <div className="ef-filters" aria-label={l.latest}>{filters.map(item => <button type="button" key={item.id} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{item.label}</button>)}</div>
              <input className="ef-field" type="search" aria-label={l.filtering} placeholder={l.filtering} maxLength={160} value={query} onChange={e=>onRecentQueryChange(e.target.value)} />
            </div>
            {(recentFilterLoading||topicLoading && !initialTopics.length) ? <div role="status" aria-label={l.loading} className="ef-thread-skeleton">{[1,2,3].map(i=><div key={i} aria-hidden="true"><span/><span/><span/></div>)}</div> : (recentFilterError||topicError && !initialTopics.length) ? <div className="ef-state" role="status"><p>{l.error}</p><button type="button" className="ef-secondary" onClick={onRetry}><RefreshCw size={16} aria-hidden="true" />{l.retry}</button></div> : !feeds.length ? <div className="ef-state" role="status"><MessageSquare size={26} aria-hidden="true" /><p><strong>{l.empty}</strong></p><p>{l.tryAnother}</p><Link href={allDiscussionsUrl} className="ef-secondary">{l.allTopics}<ArrowRight size={17}/></Link></div> : <>
              <div className="ef-feed-labels" aria-hidden="true"><span>{l.topic}</span><span>{l.replies}</span><span>{l.views}</span></div>
              <ul className="ef-feed">
                {feeds.map(topic => <li key={topic.id} className="ef-topic-row">
                  <div className="ef-topic-title">
                    <UserAvatar src={topic.author?.avatar_url} username={topic.author?.username} name={topic.author?.full_name} size="sm" />
                    <div className="min-w-0"><div className="ef-topic-flags">
                      {topic.is_pinned && <span><Pin size={12} aria-hidden="true" />{l.pinnedLabel}</span>}
                      {topic.is_solved && <span><CheckCircle2 size={13} aria-hidden="true" />{l.solvedLabel}</span>}
                      {topic.is_locked && <span><Lock size={12} aria-hidden="true" />{l.lockedLabel}</span>}
                    </div>
                    <Link href={`/discussions/${topic.id}`} className="ef-topic-link">{topic.title}</Link>
                    <div className="ef-topic-meta">{topic.category?.slug ? <Link href={`/category/${topic.category.slug}`}>{categoryLabel(topic.category,locale).name}</Link> : null}<span>{topic.author?.username || l.anonymous}</span><time dateTime={topic.created_at}>{formatDate(topic.created_at)}</time></div></div>
                  </div>
                  <span className="ef-topic-count"><span className="sr-only">{l.replies} {nf.format(topic.comments_count ?? 0)}</span><span aria-hidden="true"><span className="ef-mobile-stat">{l.replies} </span>{nf.format(topic.comments_count ?? 0)}</span></span>
                  <span className="ef-topic-count"><span className="sr-only">{l.views} {nf.format(topic.views_count ?? 0)}</span><span aria-hidden="true"><span className="ef-mobile-stat">{l.views} </span>{nf.format(topic.views_count ?? 0)}</span></span>
                </li>)}
              </ul>
            </>}
          </section>

          <section className="ef-panel" aria-labelledby="directory-heading">
            <div className="ef-panel-heading"><div><h2 id="directory-heading">{l.directory}</h2><p>{l.directoryDesc}</p></div><div className="ef-directory-tools"><button type="button" disabled={!expandableRoots.length} onClick={() => setCollapsed({})}>{l.expand}</button><button type="button" disabled={!expandableRoots.length} onClick={() => setCollapsed(Object.fromEntries(expandableRoots.map(c => [c.id,true])))}>{l.collapse}</button></div></div>
            {categoryLoading && !roots.length ? <div role="status" aria-label={l.loading} className="ef-thread-skeleton">{[1,2,3].map(i=><div key={i} aria-hidden="true"><span/><span/><span/></div>)}</div> : categoryError && !roots.length ? <div className="ef-state" role="alert"><p>{l.noCategories}</p><button className="ef-secondary" type="button" onClick={onRetry}>{l.retry}</button></div> : !roots.length ? <p className="ef-state">{l.noCategories}</p> : <div className="ef-directory">
              {roots.map(root => {
                const nested = children(root.id);
                const categoryName = categoryLabel(root,locale).name;
                const subcategoryCount = nf.format(nested.length) + ' ' + (nested.length === 1 ? l.section : l.sections);
                return <section key={root.id} className="ef-category" aria-labelledby={`category-heading-${root.id}`}>
                  <div className="ef-category-header"><h3 id={`category-heading-${root.id}`}><Link href={`/category/${root.slug}`}><FolderOpen size={20} aria-hidden="true" />{categoryName}</Link></h3>{nested.length>0 && <button type="button" aria-label={categoryName + ': ' + (collapsed[root.id] ? l.expandCategory : l.collapseCategory) + ' (' + subcategoryCount + ')'} aria-expanded={!collapsed[root.id]} aria-controls={`category-${root.id}`} onClick={() => setCollapsed(prev => ({...prev,[root.id]:!prev[root.id]}))}><span>{subcategoryCount}</span><ChevronDown size={18} className={collapsed[root.id] ? '-rotate-90' : ''} aria-hidden="true" /></button>}</div>
                  <div id={`category-${root.id}`} hidden={!!collapsed[root.id] || !nested.length}>
                    {nested.map(c => <Link key={c.id} href={`/category/${c.slug}`} className="ef-category-row"><span><strong>{categoryLabel(c,locale).name}</strong>{categoryLabel(c,locale).description && <span>{categoryLabel(c,locale).description}</span>}</span><span className="ef-category-row-meta">{typeof c.topic_count==='number'&&<small>{nf.format(c.topic_count)} {l.topics}</small>}<ArrowRight size={18} aria-hidden="true" /></span></Link>)}
                  </div>
                  {!nested.length && categoryLabel(root,locale).description && <p className="ef-category-description">{categoryLabel(root,locale).description}</p>}
                </section>;
              })}
            </div>}
          </section>
        </div>

        <aside className="space-y-5 min-w-0" aria-label={l.browse}>
          <section className="ef-panel ef-sidebar ef-forum-stats" aria-labelledby="forum-stats-heading"><h2 id="forum-stats-heading">{l.communityStats}</h2><dl className="ef-stat-grid">
            {statCards.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{validCount(value)?nf.format(value):<><span aria-hidden="true">—</span><span className="sr-only">{statsLoading?l.loading:l.unknownCount}</span></>}</dd></div>)}
          </dl><p className="ef-subtle" role="status">{statsLoading?l.loading:statsIncomplete?l.statsUnavailable:l.statsReady}</p>{!statsLoading&&statsIncomplete&&<button type="button" className="ef-secondary w-full" onClick={onRetry}>{l.retry}</button>}</section>
          <section aria-labelledby="explore-heading">
        <h2 id="explore-heading" className="ef-section-heading">{l.browse}</h2>
        <div className="ef-path-grid">
          {paths.map(({href,label,desc,Icon}) => <Link key={href} href={href} className="ef-path"><span className="ef-path-icon"><Icon size={22} aria-hidden="true" /></span><span><strong>{label}</strong><span>{desc}</span></span><ArrowRight size={18} aria-hidden="true" className="ef-path-arrow" /></Link>)}
        </div>
      </section>

          <section className="ef-panel ef-sidebar"><h2><ShieldCheck size={22} aria-hidden="true" />{l.safety}</h2><p>{l.safetyDesc}</p><Link className="ef-text-link" href="/terms">{l.rules}<ArrowRight size={15} aria-hidden="true" /></Link><Link className="ef-text-link" href="/privacy">{l.privacy}<ArrowRight size={15} aria-hidden="true" /></Link></section>
          <section className="ef-panel ef-sidebar"><h2><Calculator size={22} aria-hidden="true" />{l.tools}</h2><Link className="ef-sidebar-link" href="/hesaplama/balthazard"><Calculator size={18} aria-hidden="true" />{l.balthazard}<ArrowRight size={16} aria-hidden="true" /></Link><Link className="ef-sidebar-link" href="/hesaplama/otv"><Car size={18} aria-hidden="true" />{l.otv}<ArrowRight size={16} aria-hidden="true" /></Link><Link className="ef-text-link" href="/hesaplama">{l.tools}<ArrowRight size={15} aria-hidden="true" /></Link><p>{l.report}</p></section>
          <section className="ef-panel ef-sidebar"><h2><Accessibility size={22} aria-hidden="true" />{l.preferences}</h2><Link className="ef-sidebar-link" href="/accessibility-settings"><Accessibility size={18} aria-hidden="true" />{l.preferences}<ArrowRight size={16} aria-hidden="true" /></Link><Link className="ef-sidebar-link" href="/help"><CircleHelp size={18} aria-hidden="true" />{l.help}<ArrowRight size={16} aria-hidden="true" /></Link><Link className="ef-sidebar-link" href="/developers"><Code2 size={18} aria-hidden="true" />{l.developer}<ArrowRight size={16} aria-hidden="true" /></Link></section>
        </aside>
      </div>
    </div>
  );
}
