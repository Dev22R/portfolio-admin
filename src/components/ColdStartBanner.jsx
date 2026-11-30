import { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { subscribeColdStart } from '@/lib/apiClient';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Displays a non-blocking banner when backend requests take >5s (e.g. Render free-tier cold start).
 */
export function ColdStartBanner() {
  const [isWaking, setIsWaking] = useState(false);
  const qc = useQueryClient();

  useEffect(() => subscribeColdStart(setIsWaking), []);

  if (!isWaking) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-warning/15 border-warning/30 text-fg flex items-center justify-between gap-3 border-b px-4 py-2.5 text-xs"
    >
      <div className="flex items-center gap-2">
        <Loader2 className="text-warning h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        <span className="font-medium">Server is waking up, please wait...</span>
      </div>
      <button
        type="button"
        onClick={() => qc.invalidateQueries()}
        className="text-accent inline-flex cursor-pointer items-center gap-1 font-semibold hover:underline"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}
