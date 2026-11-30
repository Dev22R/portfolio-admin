import { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Lightweight accessible tooltip for hover/focus hints (e.g., exact timestamps).
 */
export function Tooltip({ content, children, className }) {
  const [open, setOpen] = useState(false);

  if (!content) return children;

  return (
    <span
      className={cn('relative inline-flex items-center', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open ? (
        <span
          role="tooltip"
          className="bg-fg text-bg pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2 rounded-lg px-2 py-1 text-[11px] font-medium whitespace-nowrap shadow-md"
        >
          {content}
        </span>
      ) : null}
    </span>
  );
}
