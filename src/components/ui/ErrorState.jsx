import { useState } from 'react';
import { AlertCircle, Check, Copy, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/lib/utils';

/**
 * Reusable error panel with retry action and optional "copy details" for requestId.
 */
export function ErrorState({
  title = 'Something went wrong',
  error,
  onRetry,
  className,
}) {
  const [copied, setCopied] = useState(false);
  const message =
    error?.message || 'Unable to load data right now. Please try again.';
  const requestId = error?.requestId;
  const code = error?.code;

  const handleCopy = async () => {
    const details = JSON.stringify(
      {
        code: code || 'UNKNOWN',
        message,
        requestId: requestId || null,
        status: error?.status || null,
      },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(details);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div
      role="alert"
      className={cn(
        'bg-surface border-danger/30 flex flex-col items-center justify-center rounded-2xl border p-6 text-center',
        className
      )}
    >
      <div className="bg-danger/10 text-danger mb-3 flex h-11 w-11 items-center justify-center rounded-2xl">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-fg text-sm font-semibold">{title}</h3>
      <p className="text-fg-muted mt-1 max-w-md text-xs leading-relaxed">{message}</p>
      {requestId ? (
        <p className="text-fg-muted mt-1.5 font-mono text-[11px]">Request ID: {requestId}</p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {onRetry ? (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        ) : null}
        {error ? (
          <Button variant="ghost" size="sm" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Copied details
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy details
              </>
            )}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
