'use client';

import { useEffect } from 'react';

export interface ShortcutConfig {
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  meta?: boolean;
  description: string;
  action: () => void;
}

export function useKeyboardShortcuts(shortcuts: ShortcutConfig[]) {
  useEffect(() => {
    if (!Array.isArray(shortcuts) || shortcuts.length === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Guard against undefined or unpopulated key event
      if (!event || typeof event.key !== 'string' || event.defaultPrevented || event.repeat || event.isComposing || event.getModifierState('AltGraph')) return;

      const target = event.target as HTMLElement | null;
      const isInput = target && (
        target.tagName === 'INPUT' || 
        target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || 
        target.isContentEditable
      );

      const eventKeyLower = event.key.toLowerCase();

      for (const shortcut of shortcuts) {
        if (!shortcut || typeof shortcut.key !== 'string') continue;

        const matchesKey = eventKeyLower === shortcut.key.toLowerCase();
        const matchesCtrl = Boolean(shortcut.ctrl) === event.ctrlKey;
        const matchesMeta = Boolean(shortcut.meta) === event.metaKey;
        const matchesAlt = Boolean(shortcut.alt) === event.altKey;
        const matchesShift = Boolean(shortcut.shift) === event.shiftKey;

        if (matchesKey && matchesCtrl && matchesMeta && matchesAlt && matchesShift) {
          // If Alt key is used, allow it even in inputs for accessibility navigation
          if (!isInput || shortcut.alt) {
            event.preventDefault();
            shortcut.action?.();
            break;
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [shortcuts]);
}
