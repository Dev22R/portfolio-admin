import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/Logo';

/**
 * 404 Not Found screen.
 */
export function NotFoundPage() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center p-6 text-center">
      <Logo size="lg" variant="mark" className="mb-4 opacity-80" />
      <p className="text-accent font-mono text-xs font-semibold uppercase tracking-widest">404</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="text-fg-muted mt-1.5 max-w-sm text-sm">
        This route does not exist in Devendra Mukati Portfolio Admin.
      </p>
      <Link to="/" className="mt-5">
        <Button>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
