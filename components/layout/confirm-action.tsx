'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { ModalSurface } from '@/components/layout/modal-surface';
import { useUiText } from '@/hooks/use-ui-text';

type Confirmation = {
  title: string;
  description: string;
  actionLabel: string;
  destructive?: boolean;
};

/** Accessible, deliberate confirmation with a safe default and unique descriptions. */
export function useConfirmAction() {
  const t = useUiText();
  const [current, setCurrent] = useState<Confirmation | null>(null);
  const resolver = useRef<((accepted: boolean) => void) | null>(null);
  const id = useId();
  const finish = (result: boolean) => {
    const resolve = resolver.current;
    resolver.current = null;
    setCurrent(null);
    resolve?.(result);
  };
  useEffect(() => () => { resolver.current?.(false); resolver.current = null; }, []);
  const confirmAction = (request: Confirmation) => new Promise<boolean>(resolve => {
    if (resolver.current) { resolve(false); return; }
    resolver.current = resolve;
    setCurrent(request);
  });
  const confirmationDialog = (
    <ModalSurface open={Boolean(current)} onClose={() => finish(false)}
      label={current?.title || t('İşlemi onayla', 'Confirm action')}
      className="ef-confirm-modal" describedBy={current ? id : undefined}>
      {current && <div className="ef-confirm-content">
        <div className="ef-confirm-icon" data-destructive={Boolean(current.destructive)} aria-hidden="true">
          {current.destructive ? <AlertTriangle size={24}/> : <ShieldCheck size={24}/>}
        </div>
        <h2>{current.title}</h2>
        <p id={id} tabIndex={current.description.length>300?0:undefined}>{current.description}</p>
        <div className="ef-confirm-actions">
          <button type="button" className="ef-secondary" onClick={() => finish(false)}>{t('İptal', 'Cancel')}</button>
          <button type="button" className={current.destructive ? 'ef-danger' : 'ef-primary'} onClick={() => finish(true)}>{current.actionLabel}</button>
        </div>
      </div>}
    </ModalSurface>
  );
  return {confirmAction, confirmationDialog};
}
