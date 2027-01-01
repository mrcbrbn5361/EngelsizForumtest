'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { openEngelsizAI } from '@/lib/assistant-ui';
import { useUiText } from '@/hooks/use-ui-text';
import { useRouter, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { 
  Search, 
  Menu, 
  LogIn, 
  Calculator,
  ShieldCheck, 
  ChevronDown, 
  LogOut, 
  User, 
  SlidersHorizontal, 
  Plus, 
  HelpCircle, 
  MessageSquare,
  Code2,
  Sparkles
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { accountProfileForView } from '@/lib/account-profile-view';
import { AccessibilityMenu } from '@/components/accessibility/accessibility-menu';
import { DisabilityQuickBar } from '@/components/accessibility/disability-quick-bar';
import { UniversalDrawerMenu } from '@/components/layout/universal-drawer-menu';
import { UserAvatar } from '@/components/ui/user-avatar';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import { useKeyboardShortcuts } from '@/lib/hotkeys';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { primaryNavigationCurrent } from '@/lib/navigation-current';

export default function ClassicNavbar() {
  const { user, profile: sessionProfile, loading } = useAuth();
  const profile=accountProfileForView(user?.id,sessionProfile,loading);
  const router = useRouter();
  const pathname = usePathname();
  const current = (href: string) => primaryNavigationCurrent(pathname, href);
  const headerRef=useRef<HTMLElement>(null);
  useEffect(()=>{
    const header=headerRef.current;
    if(!header)return;
    const root=document.documentElement;
    const measure=()=>{
      const position=getComputedStyle(header).position;
      root.style.setProperty('--ef-sticky-header-height',(position==='sticky'||position==='fixed'?Math.ceil(header.getBoundingClientRect().height):0)+'px');
    };
    measure();
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
    observer?.observe(header);window.addEventListener('resize',measure);
    return()=>{observer?.disconnect();window.removeEventListener('resize',measure);root.style.removeProperty('--ef-sticky-header-height');};
  },[]);

  const t = useTranslations('nav.navbar');
  const ui=useUiText();

  // Navigation states
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAccessibilityOpen, setIsAccessibilityOpen] = useState(false);
  const [openProfileAccount, setOpenProfileAccount] = useState<string|null>(null);
  const isProfileOpen=Boolean(!loading&&user&&openProfileAccount===user.id);
  const setIsProfileOpen=(open:boolean)=>setOpenProfileAccount(open&&!loading&&user?user.id:null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { setIsDrawerOpen(false); setIsAccessibilityOpen(false); setOpenProfileAccount(null); }, [pathname]);
  useEffect(()=>{setOpenProfileAccount(null)},[user?.id,loading]);

  const profileRef = useRef<HTMLDivElement>(null);
  useEffect(()=>{if(!isProfileOpen)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape'){setIsProfileOpen(false);profileRef.current?.querySelector('button')?.focus();}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[isProfileOpen]);

  // Global hotkeys for barrier-free access
  useKeyboardShortcuts([
    {
      key: 'm',
      alt: true,
      description: t('hotkeys.toggleMenu'),
      action: () => { setIsAccessibilityOpen(false); setIsDrawerOpen((prev) => !prev); },
    },
    {
      key: 'a',
      alt: true,
      description: t('hotkeys.toggleAccessibility'),
      action: () => { setIsDrawerOpen(false); setIsAccessibilityOpen((prev) => !prev); },
    },
    {
      key: 'h',
      alt: true,
      description: t('hotkeys.goHome'),
      action: () => { setIsAccessibilityOpen(false);setIsDrawerOpen(false);router.push('/'); },
    },
    {
      key: 'c',
      alt: true,
      description: t('hotkeys.goCalculators'),
      action: () => { setIsAccessibilityOpen(false);setIsDrawerOpen(false);router.push('/hesaplama'); },
    },
    {
      key: 'n',
      alt: true,
      description: t('hotkeys.newTopic'),
      action: () => { setIsAccessibilityOpen(false);setIsDrawerOpen(false);router.push('/discussions/new'); },
    },
  ]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }

    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setIsProfileOpen(false);
    router.refresh();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <header ref={headerRef} className="ef-global-nav w-full flex flex-col sticky top-0 z-40 bg-surface border-b border-line text-fg-1">
      
      {/* 1. Quick Disability Type Profile Selector */}
      <DisabilityQuickBar onOpen={() => { setIsDrawerOpen(false); setIsAccessibilityOpen(true); }} />

      {/* 2. Main Navigation Bar */}
      <div className="ef-navbar-main max-w-7xl mx-auto w-full px-3 sm:px-6">
        
        {/* Brand Logo & Universal Hamburger Trigger */}
        <div className="ef-nav-brand flex items-center gap-2 sm:gap-3 min-w-0">
          <button 
            type="button"
            onClick={() => { setIsAccessibilityOpen(false); setIsDrawerOpen(true); }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-line bg-surface-raised hover:bg-surface-hover text-fg-2 font-semibold text-xs transition-colors cursor-pointer" 
            aria-label={t('menuAria')}
            aria-expanded={isDrawerOpen}
            title={t('menuTitle')}
          >
            <Menu size={16} />
            <span className="hidden sm:inline">{t('menu')}</span>
          </button>

          <Link href="/" aria-label="Engelsiz Forum" className="flex items-center gap-2 group select-none">
            <div className="w-8 h-8 shrink-0 rounded-md flex items-center justify-center">
              <Image src="/favicon.png" alt="" width={32} height={32} unoptimized className="rounded-md" />
            </div>
            <div className="ef-brand-name">
              <div className="text-sm sm:text-base font-bold tracking-tight text-fg flex items-center gap-1 font-heading">
                ENGELSİZ<span className="text-indigo-400 light:text-indigo-700 font-bold">FORUM</span>
              </div>
            </div>
          </Link>
        </div>

        {/* Center Nav Links - High Contrast & Clean Navigation */}
        <nav aria-label={ui('Ana gezinme', 'Primary navigation')} className="ef-nav-links items-center gap-1 text-xs">
          <Link 
            href="/" aria-current={current('/')}
            className={cn(
              "px-2.5 py-1.5 rounded-md font-medium transition-colors",
              current('/') 
                ? "bg-surface-hover text-fg border border-line" 
                : "text-fg-3 hover:text-fg hover:bg-surface-raised"
            )}
          >
            {t('links.forum')}
          </Link>

          <Link 
            href="/discussions" aria-current={current('/discussions')}
            className={cn(
              "px-2.5 py-1.5 rounded-md font-medium transition-colors flex items-center gap-1.5",
              current('/discussions') 
                ? "bg-surface-hover text-fg border border-line" 
                : "text-fg-3 hover:text-fg hover:bg-surface-raised"
            )}
          >
            <MessageSquare size={14} className="text-indigo-400 light:text-indigo-700" />
            <span>{t('links.discussions')}</span>
          </Link>

          <Link 
            href="/hesaplama" aria-current={current('/hesaplama')}
            className={cn(
              "px-2.5 py-1.5 rounded-md font-medium transition-colors flex items-center gap-1.5",
              current('/hesaplama') 
                ? "bg-surface-hover text-fg border border-line" 
                : "text-fg-3 hover:text-fg hover:bg-surface-raised"
            )}
          >
            <Calculator size={14} className="text-emerald-400 light:text-emerald-700" />
            <span>{t('links.calculators')}</span>
          </Link>

          <Link 
            href="/about" aria-current={current('/about')} 
            className={cn(
              "hidden 2xl:block px-2.5 py-1.5 rounded-md font-medium transition-colors",
              current('/about') 
                ? "bg-surface-hover text-fg border border-line" 
                : "text-fg-3 hover:text-fg hover:bg-surface-raised"
            )}
          >
            {t('links.about')}
          </Link>

          <Link 
            href="/help" aria-current={current('/help')}
            className={cn(
              "px-2.5 py-1.5 rounded-md font-medium transition-colors flex items-center gap-1.5",
              current('/help') 
                ? "bg-surface-hover text-fg border border-line" 
                : "text-fg-3 hover:text-fg hover:bg-surface-raised"
            )}
          >
            <HelpCircle size={14} className="text-amber-400 light:text-amber-800" />
            <span>{t('links.guide')}</span>
          </Link>

          {(profile?.role === 'admin' || profile?.role === 'moderator') && (
            <Link 
              href="/admin" aria-current={current('/admin')} 
              className={cn(
                "px-2.5 py-1 rounded-md font-bold transition-colors flex items-center gap-1 text-amber-300 light:text-amber-800 border border-amber-600/60 bg-amber-950/40 light:bg-amber-50/40",
                current('/admin') && "bg-amber-900/60 light:bg-amber-100/60 text-white border-amber-400 light:border-amber-800"
              )}
            >
              <ShieldCheck size={14} />
              <span>{t('links.admin')}</span>
            </Link>
          )}
        <button type="button" onClick={openEngelsizAI} className="ef-ai-nav-trigger" aria-haspopup="dialog"><Sparkles size={16} aria-hidden="true"/>{ui('AI Asistan','AI assistant')}</button>
        </nav>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} role="search" className="ef-nav-search items-center min-w-0 relative">
          <Search size={15} className="absolute left-3 text-fg-4 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchAria')}
            className="w-full h-9 pl-9 pr-3 text-xs bg-surface-raised border border-line rounded-md text-fg-1 placeholder-fg-4 focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 transition-colors font-sans"
          />
        </form>

        {/* Right Actions */}
        <div className="ef-nav-actions flex items-center gap-1 sm:gap-2 min-w-0">
          <Link
            href="/search"
            aria-label={t('searchLink')}
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-md border border-line bg-surface-raised text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"
          >
            <Search size={16} aria-hidden="true" />
          </Link>
          {/* New Topic Button */}
          <Link 
            href="/discussions/new"
            aria-label={t('newTopic')} className="ef-nav-new hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
          >
            <Plus size={15} className="stroke-[2.5]" />
            <span>{t('newTopic')}</span>
          </Link>

          <LanguageSwitcher codeClassName="hidden sm:inline" />

          {/* Accessibility Settings Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => { setIsDrawerOpen(false); setIsAccessibilityOpen(!isAccessibilityOpen); }}
              className="h-9 px-2.5 sm:px-3 rounded-md border border-line bg-surface-raised text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium"
              aria-label={t('accessibilityAria')}
              aria-expanded={isAccessibilityOpen} aria-controls="accessibility-menu-panel"
            >
              <SlidersHorizontal size={14} className="text-indigo-400 light:text-indigo-700" />
              <span className="ef-a11y-label hidden md:inline">{t('accessibility')}</span>
            </button>
            <AccessibilityMenu 
              isOpen={isAccessibilityOpen} 
              onClose={() => setIsAccessibilityOpen(false)} 
            />
          </div>

          {/* Auth State */}
          {loading?<div role="status" aria-label={ui('Oturum kontrol ediliyor','Checking session')} className="ef-nav-account-loading min-h-11 min-w-11 flex items-center justify-center rounded-md border border-line bg-surface-raised text-fg-3"><User size={16} aria-hidden="true"/><span className="sr-only">{ui('Oturum kontrol ediliyor','Checking session')}</span></div>:user ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="ef-nav-account-trigger h-9 flex items-center gap-2 px-2.5 rounded-md border border-line bg-surface-raised hover:bg-surface-hover cursor-pointer text-xs"
                aria-label={(profile?.username||t('account.fallbackName'))+', '+t('account.profile')} aria-expanded={isProfileOpen}
              >
                <UserAvatar
                  src={profile?.avatar_url || (user?.user_metadata?.avatar_url as string) || (user?.user_metadata?.picture as string) || null}
                  username={profile?.username || (user?.user_metadata?.user_name as string) || user?.email?.split('@')[0]}
                  name={profile?.full_name || (user?.user_metadata?.full_name as string) || (user?.user_metadata?.name as string) || profile?.username}
                  size="xs"
                />
                <span className="ef-nav-username hidden sm:inline font-semibold text-fg-2 max-w-[90px] truncate">
                  {profile?.username || t('account.fallbackName')}
                </span>
                <ChevronDown size={14} className="ef-nav-account-chevron text-fg-4" aria-hidden="true" />
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-surface-raised border border-line rounded-md shadow-xl py-1 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-line">
                    <div className="font-bold text-fg truncate">
                      {profile?.username || t('account.fallbackName')}
                    </div>
                    <div className="text-[10px] text-fg-4 capitalize">
                      {!profile?ui('Profil doğrulanmadı','Profile not verified'):profile.role==='admin'?t('account.roleAdmin'):profile.role==='moderator'?t('account.roleModerator'):t('account.roleMember')}
                    </div>
                  </div>

                  <Link
                    href={`/profile/${user.id}`}
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-fg-2 hover:bg-surface-hover hover:text-fg"
                  >
                    <User size={14} />
                    <span>{t('account.profile')}</span>
                  </Link>

                  <Link href="/profile" onClick={()=>setIsProfileOpen(false)} className="flex items-center gap-2 px-3 py-2 text-fg-2 hover:bg-surface-hover hover:text-fg"><User size={14}/><span>{t('account.editProfile')}</span></Link>
                  <Link
                    href="/messages"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-fg-2 hover:bg-surface-hover hover:text-fg"
                  >
                    <MessageSquare size={14} />
                    <span>{t('account.messages')}</span>
                  </Link>

                  <Link
                    href="/tercihler"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-fg-2 hover:bg-surface-hover hover:text-fg"
                  >
                    <SlidersHorizontal size={14} />
                    <span>{t('account.preferences')}</span>
                  </Link>

                  <Link
                    href="/developers"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-indigo-400 light:text-indigo-700 hover:bg-surface-hover hover:text-indigo-300 light:hover:text-indigo-700 font-semibold"
                  >
                    <Code2 size={14} />
                    <span>{t('account.developerPortal')}</span>
                  </Link>

                  {(profile?.role === 'admin' || profile?.role === 'moderator') && (
                    <Link
                      href="/admin"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-amber-300 light:text-amber-800 hover:bg-surface-hover font-semibold"
                    >
                      <ShieldCheck size={14} />
                      <span>{t('account.adminPanel')}</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-3 py-2 text-rose-400 light:text-rose-700 hover:bg-surface-hover text-left cursor-pointer border-t border-line mt-1"
                  >
                    <LogOut size={14} />
                    <span>{t('account.signOut')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link 
                href="/login"
                className="h-9 px-2.5 md:px-3 rounded-md bg-surface-raised border border-line hover:bg-surface-hover text-fg-2 text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <LogIn size={14} aria-hidden="true" />
                <span className="sr-only md:not-sr-only">{t('login')}</span>
              </Link>
              <Link 
                href="/register"
                className="h-9 px-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold hidden sm:flex items-center transition-colors"
              >
                {t('register')}
              </Link>
            </div>
          )}
        </div>

      </div>

      {/* Universal Slide-over Drawer for All Pages and Permissions */}
      <UniversalDrawerMenu 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
      />
    </header>
  );
}
