import { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Side drawer for desktop detail views, or responsive sheet on mobile.
 */
export function Drawer({ open, onClose, title, subtitle, children, footer, className }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Detail drawer'}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={cn(
          'bg-surface border-border animate-drawer-in relative z-10 flex h-full w-full flex-col border-l shadow-2xl sm:max-w-xl',
          className
        )}
      >
        <div className="border-border flex items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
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
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">{children}</div>
        {footer ? (
          <div className="border-border border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
