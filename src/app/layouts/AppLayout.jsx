import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  BellRing,
  Moon,
  Sun,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from 'lucide-react';
import { useTheme } from '@/app/ThemeContext';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { statusApi } from '@/features/home/api/statusApi';
import { messagesApi } from '@/features/messages/api/messagesApi';
import { extractUnreadCount } from '@/features/messages/hooks/useMessages';
import {
  useEnablePushMutation,
  useForegroundPushListener,
  usePushCapability,
} from '@/features/notifications/hooks/usePushManager';
import { env } from '@/lib/env';
import { cn } from '@/lib/utils';
import { ColdStartBanner } from '@/components/ColdStartBanner';
import { Logo } from '@/components/Logo';
import { BottomNav, NAV_ITEMS, isNavItemActive, navigateWithTransition } from './BottomNav';

const ROUTE_TITLES = [
  { prefix: '/messages', title: 'Messages' },
  { prefix: '/analytics', title: 'Analytics' },
  { prefix: '/emails', title: 'Emails' },
  { prefix: '/settings', title: 'Settings' },
  { prefix: '/', title: 'Home' },
];

function getPageTitle(pathname) {
  const found = ROUTE_TITLES.find((r) =>
    r.prefix === '/' ? pathname === '/' : pathname.startsWith(r.prefix)
  );
  return found ? found.title : 'Home';
}

/**
 * Main authenticated application shell:
 * - Mobile (<1024px): frosted sticky top bar with compact Logo + fixed 5-item BottomNav
 * - Desktop (>=1024px): collapsible left sidebar with full Logo lockup + max-width container
 */
export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { admin, isAuthenticated, logout } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useForegroundPushListener(isAuthenticated);

  const { capability, refreshCapability } = usePushCapability();
  const enablePush = useEnablePushMutation(() => {
    void refreshCapability();
  });

  const unreadQuery = useQuery({
    queryKey: ['messages', 'unread-count'],
    queryFn: () => messagesApi.list({ status: 'new', page: 1, limit: 1 }),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
  const unreadCount = extractUnreadCount(unreadQuery.data);

  const statusQuery = useQuery({
    queryKey: ['status'],
    queryFn: () => statusApi.getStatus(),
    enabled: isAuthenticated,
    staleTime: 60_000,
    retry: false,
  });
  const openToWork = Boolean(statusQuery.data?.openToWork);

  const pageTitle = getPageTitle(location.pathname);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  useEffect(() => {
    const prefix = unreadCount > 0 ? `(${unreadCount}) ` : '';
    document.title =
      pageTitle === 'Home'
        ? `${prefix}${env.siteName}`
        : `${prefix}${pageTitle} - ${env.siteName}`;
  }, [pageTitle, unreadCount]);

  useEffect(() => {
    const isFormField = (el) => {
      if (!el || !(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (tag === 'INPUT') {
        const type = el.getAttribute('type') || 'text';
        return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
      }
      return el.isContentEditable;
    };

    const onFocusIn = (e) => {
      if (window.innerWidth < 1024 && isFormField(e.target)) {
        setKeyboardOpen(true);
      }
    };
    const onFocusOut = () => {
      setTimeout(() => {
        if (!isFormField(document.activeElement)) {
          setKeyboardOpen(false);
        }
      }, 120);
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  const handleBellClick = () => {
    if (capability.supported && capability.permission === 'default') {
      enablePush.mutate(undefined);
    } else {
      navigateWithTransition(navigate, '/settings');
    }
  };

  return (
    <div className="bg-bg text-fg flex min-h-dvh">
      <a
        href="#main-content"
        className="focus:bg-accent focus:text-accent-fg sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:px-4 focus:py-2 focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>

      {/* Desktop Collapsible Sidebar (>=1024px) */}
      <aside
        aria-label="Sidebar navigation"
        className={cn(
          'bg-surface border-border sticky top-0 hidden h-dvh shrink-0 flex-col border-r transition-[width] duration-200 lg:flex',
          sidebarCollapsed ? 'w-[78px]' : 'w-68'
        )}
      >
        <div className="border-border flex h-16 items-center justify-between gap-2 border-b px-3.5">
          {!sidebarCollapsed ? (
            <Logo size="sm" variant="full" />
          ) : (
            <div className="mx-auto">
              <Logo size="sm" variant="mark" />
            </div>
          )}

          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="text-fg-muted hover:bg-surface-muted hover:text-fg flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {sidebarCollapsed ? (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="text-fg-muted hover:bg-surface-muted hover:text-fg flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="px-3.5 pt-3">
            <div className="bg-surface-muted/70 border-border flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[11px] font-medium">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  openToWork ? 'bg-success animate-pulse' : 'bg-fg-muted/50'
                )}
                aria-hidden="true"
              />
              <span className="text-fg-muted truncate">
                {openToWork ? 'Portfolio: Open to work' : 'Portfolio: Private'}
              </span>
            </div>
          </div>
        )}

        <nav className="flex-1 space-y-1 p-3" aria-label="Primary desktop navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(location.pathname, item);
            const showBadge = item.to === '/messages' && unreadCount > 0;

            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigateWithTransition(navigate, item.to)}
                aria-current={active ? 'page' : undefined}
                title={sidebarCollapsed ? item.label : undefined}
                className={cn(
                  'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                  active
                    ? 'bg-accent/10 text-accent font-semibold'
                    : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
                  sidebarCollapsed && 'justify-center px-0'
                )}
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.2 : 1.85} aria-hidden="true" />
                {!sidebarCollapsed ? (
                  <>
                    <span className="flex-1 text-left">{item.label}</span>
                    {showBadge ? (
                      <span className="bg-accent text-accent-fg rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    ) : null}
                  </>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-border space-y-2 border-t p-3">
          {!sidebarCollapsed && admin?.email ? (
            <p className="text-fg-muted truncate px-2 text-xs">{admin.email}</p>
          ) : null}
          <div className={cn('flex items-center gap-2', sidebarCollapsed && 'flex-col')}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="text-fg-muted hover:bg-surface-muted hover:text-fg flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-2 text-xs font-medium"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
              {!sidebarCollapsed ? <span>{theme === 'dark' ? 'Light' : 'Dark'}</span> : null}
            </button>
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              className="text-fg-muted hover:bg-danger/10 hover:text-danger flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-2 text-xs font-medium"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {!sidebarCollapsed ? <span>Logout</span> : null}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <ColdStartBanner />

        {/* Mobile/Tablet Frosted Sticky Top Bar (<1024px) */}
        <header className="bg-surface/85 border-border sticky top-0 z-30 border-b px-3 pt-[env(safe-area-inset-top)] backdrop-blur-lg lg:hidden">
          <div className="flex h-14 items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <Logo size="xs" variant="mark" />
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold tracking-tight">{pageTitle}</h1>
                <p className="text-fg-muted flex items-center gap-1.5 truncate text-[10px] font-medium">
                  <span
                    className={cn(
                      'inline-block h-1.5 w-1.5 shrink-0 rounded-full',
                      openToWork ? 'bg-success' : 'bg-fg-muted/50'
                    )}
                    aria-hidden="true"
                  />
                  <span>DM Admin</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="text-fg-muted hover:bg-surface-muted hover:text-fg flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl"
              >
                {theme === 'dark' ? (
                  <Sun className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Moon className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={handleBellClick}
                aria-label="Notification settings"
                className="text-fg-muted hover:bg-surface-muted hover:text-fg relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl"
              >
                {capability.permission === 'granted' ? (
                  <BellRing className="text-accent h-5 w-5" aria-hidden="true" />
                ) : (
                  <Bell className="h-5 w-5" aria-hidden="true" />
                )}
                {unreadCount > 0 ? (
                  <span
                    aria-hidden="true"
                    className="bg-danger ring-surface absolute top-2.5 right-2.5 h-2 w-2 rounded-full ring-2"
                  />
                ) : null}
              </button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6 lg:pb-8"
        >
          <div key={location.pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      <BottomNav unreadCount={unreadCount} hidden={keyboardOpen} />
    </div>
  );
}
