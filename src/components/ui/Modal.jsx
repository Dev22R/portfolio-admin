import { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Accessible centered modal dialog.
 */
export function Modal({ open, onClose, title, description, children, className }) {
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          'bg-surface border-border animate-page-enter relative z-10 w-full max-w-md rounded-2xl border p-5 shadow-xl',
          className
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            {title ? <h2 className="text-fg text-lg font-semibold">{title}</h2> : null}
            {description ? <p className="text-fg-muted mt-1 text-sm">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-fg-muted hover:bg-surface-muted hover:text-fg flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
