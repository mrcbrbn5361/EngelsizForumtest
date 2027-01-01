'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ArrowUp, ExternalLink, Heart, Settings2 } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';
import { exactNavigationCurrent } from '@/lib/navigation-current';

type FooterLink = { href: string; label: string };

const linkClass = 'flex min-h-11 w-full items-center rounded-md py-1.5 text-sm leading-relaxed text-fg-3 hover:text-fg hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500';

export function Footer() {
  const t = useTranslations('nav.footer');
  const ui = useUiText();
  const pathname = usePathname();
  // UTC avoids a year difference caused only by the server and browser time zones.
  const year = new Date().getUTCFullYear();

  const groups: { id: string; label: string; links: FooterLink[] }[] = [
    {
      id: 'community',
      label: ui('Topluluk', 'Community'),
      links: [
        { href: '/', label: ui('Forum', 'Forum home') },
        { href: '/discussions', label: t('links.discussions') },
        { href: '/communities', label: t('links.communities') },
        { href: '/discussions/new', label: ui('Yeni konu aç', 'Start a discussion') },
        { href: '/messages', label: ui('Özel mesajlar', 'Private messages') },
        { href: '/profile', label: ui('Hesabım', 'My account') },
      ],
    },
    {
      id: 'calculators',
      label: ui('Hesaplama araçları', 'Calculators'),
      links: [
        { href: '/hesaplama', label: ui('Tüm hesaplamalar', 'All calculators') },
        { href: '/hesaplama/balthazard', label: ui('Balthazard oranı', 'Combined disability rating') },
        { href: '/hesaplama/otv', label: ui('ÖTV muafiyetli araç', 'Vehicle tax exemption (ÖTV)') },
        { href: '/hesaplama/erken-emeklilik', label: ui('Engelli erken emeklilik', 'Early retirement') },
        { href: '/hesaplama/vergi-indirimi', label: ui('Gelir vergisi indirimi', 'Income tax relief') },
        { href: '/hesaplama/engelli-ayligi', label: ui('Engelli aylığı', 'Disability allowance') },
        { href: '/hesaplama/evde-bakim', label: ui('Evde bakım yardımı', 'Home care allowance') },
        { href: '/hesaplama/kidem-ihbar', label: ui('Kıdem ve ihbar tazminatı', 'Severance and notice pay') },
      ],
    },
    {
      id: 'support',
      label: ui('Yardım ve erişilebilirlik', 'Help & accessibility'),
      links: [
        { href: '/help', label: t('links.help') },
        { href: '/accessibility-settings', label: ui('Erişilebilirlik tercihleri', 'Accessibility settings') },
        { href: '/accessibility', label: ui('Erişilebilirlik beyanı', 'Accessibility statement') },
        { href: '/security', label: ui('Güvenlik ve gizlilik', 'Security and privacy') },
        { href: '/tercihler', label: ui('Hesap tercihleri', 'Account preferences') },
        { href: '/terms', label: t('links.terms') },
        { href: '/privacy', label: t('links.privacy') },
      ],
    },
    {
      id: 'platform',
      label: ui('Platform ve geliştiriciler', 'Platform & developers'),
      links: [
        { href: '/about', label: t('links.about') },
        { href: '/developers', label: ui('Geliştirici merkezi', 'Developer centre') },
        { href: '/webmcp', label: ui('WebMCP ve ajan araçları', 'WebMCP and agent tools') },
        { href: '/widgets', label: ui('Widget ve entegrasyonlar', 'Widgets and integrations') },
        { href: '/tools', label: ui('Dijital araçlar', 'Digital tools') },
        { href: '/brand', label: ui('Marka varlıkları', 'Brand assets') },
      ],
    },
  ];

  function scrollToTop() {
    // Keep keyboard users at the top of the page too, rather than leaving focus in the footer.
    const topLink = document.querySelector<HTMLElement>('header.ef-global-nav a[href="/"]');
    topLink?.focus({ preventScroll: true });
    const reducedMotion =
      document.documentElement.classList.contains('reduced-motion') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
  }

  return (
    <footer id="site-footer" className="mt-12 w-full border-t border-line bg-surface-raised text-fg-3 pb-24 xl:pb-12">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        {/* A clear identity and access route precede the secondary navigation. */}
        <div className="flex flex-col gap-5 border-b border-line py-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 max-w-2xl">
            <Link href="/" className="inline-flex min-h-11 items-center gap-3 rounded-md text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <Image src="/favicon.png" alt="" width={40} height={40} unoptimized className="rounded-md" />
              </span>
              <span className="break-words font-heading text-lg font-extrabold tracking-tight">ENGELSİZ <span className="text-indigo-400 light:text-indigo-700">FORUM</span></span>
            </Link>
            <p className="mt-2 text-sm leading-relaxed text-fg-3">{t('tagline')}</p>
          </div>
          <Link href="/accessibility-settings" className="inline-flex min-h-11 w-fit max-w-full items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-fg hover:border-indigo-500/70 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500">
            <Settings2 className="shrink-0 text-indigo-400 light:text-indigo-700" size={17} aria-hidden="true" />
            <span>{ui('Erişilebilirliği kişiselleştir', 'Personalise accessibility')}</span>
          </Link>
        </div>

        {/* Each group has its own heading and a logical keyboard order at every breakpoint. */}
        <nav aria-label={ui('Alt bilgi bağlantıları', 'Footer navigation')} className="grid grid-cols-1 gap-6 py-8 min-[390px]:grid-cols-2 xl:grid-cols-4">
          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`footer-${group.id}`} className="min-w-0">
              <h2 id={`footer-${group.id}`} className="mb-2 border-b border-line pb-2 text-sm font-bold text-fg font-heading">
                {group.label}
              </h2>
              <ul className="space-y-0.5">
                {group.links.map(({ href, label }) => (
                  <li key={href} className="min-w-0">
                    <Link href={href} aria-current={exactNavigationCurrent(pathname, href)} className={linkClass}>
                      <span className="min-w-0 break-words">{label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>

        {/* Preserve the existing project supporters without competing with core navigation. */}
        <div className="flex flex-col gap-3 border-t border-line py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-fg">
            <Heart size={17} className="shrink-0 text-rose-400 light:text-rose-700" aria-hidden="true" />
            <span>{ui('Proje destekçileri', 'Project supporters')}</span>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {[
              { href:'https://yeterly.ai', label:'yeterly.ai' },
              { href:'https://goldhost.com.tr', label:'goldhost.com.tr' },
            ].map(({ href, label }) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg-3 hover:border-indigo-500/60 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500">
                <span className="min-w-0 break-words">{label}</span>
                <ExternalLink size={13} className="shrink-0" aria-hidden="true" />
                <span className="sr-only"> ({ui('yeni sekmede açılır', 'opens in a new tab')})</span>
              </a>
            ))}
            <a href="mailto:miracbirben@engelsizforum.com" className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold text-indigo-400 underline decoration-transparent underline-offset-4 hover:decoration-current light:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500">
              {ui('Destekçi olun', 'Become a supporter')}
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-line py-5 text-xs leading-relaxed text-fg-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 space-y-1">
            <p suppressHydrationWarning>{t('copyright', { year })}</p>
            <p>MiracBirben · TEKNOFEST 2027</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('open-cookie-settings'))} className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 py-2 text-sm font-medium text-fg-3 hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500">
              {t('links.cookies')}
            </button>
            <button type="button" onClick={scrollToTop} aria-label={t('backToTopAria')} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-medium text-fg-3 hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500">
              <ArrowUp size={16} aria-hidden="true" />
              <span>{t('backToTop')}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
