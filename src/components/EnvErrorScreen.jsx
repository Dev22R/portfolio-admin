import { AlertOctagon } from 'lucide-react';

/**
 * Shown at startup when required VITE_* environment variables are missing.
 */
export function EnvErrorScreen({ errors }) {
  return (
    <div className="bg-bg text-fg flex min-h-dvh items-center justify-center p-6">
      <div className="bg-surface border-danger/30 w-full max-w-lg rounded-2xl border p-6 shadow-lg">
        <div className="bg-danger/10 text-danger mb-4 flex h-12 w-12 items-center justify-center rounded-2xl">
          <AlertOctagon className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold">Configuration required</h1>
        <p className="text-fg-muted mt-1 text-sm">
          Please configure your environment variables before running the admin panel.
        </p>
        <ul className="bg-surface-muted mt-4 space-y-2 rounded-xl p-3.5 text-xs">
          {errors.map((err, idx) => (
            <li key={idx} className="font-mono leading-relaxed">
              • {err}
            </li>
          ))}
        </ul>
        <p className="text-fg-muted mt-4 text-xs">
          Copy <code className="font-mono">.env.example</code> to{' '}
          <code className="font-mono">.env</code> and restart the dev server.
        </p>
      </div>
    </div>
  );
}
