import { Logo } from './Logo';
import { ColdStartBanner } from './ColdStartBanner';

/**
 * Branded splash/loading screen shown while verifying session on app launch.
 * Respects prefers-reduced-motion via .animate-splash-pulse.
 */
export function SplashScreen({ message = 'Checking your session...' }) {
  return (
    <div className="bg-bg bg-auth-mesh text-fg flex min-h-dvh flex-col">
      <ColdStartBanner />
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="animate-splash-pulse">
          <Logo size="xl" variant="mark" />
        </div>
        <h1 className="mt-4 text-base font-bold tracking-tight">
          Devendra Mukati Portfolio Admin
        </h1>
        <p className="text-fg-muted mt-1 text-xs">{message}</p>
      </div>
    </div>
  );
}
