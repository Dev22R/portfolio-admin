import { cn } from '@/lib/utils';

/**
 * Clean empty state with subtle inline SVG illustration, icon, message, and optional action.
 */
export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div
      className={cn(
        'bg-surface border-border flex flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-10 text-center',
        className
      )}
    >
      <div className="relative mb-3 flex h-14 w-14 items-center justify-center">
        <svg
          viewBox="0 0 56 56"
          fill="none"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <rect
            x="4"
            y="4"
            width="48"
            height="48"
            rx="16"
            className="fill-surface-muted stroke-border"
            strokeWidth="1.5"
          />
          <circle cx="44" cy="12" r="3" className="fill-accent/30" />
        </svg>
        {Icon ? <Icon className="text-fg-muted relative z-10 h-6 w-6" aria-hidden="true" /> : null}
      </div>
      <h3 className="text-fg text-sm font-semibold">{title}</h3>
      {description ? (
        <p className="text-fg-muted mt-1 max-w-xs text-xs leading-relaxed">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
