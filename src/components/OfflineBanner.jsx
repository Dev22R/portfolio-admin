import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/**
 * Global offline banner shown whenever browser loses network connectivity.
 */
export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="bg-danger text-white sticky top-0 z-50 flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>You are offline. Changes may not sync until connection returns.</span>
    </div>
  );
}
