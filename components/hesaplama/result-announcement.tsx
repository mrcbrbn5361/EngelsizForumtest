'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

/** Uses the same rounding as the result cards, with the currency written out. */
export function useSpokenAmount() {
  const t = useTranslations('calcHub');
  return (value: number) => t('spokenAmount', { amount: Math.round(value) });
}

/** Keep the live region mounted and quiet until a changed result settles. */
export function ResultAnnouncement({ message }: { message: string }) {
  const lastResult = useRef(message);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (message === lastResult.current) return;

    const timer = window.setTimeout(() => {
      lastResult.current = message;
      setAnnouncement(message);
    }, 700);

    return () => window.clearTimeout(timer);
  }, [message]);

  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {announcement}
    </div>
  );
}
