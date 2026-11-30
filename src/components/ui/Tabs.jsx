import { cn } from '@/lib/utils';

/**
 * Accessible horizontal tabs with pill active indicator.
 * @param {object} props
 * @param {Array<{ id: string, label: string, badge?: string | number }>} props.tabs
 * @param {string} props.activeTab
 * @param {(id: string) => void} props.onChange
 * @param {string} [props.className]
 */
export function Tabs({ tabs, activeTab, onChange, className }) {
  return (
    <div
      role="tablist"
      className={cn(
        'bg-surface-muted border-border flex gap-1 overflow-x-auto rounded-2xl border p-1',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'min-h-10 flex-1 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:flex-none sm:text-sm',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              isActive
                ? 'bg-surface text-fg shadow-2xs'
                : 'text-fg-muted hover:text-fg'
            )}
          >
            <span>{tab.label}</span>
            {tab.badge != null ? (
              <span
                className={cn(
                  'ml-1.5 inline-flex rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                  isActive ? 'bg-accent/15 text-accent' : 'bg-border text-fg-muted'
                )}
              >
                {tab.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
