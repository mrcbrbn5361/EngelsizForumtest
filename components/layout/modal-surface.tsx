'use client';

import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { acquireModalScrollLock } from '@/lib/modal-scroll-lock';

/** Native modal: focus containment, Escape, top-layer backdrop and focus restoration. */
export function ModalSurface({ open, onClose, label, className, children, id, describedBy, dismissible = true, initialFocusRef }: {
  open: boolean; onClose: () => void; label: string; className?: string;
  children: ReactNode; id?: string; describedBy?: string; dismissible?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Let the native dialog choose an explicitly safe entry point instead of
    // its first tabbable control (which may modify or reset saved settings).
    const requestedFocus = initialFocusRef?.current;
    const safeFocus = requestedFocus && dialog.contains(requestedFocus) &&
      requestedFocus.tabIndex >= 0 && !requestedFocus.matches(':disabled') &&
      !requestedFocus.closest('[inert]') ? requestedFocus : null;
    const hadAutofocus = safeFocus?.hasAttribute('autofocus');
    safeFocus?.setAttribute('autofocus', '');
    dialog.showModal();
    if (safeFocus && safeFocus.getClientRects().length && document.activeElement !== safeFocus)
      safeFocus.focus({ preventScroll: true });
    const releaseScrollLock = acquireModalScrollLock(document.body);
    return () => {
      try {
        if (dialog.open) dialog.close();
        if (!hadAutofocus) safeFocus?.removeAttribute('autofocus');
      } finally {
        releaseScrollLock();
        previousFocus?.focus({ preventScroll: true });
      }
    };
  }, [open, initialFocusRef]);
  return (
    <dialog ref={ref} id={id} aria-label={label} aria-describedby={describedBy}
      className={`ef-modal ${className || ''}`}
      onCancel={event => { event.preventDefault(); if (dismissible) onClose(); }}
      onKeyDown={event => {
        if (event.key !== 'Tab') return;
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
          .filter(el => el.tabIndex >= 0 && el.getClientRects().length > 0 && !el.closest('[inert]'));
        const first = items[0], last = items[items.length - 1];
        if (!first || !last) { event.preventDefault(); return; }
        if (event.shiftKey && (document.activeElement === first || !event.currentTarget.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !event.currentTarget.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
      }}
      onClick={event => { if (dismissible && event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      } }}>
      {open && children}
    </dialog>
  );
}
