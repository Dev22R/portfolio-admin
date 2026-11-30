import { cn } from '@/lib/utils';

/**
 * Surface card container with subtle border, layered elevation, and rounded corners.
 */
export function Card({ className, children, ...rest }) {
  return (
    <div
      className={cn(
        'bg-surface border-border rounded-2xl border shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_16px_-8px_rgba(15,23,42,0.06)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35)] transition-colors',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...rest }) {
  return (
    <div className={cn('flex items-start justify-between gap-3 p-4 sm:p-5', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...rest }) {
  return (
    <h2 className={cn('text-fg text-base font-semibold tracking-tight', className)} {...rest}>
      {children}
    </h2>
  );
}

export function CardDescription({ className, children, ...rest }) {
  return (
    <p className={cn('text-fg-muted mt-0.5 text-sm', className)} {...rest}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...rest }) {
  return (
    <div className={cn('px-4 pb-4 sm:px-5 sm:pb-5', className)} {...rest}>
      {children}
    </div>
  );
}

/**
 * Metric stat card with tabular numerals and optional inline SVG sparkline.
 */
export function StatCard({
  label,
  value,
  icon: Icon,
  iconClassName = 'text-accent bg-accent/10',
  sparkPoints,
  hint,
  className,
}) {
  return (
    <Card className={cn('p-4', className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-fg-muted truncate text-xs font-medium">{label}</p>
          <p className="text-fg mt-1.5 text-2xl font-bold tracking-tight tabular-nums">{value}</p>
          {hint ? <p className="text-fg-muted mt-0.5 text-[11px]">{hint}</p> : null}
        </div>
        {Icon ? (
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              iconClassName
            )}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
      </div>

      {Array.isArray(sparkPoints) && sparkPoints.length > 1 ? (
        <svg
          viewBox="0 0 100 22"
          preserveAspectRatio="none"
          className="mt-3 h-5 w-full overflow-visible"
          aria-hidden="true"
        >
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-accent/70"
            points={sparkPoints
              .map((val, idx) => {
                const max = Math.max(...sparkPoints, 1);
                const min = Math.min(...sparkPoints, 0);
                const span = Math.max(max - min, 1);
                const x = (idx / (sparkPoints.length - 1)) * 100;
                const y = 19 - ((val - min) / span) * 16;
                return `${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ')}
          />
        </svg>
      ) : null}
    </Card>
  );
}
