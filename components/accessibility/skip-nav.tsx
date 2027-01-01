'use client';

import React from 'react';
import { useTranslations } from 'next-intl';

/**
 * Skip Navigation component (WCAG 2.2 AAA)
 * Allows keyboard users to jump directly to the main content.
 */
export function SkipNav({ targetId = 'main-content' }: { targetId?: string }) {
  const t = useTranslations('a11y.skipNav');  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const target = document.getElementById(targetId);
    if (target) {
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll:true});
      // Smooth scroll if possible, but immediate focus is critical for a11y
      const reduced=document.documentElement.classList.contains('reduced-motion')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced?'instant':'smooth', block:'start' });
    }
  };

  return (
    <a
      href={`#${targetId}`}
      onClick={handleClick}
      className="skip-link"
    >
      {t('skipToContent')}
    </a>
  );
}
