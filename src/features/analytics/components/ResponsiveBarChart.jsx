import { formatNumber } from '@/lib/utils';

/**
 * Lightweight, responsive hand-built SVG horizontal bar chart styled with Tailwind.
 * Designed to stay crisp and readable down to 320px/360px viewports.
 *
 * @param {object} props
 * @param {Array<{ label: string, count: number }>} props.items
 * @param {string} props.title
 */
export function ResponsiveBarChart({ items = [], title }) {
  if (!items.length) {
    return <p className="text-fg-muted py-4 text-xs">No data for this period.</p>;
  }

  const maxCount = Math.max(...items.map((item) => Number(item.count) || 0), 1);

  return (
    <div className="space-y-2.5" role="img" aria-label={title}>
      {items.map((item, idx) => {
        const count = Number(item.count) || 0;
        const pct = Math.max(4, Math.round((count / maxCount) * 100));
        return (
          <div key={`${item.label}-${idx}`} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-fg truncate font-medium">{item.label || 'Direct / Unknown'}</span>
              <span className="text-fg-muted shrink-0 font-mono text-[11px]">
                {formatNumber(count)}
              </span>
            </div>
            <svg
              viewBox="0 0 100 6"
              preserveAspectRatio="none"
              className="h-2 w-full overflow-hidden rounded-full"
              aria-hidden="true"
            >
              <rect x="0" y="0" width="100" height="6" rx="3" className="fill-surface-muted" />
              <rect
                x="0"
                y="0"
                width={pct}
                height="6"
                rx="3"
                className="fill-accent transition-all duration-300"
              />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
