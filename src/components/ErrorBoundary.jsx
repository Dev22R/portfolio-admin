import { Component } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from './ui/Button';
import { Logo } from './Logo';

/**
 * Global React Error Boundary catching unexpected render errors.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-bg bg-auth-mesh text-fg flex min-h-dvh flex-col items-center justify-center p-6 text-center">
          <Logo size="lg" variant="mark" className="mb-4" />
          <h1 className="text-xl font-bold tracking-tight">Something went wrong</h1>
          <p className="text-fg-muted mt-2 max-w-md text-sm">
            An unexpected interface error occurred in Devendra Mukati Portfolio Admin. Reloading
            usually resolves this.
          </p>
          <div className="mt-6 flex gap-3">
            <Button onClick={() => window.location.reload()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Reload app
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
