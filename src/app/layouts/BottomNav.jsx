import { Home, MessageSquare, BarChart3, Mail, Settings } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { cn } from '@/lib/utils';

export const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/messages', label: 'Messages', icon: MessageSquare },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/emails', label: 'Emails', icon: Mail },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function isNavItemActive(pathname, item) {
  if (item.end) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function navigateWithTransition(navigate, to) {
  if (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    document.startViewTransition(() => {
      navigate(to);
    });
  } else {
    navigate(to);
  }
}

/**
 * Fixed mobile/tablet bottom navigation bar with exactly 5 items,
 * sliding active pill indicator, 44x44px minimum touch targets, unread badge, and safe-area padding.
 */
export function BottomNav({ unreadCount = 0, hidden = false }) {
  const location = useLocation();
  const navigate = useNavigate();

  if (hidden) return null;

  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => isNavItemActive(location.pathname, item))
  );

  return (
    <nav
      aria-label="Primary mobile navigation"
      className={cn(
        'bg-surface/90 border-border fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-lg lg:hidden',
        'pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.12)]'
      )}
    >
      <div className="relative mx-auto max-w-lg px-1 py-1">
        {/* Sliding active indicator pill */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] transition-transform duration-300 ease-out"
          style={{ transform: `translateX(${activeIndex * 100}%)` }}
        >
          <div className="bg-accent/10 mx-auto h-full w-14 rounded-2xl" />
        </div>

        <ul className="relative z-10 grid grid-cols-5 items-stretch">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(location.pathname, item);
            const showBadge = item.to === '/messages' && unreadCount > 0;

            return (
              <li key={item.to} className="flex justify-center">
                <button
                  type="button"
                  onClick={() => navigateWithTransition(navigate, item.to)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-11 min-w-11 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-medium transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    active ? 'text-accent font-semibold' : 'text-fg-muted hover:text-fg'
                  )}
                >
                  <span className="relative flex items-center justify-center">
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.85} aria-hidden="true" />
                    {showBadge ? (
                      <span
                        aria-label={`${unreadCount} unread messages`}
                        className="bg-accent text-accent-fg absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums shadow-xs"
                      >
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
