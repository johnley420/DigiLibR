import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  drawer?: boolean;
}

export function Modal({ open, onClose, title, children, drawer = false }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      dialog.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')?.focus();
    }
    if (!open && dialog.open) {
      dialog.close();
      previousFocus.current?.focus();
      previousFocus.current = null;
    }
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  return (
    <dialog ref={ref} aria-labelledby={titleId} className={cn('modal', drawer && 'modal-drawer')}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={cn('modal-surface', drawer && 'h-full rounded-none')}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-5">
          <h2 id={titleId} className="text-base font-semibold">{title}</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog"><X size={19} aria-hidden="true" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
