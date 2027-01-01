'use client';

import { exactNavigationCurrent, type NavigationCurrent } from '@/lib/navigation-current';

import React from 'react';
import { openEngelsizAI } from '@/lib/assistant-ui';
import { useUiText } from '@/hooks/use-ui-text';
import { ModalSurface } from './modal-surface';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { 
  X,
  Home,
  MessageSquare,
  Calculator,
  Percent,
  Car,
  Calendar,
  Receipt,
  HeartHandshake,
  Users,
  ShieldCheck,
  Shield,
  HelpCircle,
  Info,
  SlidersHorizontal,
  LogIn,
  LogOut,
  User,
  Plus,
  BookOpen,
  Activity,
  Award,
  ExternalLink,
  Mail,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { accountProfileForView } from '@/lib/account-profile-view';
import { LanguageSwitcher } from '@/components/layout/language-switcher';

interface UniversalDrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UniversalDrawerMenu({ isOpen, onClose }: UniversalDrawerMenuProps) {
  const pathname = usePathname();
  const current = (href: string): NavigationCurrent => {
    if (exactNavigationCurrent(pathname, href)) return 'page';
    if (href === '/' && (pathname === '/search' || pathname?.startsWith('/category/'))) return 'location';
    if (href === '/discussions' && pathname?.startsWith('/discussions/') && pathname !== '/discussions/new') return 'location';
    if (href === '/communities' && pathname?.startsWith('/communities/')) return 'location';
    if (href === '/admin' && pathname?.startsWith('/admin/')) return 'location';
    return undefined;
  };
  const router = useRouter();
  const t = useTranslations('nav.drawer');
  const ui=useUiText();
  const { user, profile: sessionProfile, signOut, loading } = useAuth();
  const profile=accountProfileForView(user?.id,sessionProfile,loading);
  const role: string = profile?.role || 'guest';
  const roleLabel=role==='admin'?ui('Yönetici','Administrator'):role==='moderator'?ui('Moderatör','Moderator'):role==='uzman'?ui('Uzman','Expert'):profile?ui('Üye','Member'):ui('Profil doğrulanmadı','Profile not verified');
  const accountLabel=profile?.username||ui('Hesap','Account');
  const isAdmin = role === 'admin';
  const isMod = role === 'moderator' || isAdmin;
  const isExpert = role === 'uzman' || isMod;
  const isLoggedIn = !!user&&!loading;

  return (
    <ModalSurface open={isOpen} onClose={onClose} label={t('dialogAria')} className="ef-drawer-modal">
      <div className="ef-drawer-panel">
        {/* Drawer Header */}
        <div className="ef-drawer-header flex items-center justify-between gap-2 px-4 py-3.5 border-b border-line bg-surface-raised">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 shrink-0 rounded flex items-center justify-center">
              <Image src="/favicon.png" alt="" width={28} height={28} unoptimized className="rounded-md" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-fg tracking-tight font-heading">
                {t('title')}
              </h2>
              <div className="text-[11px] font-mono text-fg-4">
                {t('roleLabel')}{' '}<span className="text-indigo-400 light:text-indigo-700 font-semibold uppercase">{loading?ui('Oturum kontrol ediliyor','Checking session'):isLoggedIn?roleLabel:t('visitor')}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher className="sm:hidden" />
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-fg-4 hover:text-fg hover:bg-surface-hover transition-colors cursor-pointer"
              aria-label={t('closeAria')}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Navigation Body */}
        <div className="ef-drawer-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-6 text-sm">
          
          {/* Quick Action Button */}
          <Link
            href="/discussions/new" aria-current={current('/discussions/new')}
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors shadow-xs"
          >
            <Plus size={15} className="stroke-[2.5]" />
            <span>{t('newTopic')}</span>
          </Link>

          <button type="button" className="ef-secondary w-full" aria-haspopup="dialog" onClick={()=>{onClose();requestAnimationFrame(openEngelsizAI);}}><Sparkles size={17} aria-hidden="true"/>{ui('EngelsizAI asistanını aç','Open EngelsizAI assistant')}</button>
                    {/* 1. Temel Sayfalar (Herkes) */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-4 px-2 pb-1 font-heading">
              {t('sections.community')}
            </div>
            
            <Link
              href="/" aria-current={current('/')}
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                current('/') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-fg-2 hover:bg-surface-raised hover:text-fg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Home size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('items.home')}</span>
              </span>
              <ChevronRight size={13} className="text-fg-6" />
            </Link>

            <Link
              href="/discussions" aria-current={current('/discussions')}
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                current('/discussions') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-fg-2 hover:bg-surface-raised hover:text-fg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <MessageSquare size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('items.discussions')}</span>
              </span>
              <ChevronRight size={13} className="text-fg-6" />
            </Link>

            <Link
              href="/communities" aria-current={current('/communities')}
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                current('/communities') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-fg-2 hover:bg-surface-raised hover:text-fg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Users size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('items.communities')}</span>
              </span>
              <ChevronRight size={13} className="text-fg-6" />
            </Link>
          </div>

          {/* 2. Resmi Mevzuat & Hesaplama Robotları (Herkes) */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-4 px-2 pb-1 font-heading">
              {t('sections.calculators')}
            </div>

            <Link
              href="/hesaplama" aria-current={current('/hesaplama')}
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                current('/hesaplama') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-fg-2 hover:bg-surface-raised hover:text-fg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Calculator size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('items.calculatorsIndex')}</span>
              </span>
              <ChevronRight size={13} className="text-fg-6" />
            </Link>

            <Link
              href="/hesaplama/balthazard" aria-current={current('/hesaplama/balthazard')}
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                current('/hesaplama/balthazard') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-fg-2 hover:bg-surface-raised hover:text-fg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Percent size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('items.balthazard')}</span>
              </span>
                              <span className="ef-drawer-calc-badge" data-calculator-kind="model" title={t('badges.modelDescription')}>{t('badges.modelEstimate')}</span>
            </Link>

            <Link
              href="/hesaplama/otv" aria-current={current('/hesaplama/otv')}
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                current('/hesaplama/otv') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-fg-2 hover:bg-surface-raised hover:text-fg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Car size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('items.otv')}</span>
              </span>
              <span className="ef-drawer-calc-badge" data-calculator-kind="model" title={t('badges.modelDescription')}>{t('badges.modelEstimate')}</span>
            </Link>

            <Link
              href="/hesaplama/erken-emeklilik" aria-current={current('/hesaplama/erken-emeklilik')}
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                current('/hesaplama/erken-emeklilik') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-fg-2 hover:bg-surface-raised hover:text-fg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Calendar size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('items.earlyRetirement')}</span>
              </span>
                              <span className="ef-drawer-calc-badge" data-calculator-kind="review" title={t('badges.reviewDescription')}>{t('badges.reviewRequired')}</span>
            </Link>

            <Link
              href="/hesaplama/vergi-indirimi" aria-current={current('/hesaplama/vergi-indirimi')}
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                current('/hesaplama/vergi-indirimi') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-fg-2 hover:bg-surface-raised hover:text-fg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Receipt size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('items.taxDeduction')}</span>
              </span>
                              <span className="ef-drawer-calc-badge" data-calculator-kind="model" title={t('badges.modelDescription')}>{t('badges.modelEstimate')}</span>
            </Link>

            <Link
              href="/hesaplama/engelli-ayligi" aria-current={current('/hesaplama/engelli-ayligi')}
              onClick={onClose}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                current('/hesaplama/engelli-ayligi') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-fg-2 hover:bg-surface-raised hover:text-fg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <HeartHandshake size={15} className="text-indigo-400 light:text-indigo-700" />
                <span>{t('items.disabilityAllowance')}</span>
              </span>
              <span className="ef-drawer-calc-badge" data-calculator-kind="model" title={t('badges.modelDescription')}>{t('badges.modelEstimate')}</span>
            </Link>
            <Link href="/hesaplama/evde-bakim" aria-current={current('/hesaplama/evde-bakim')} onClick={onClose} className="flex items-center justify-between gap-2 px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"><span className="flex items-center gap-2.5"><HeartHandshake size={15} className="text-indigo-400 light:text-indigo-700" aria-hidden="true"/><span>{t('items.homeCare')}</span></span><span className="ef-drawer-calc-badge" data-calculator-kind="model" title={t('badges.modelDescription')}>{t('badges.modelEstimate')}</span></Link><Link href="/hesaplama/kidem-ihbar" aria-current={current('/hesaplama/kidem-ihbar')} onClick={onClose} className="flex items-center justify-between gap-2 px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"><span className="flex items-center gap-2.5"><Receipt size={15} className="text-indigo-400 light:text-indigo-700" aria-hidden="true"/><span>{t('items.severance')}</span></span><span className="ef-drawer-calc-badge" data-calculator-kind="model" title={t('badges.modelDescription')}>{t('badges.modelEstimate')}</span></Link>
          </div>
          {/* 3. Kullanıcı Yetkisi / Özel Alanlar (Üye Girişi Yapıldıysa) */}
          {isLoggedIn && (
            <div className="space-y-1.5 pt-2 border-t border-line">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-4 px-2 pb-1 font-heading">
                {t('sections.userPanel', { username: profile?.username?'@'+profile.username:roleLabel })}
              </div>

              <Link
                href={`/profile/${user.id}`} aria-current={current(`/profile/${user.id}`)}
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-raised hover:text-fg transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <User size={15} className="text-indigo-400 light:text-indigo-700" />
                  <span>{t('items.profile')}</span>
                </span>
                <ChevronRight size={13} className="text-fg-6" />
              </Link>

              <Link
                href="/messages" aria-current={current('/messages')}
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-raised hover:text-fg transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <MessageSquare size={15} className="text-indigo-400 light:text-indigo-700" />
                  <span>{t('items.messages')}</span>
                </span>
                <ChevronRight size={13} className="text-fg-6" />
              </Link>

              <Link
                href="/tercihler" aria-current={current('/tercihler')}
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-raised hover:text-fg transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <SlidersHorizontal size={15} className="text-indigo-400 light:text-indigo-700" />
                  <span>{t('items.settings')}</span>
                </span>
                <ChevronRight size={13} className="text-fg-6" />
              </Link>

              <Link
                href="/developers" aria-current={current('/developers')}
                onClick={onClose}
                className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${
                  current('/developers') ? 'bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line' : 'text-indigo-300 light:text-indigo-700 hover:bg-surface-raised hover:text-fg'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <BookOpen size={15} className="text-indigo-400 light:text-indigo-700" />
                  <span>{t('items.developerPortal')}</span>
                </span>
                <span className="text-[10px] font-mono uppercase bg-indigo-950/60 light:bg-indigo-50/60 text-indigo-300 light:text-indigo-700 border border-indigo-800/60 px-1.5 py-0.5 rounded">
                                    {t('badges.devPortal')}
                </span>
              </Link>
            </div>
          )}

          {/* 4. Yetkili / Moderatör / Admin Paneli (Sadece Yetkili Rollere) */}
          {isMod && (
            <div className="space-y-1.5 pt-2 border-t border-line">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 light:text-amber-800 px-2 pb-1 flex items-center gap-1.5 font-heading">
                <ShieldCheck size={14} />
                <span>{t('sections.admin', { role: roleLabel })}</span>
              </div>

              <Link
                href="/admin" aria-current={current('/admin')}
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2 rounded-md font-bold text-amber-300 light:text-amber-800 bg-amber-950/40 light:bg-amber-50/40 border border-amber-800/60 hover:bg-amber-900/60 light:hover:bg-amber-100/60 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Shield size={15} className="text-amber-400 light:text-amber-800" />
                  <span>{t('items.adminPanel')}</span>
                </span>
                <span className="text-[10px] font-mono uppercase bg-amber-500 text-black px-1.5 py-0.5 rounded font-black">
                                    {t('badges.authorized')}
                </span>
              </Link>

              <Link
                href="/visitor-stats" aria-current={current('/visitor-stats')}
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-raised hover:text-fg transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Activity size={15} className="text-purple-400 light:text-purple-700" />
                  <span>{t('items.visitorStats')}</span>
                </span>
                <ChevronRight size={13} className="text-fg-6" />
              </Link>

              <Link
                href="/developers" aria-current={current('/developers')}
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-raised hover:text-fg transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <BookOpen size={15} className="text-indigo-400 light:text-indigo-700" />
                  <span>{t('items.developerApi')}</span>
                </span>
                <ChevronRight size={13} className="text-fg-6" />
              </Link>

              <Link
                href="/widgets" aria-current={current('/widgets')}
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-indigo-400 light:text-indigo-700 hover:bg-surface-raised hover:text-indigo-300 light:hover:text-indigo-700 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles size={15} className="text-indigo-400 light:text-indigo-700" />
                  <span>{t('items.widgets')}</span>
                </span>
                <span className="text-[10px] font-mono uppercase bg-indigo-500/20 text-indigo-300 light:text-indigo-700 border border-indigo-500/30 px-1.5 py-0.5 rounded font-bold">
                                    {t('badges.free')}
                </span>
              </Link>
            </div>
          )}

          {/* 5. Kurumsal & Destek Sayfaları */}
          <div className="space-y-1.5 pt-2 border-t border-line">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-4 px-2 pb-1 font-heading">
              {t('sections.corporate')}
            </div>

            <Link
              href="/about" aria-current={current('/about')}
              onClick={onClose}
              className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Info size={15} className="text-fg-4" />
                <span>{t('items.about')}</span>
              </span>
              <ChevronRight size={13} className="text-fg-6" />
            </Link>

            <Link
              href="/help" aria-current={current('/help')}
              onClick={onClose}
              className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <HelpCircle size={15} className="text-fg-4" />
                <span>{t('items.help')}</span>
              </span>
              <ChevronRight size={13} className="text-fg-6" />
            </Link>

            <Link
              href="/terms" aria-current={current('/terms')}
              onClick={onClose}
              className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <BookOpen size={15} className="text-fg-4" />
                <span>{t('items.terms')}</span>
              </span>
              <ChevronRight size={13} className="text-fg-6" />
            </Link>

            <Link
              href="/privacy" aria-current={current('/privacy')}
              onClick={onClose}
              className="flex items-center justify-between px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Shield size={15} className="text-fg-4" />
                <span>{t('items.privacy')}</span>
              </span>
              <ChevronRight size={13} className="text-fg-5" />
            </Link>
            <Link href="/accessibility-settings" aria-current={current('/accessibility-settings')} onClick={onClose} className="flex items-center justify-between gap-2 px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"><span className="flex items-center gap-2.5"><SlidersHorizontal size={15} className="text-indigo-400 light:text-indigo-700" aria-hidden="true"/><span>{t('items.accessibilitySettings')}</span></span><ChevronRight size={13} aria-hidden="true"/></Link><Link href="/accessibility" aria-current={current('/accessibility')} onClick={onClose} className="flex items-center justify-between gap-2 px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"><span className="flex items-center gap-2.5"><ShieldCheck size={15} className="text-indigo-400 light:text-indigo-700" aria-hidden="true"/><span>{t('items.accessibilityStatement')}</span></span><ChevronRight size={13} aria-hidden="true"/></Link><Link href="/security" aria-current={current('/security')} onClick={onClose} className="flex items-center justify-between gap-2 px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"><span className="flex items-center gap-2.5"><Shield size={15} className="text-indigo-400 light:text-indigo-700" aria-hidden="true"/><span>{t('items.security')}</span></span><ChevronRight size={13} aria-hidden="true"/></Link>
          </div>
          <Link href="/webmcp" aria-current={current('/webmcp')} onClick={onClose} className="flex items-center justify-between gap-2 px-3 py-2 rounded-md font-medium text-fg-2 hover:bg-surface-hover hover:text-fg transition-colors"><span className="flex items-center gap-2.5"><Activity size={15} className="text-indigo-400 light:text-indigo-700" aria-hidden="true"/><span>{t('items.webmcp')}</span></span><ChevronRight size={13} aria-hidden="true"/></Link>
          {/* 6. Sponsorluk & Destekçiler */}
          <div className="p-3 rounded-md bg-surface-raised border border-line space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-fg">
              <span className="flex items-center gap-1.5">
                <Sparkles size={13} className="text-amber-400 light:text-amber-800" />
                <span>{t('sponsors')}</span>
              </span>
                              <span className="text-[10px] text-fg-4 font-mono">{t('badges.community')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://yeterly.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 hover:underline flex items-center gap-1"
              >
                <span>yeterly.ai</span>
                <ExternalLink size={10} />
              </a>
              <span className="text-fg-6">&bull;</span>
              <a
                href="https://goldhost.com.tr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 hover:underline flex items-center gap-1"
              >
                <span>goldhost.com.tr</span>
                <ExternalLink size={10} />
              </a>
            </div>
          </div>

        </div>

        {/* Drawer Footer */}
        <div className="ef-drawer-footer p-3.5 border-t border-line bg-surface-raised flex items-center justify-between">
          {loading?<p role="status" className="text-fg-3 text-sm">{ui('Oturum kontrol ediliyor','Checking session')}</p>:isLoggedIn ? (
            <div className="flex items-center justify-between w-full">
              <div className="text-xs text-fg-3 font-semibold truncate max-w-[180px]">
                {profile?.username?'@'+profile.username:accountLabel}
              </div>
              <button type="button"
                onClick={async () => { await signOut(); onClose(); router.refresh(); }}
                className="text-xs font-semibold text-rose-400 light:text-rose-700 hover:text-rose-300 light:hover:text-rose-700 flex items-center gap-1"
              >
                <LogOut size={13} />
                <span>{t('signOut')}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 w-full">
              <Link
                href="/login" aria-current={current('/login')}
                onClick={onClose}
                className="flex-1 py-1.5 text-center bg-surface-hover border border-line rounded text-xs font-medium text-fg hover:bg-line transition-colors"
              >
                {t('login')}
              </Link>
              <Link
                href="/register" aria-current={current('/register')}
                onClick={onClose}
                className="flex-1 py-1.5 text-center bg-indigo-600 rounded text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
              >
                {t('register')}
              </Link>
            </div>
          )}
        </div>

      </div>
    </ModalSurface>
  );
}
