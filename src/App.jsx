import { RouterProvider } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { getEnvErrors } from '@/lib/env';
import { ThemeProvider } from '@/app/ThemeContext';
import { AuthProvider } from '@/features/auth/hooks/useAuth';
import { ToastProvider } from '@/components/ui/Toast';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OfflineBanner } from '@/components/OfflineBanner';
import { EnvErrorScreen } from '@/components/EnvErrorScreen';
import { router } from '@/app/router';

export function App() {
  const envErrors = getEnvErrors();
  if (envErrors.length > 0) {
    return <EnvErrorScreen errors={envErrors} />;
  }

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <AuthProvider>
              <OfflineBanner />
              <RouterProvider router={router} />
            </AuthProvider>
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
