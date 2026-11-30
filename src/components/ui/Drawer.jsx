import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Side drawer for desktop detail views, rendered in a document.body portal.
 */
export function Drawer({ open, onClose, title, subtitle, children, footer, className }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Detail drawer'}
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={cn(
          'bg-surface border-border animate-drawer-in relative z-10 flex h-full w-full flex-col border-l shadow-2xl sm:max-w-xl',
          className
        )}
      >
        <div className="border-border flex shrink-0 items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-6">
          <div className="min-w-0 flex-1">
            {title ? <h2 className="text-fg truncate text-base font-semibold">{title}</h2> : null}
            {subtitle ? <p className="text-fg-muted mt-0.5 truncate text-xs">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="text-fg-muted hover:bg-surface-muted hover:text-fg flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          {children}
        </div>
        {footer ? (
          <div className="border-border bg-surface shrink-0 border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </div>
        ) : null}
      </aside>
    </div>,
    document.body
  );
}
