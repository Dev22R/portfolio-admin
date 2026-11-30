import { cn } from '@/lib/utils';

const BADGE_VARIANTS = {
  neutral: 'bg-surface-muted text-fg-muted border-border',
  accent: 'bg-accent/10 text-accent border-accent/20',
  success: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
  info: 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20',
  warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
  danger: 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20',
};

/**
 * Status or category pill badge.
 * @param {object} props
 * @param {'neutral' | 'accent' | 'success' | 'info' | 'warning' | 'danger'} [props.variant='neutral']
 * @param {string} [props.className]
 * @param {import('react').ReactNode} props.children
 */
export function Badge({ variant = 'neutral', className, children, ...rest }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
