'use client';

import React, { useState, useEffect } from 'react';
import { useIntlLocale } from '@/hooks/use-locale-format';

interface ClientDateProps {
  dateString?: string | null;
  className?: string;
  format?: 'date' | 'datetime' | 'time';
}

export function ClientDate({ dateString, className = '', format = 'date' }: ClientDateProps) {
  const [formatted, setFormatted] = useState<string>('');
  const intlLocale = useIntlLocale();

  useEffect(() => {
    if (!dateString) return;
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) {
        setFormatted(dateString);
        return;
      }
      if (format === 'date') {
        setFormatted(d.        toLocaleDateString(intlLocale));
      } else if (format === 'datetime') {
                setFormatted(d.toLocaleString(intlLocale));
      } else {
                setFormatted(d.toLocaleTimeString(intlLocale, { hour: '2-digit', minute: '2-digit' }));
      }
    } catch {
      setFormatted(dateString || '');
    }
          }, [dateString, format, intlLocale]);

  // Fallback string for SSR so it matches initial render or empty
  const ssgFallback = dateString ? dateString.split('T')[0] : '';

  return (
    <span className={className} suppressHydrationWarning>
      {formatted || ssgFallback}
    </span>
  );
}
