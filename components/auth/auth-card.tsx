import React from 'react';
import Link from 'next/link';
import { Home, AlertCircle, CheckCircle2, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

/**
 * Shared frame for the sign-in, sign-up and password pages: breadcrumb, a card with an icon
 * header and a body. Matches the design of /login and /register so every account page looks the same.
 */

export const authLabelClass = 'block text-sm font-semibold text-fg-2';
export const authInputClass =
  'ef-auth-input w-full pl-10 pr-3.5 min-h-[44px] font-medium bg-surface border border-line-strong rounded-lg text-fg placeholder-fg-4 disabled:opacity-60';
export const authPrimaryButtonClass =
  'ef-primary w-full disabled:opacity-50 disabled:cursor-not-allowed';
export const authSecondaryLinkClass =
  'ef-text-link min-h-[44px] text-sm inline-flex items-center justify-center gap-1.5';

type Tone = 'default' | 'success' | 'error';

const ICON_TONE: Record<Tone, string> = {
  default: 'bg-indigo-500/20 text-indigo-400 light:text-indigo-700 border-indigo-500/30',
  success: 'bg-emerald-500/15 text-emerald-400 light:text-emerald-700 border-emerald-500/30',
  error: 'bg-rose-500/15 text-rose-400 light:text-rose-700 border-rose-500/30',
};

export function AuthCard({
  crumb,
  icon: Icon,
  title,
  subtitle,
  tone = 'default',
  iconClassName,
  children,
}: {
  crumb: string;
  icon: LucideIcon;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  tone?: Tone;
  iconClassName?: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations('auth.shared');
  return (
    <div className="ef-auth-workspace">
      <nav aria-label={t('breadcrumbAria')} className="ef-breadcrumb">
        <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 flex items-center gap-1.5 font-sans font-medium transition-colors">
          <Home size={13} aria-hidden="true" />
          <span>{t('home')}</span>
        </Link>
        <span className="text-fg-6" aria-hidden="true">/</span>
        <span className="font-semibold text-fg-2 font-sans" aria-current="page">{crumb}</span>
      </nav>

      <div className="ef-panel ef-auth-card">
        <div className="ef-auth-heading">
          <div className={`w-10 h-10 rounded-md border flex items-center justify-center shrink-0 ${ICON_TONE[tone]}`}>
            <Icon size={20} strokeWidth={2.2} aria-hidden="true" className={iconClassName} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-fg font-heading">{title}</h1>
            {subtitle && <p className="text-sm text-fg-3 font-normal">{subtitle}</p>}
          </div>
        </div>
        {children && <div className="ef-auth-body space-y-5">{children}</div>}
      </div>
    </div>
  );
}

/** Success or error message inside an auth card. */
export function AuthAlert({ type, id, children, focusRef }: { type: 'success' | 'error'; id?: string; children: React.ReactNode; focusRef?: React.RefObject<HTMLDivElement | null> }) {
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div
      id={id}
      ref={focusRef}
      tabIndex={focusRef?-1:undefined}
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 p-4 rounded-md border text-sm font-medium ${
        type === 'success'
          ? 'bg-emerald-500/10 text-emerald-300 light:text-emerald-800 border-emerald-500/30'
          : 'bg-rose-500/10 text-rose-300 light:text-rose-800 border-rose-500/30'
      }`}
    >
      <Icon size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
      <p className="leading-relaxed">{children}</p>
    </div>
  );
}
