'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Native modal: focus containment, Escape, top-layer backdrop and focus restoration. */
export function ModalSurface({ open, onClose, label, className, children, id, describedBy, dismissible = true }: {
  open: boolean; onClose: () => void; label: string; className?: string;
  children: ReactNode; id?: string; describedBy?: string; dismissible?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, [open]);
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
