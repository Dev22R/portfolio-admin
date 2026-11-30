import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const VARIANTS = {
  primary:
    'bg-accent text-accent-fg hover:bg-accent-hover shadow-xs focus-visible:ring-accent',
  secondary:
    'bg-surface-muted text-fg border border-border hover:bg-border/60 focus-visible:ring-accent',
  outline:
    'bg-transparent text-fg border border-border hover:bg-surface-muted focus-visible:ring-accent',
  ghost: 'bg-transparent text-fg-muted hover:text-fg hover:bg-surface-muted focus-visible:ring-accent',
  danger: 'bg-danger text-white hover:opacity-90 shadow-xs focus-visible:ring-danger',
};

const SIZES = {
  sm: 'min-h-9 px-3 text-xs rounded-lg gap-1.5',
  md: 'min-h-11 px-4 text-sm rounded-xl gap-2',
  lg: 'min-h-12 px-5 text-base rounded-xl gap-2',
  icon: 'h-11 w-11 rounded-xl p-0',
};

/**
 * Reusable accessible button primitive.
 * @param {object} props
 * @param {'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'} [props.variant='primary']
 * @param {'sm' | 'md' | 'lg' | 'icon'} [props.size='md']
 * @param {boolean} [props.loading=false]
 * @param {boolean} [props.fullWidth=false]
 * @param {string} [props.className]
 * @param {import('react').ReactNode} props.children
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled = false,
  type = 'button',
  className,
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
        'disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        fullWidth && 'w-full',
        className
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
