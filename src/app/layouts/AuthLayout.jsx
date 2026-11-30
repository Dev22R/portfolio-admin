import { Outlet } from 'react-router';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/app/ThemeContext';
import { Logo } from '@/components/Logo';

/**
 * Centered premium layout for login and forgot-password routes with subtle CSS mesh.
 */
export function AuthLayout() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="bg-bg bg-auth-mesh text-fg flex min-h-dvh flex-col">
      <a
        href="#auth-main"
        className="focus:bg-accent focus:text-accent-fg sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:px-4 focus:py-2 focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>

      <header className="flex items-center justify-between px-4 py-4 pt-[calc(1rem+env(safe-area-inset-top))] sm:px-6">
        <Logo size="sm" variant="full" />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="text-fg-muted hover:bg-surface-muted hover:text-fg flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl transition-colors"
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Moon className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </header>

      <main
        id="auth-main"
        className="flex flex-1 items-center justify-center px-4 pb-10 sm:px-6"
      >
        <div className="animate-page-enter w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
