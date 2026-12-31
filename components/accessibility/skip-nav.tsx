'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { getScrollBehavior } from '@/lib/motion-preference';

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
      target.focus();
      target.scrollIntoView({ behavior: getScrollBehavior() });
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
