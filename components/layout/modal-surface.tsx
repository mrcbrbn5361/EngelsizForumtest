'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Native modal: focus containment, Escape, top-layer backdrop and focus restoration. */
export function ModalSurface({ open, onClose, label, className, children, id }: {
  open: boolean; onClose: () => void; label: string; className?: string;
  children: ReactNode; id?: string;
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
    <dialog ref={ref} id={id} aria-label={label}
      className={`ef-modal ${className || ''}`}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      } }}>
      {open && children}
    </dialog>
  );
}
