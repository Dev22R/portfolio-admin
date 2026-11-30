import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Mobile-first bottom sheet rendered in a document.body portal so fixed positioning
 * is always anchored to the viewport regardless of parent transforms or scroll.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  fullHeight = false,
  children,
  footer,
  className,
}) {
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
      className="fixed inset-0 z-[70] flex items-end justify-center lg:items-center lg:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Sheet'}
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          'bg-surface border-border animate-sheet-up relative z-10 flex w-full flex-col overflow-hidden rounded-t-3xl border-t shadow-2xl lg:max-w-lg lg:rounded-2xl lg:border',
          fullHeight ? 'h-[92dvh] lg:h-auto lg:max-h-[85dvh]' : 'max-h-[88dvh]',
          className
        )}
      >
        <div className="flex shrink-0 justify-center pt-2.5 pb-1 lg:hidden" aria-hidden="true">
          <span className="bg-border h-1.5 w-10 rounded-full" />
        </div>
        <div className="border-border flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            {title ? <h2 className="text-fg truncate text-base font-semibold">{title}</h2> : null}
            {subtitle ? <p className="text-fg-muted mt-0.5 truncate text-xs">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-fg-muted hover:bg-surface-muted hover:text-fg flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {children}
        </div>
        {footer ? (
          <div className="border-border bg-surface shrink-0 border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-5">
            {footer}
          </div>
        ) : (
          <div className="h-[env(safe-area-inset-bottom)] shrink-0" />
        )}
      </div>
    </div>,
    document.body
  );
}
