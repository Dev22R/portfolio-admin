import { QueryClient } from '@tanstack/react-query';

/**
 * Shared TanStack Query client.
 * Never retries 4xx client errors; retries network and 5xx errors up to 2 times.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: true,
      retry(failureCount, error) {
        const status = error?.status ?? 0;
        if (status >= 400 && status < 500) {
          return false;
        }
        return failureCount < 2;
      },
    },
    mutations: {
      retry: false,
    },
  },
});
