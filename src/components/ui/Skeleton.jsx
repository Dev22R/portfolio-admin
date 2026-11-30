import { cn } from '@/lib/utils';

/**
 * Animated loading placeholder block.
 */
export function Skeleton({ className }) {
  return (
    <div
      className={cn('bg-surface-muted animate-pulse rounded-xl', className)}
      aria-hidden="true"
    />
  );
}

/**
 * Standard card skeleton for list/dashboard loading states.
 */
export function SkeletonCard({ lines = 3, className }) {
  return (
    <div
      className={cn('bg-surface border-border space-y-3 rounded-2xl border p-4', className)}
      aria-hidden="true"
    >
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton key={idx} className={cn('h-3.5', idx === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}
