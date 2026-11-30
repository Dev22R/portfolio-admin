import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { setUnauthorizedHandler } from '@/lib/apiClient';
import { deleteLocalFcmToken, getExistingFcmTokenSilently } from '@/lib/firebase';
import { authApi } from '../api/authApi';
import { notificationsApi } from '@/features/notifications/api/notificationsApi';

const AuthContext = createContext(null);

export const AUTH_QUERY_KEY = ['auth', 'me'];

/**
 * Provides authenticated admin session state via httpOnly cookie /auth/me.
 * Never stores tokens in localStorage or sessionStorage.
 */
export function AuthProvider({ children }) {
  const qc = useQueryClient();

  const meQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      const res = await authApi.me();
      return res?.admin ?? null;
    },
    retry: (failureCount, error) => {
      if (error?.status === 401 || error?.status === 403) return false;
      return failureCount < 1;
    },
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    setUnauthorizedHandler(() => {
      qc.setQueryData(AUTH_QUERY_KEY, null);
    });
    return () => setUnauthorizedHandler(null);
  }, [qc]);

  const syncPushOnLogin = useCallback(async () => {
    try {
      const token = await getExistingFcmTokenSilently();
      if (token) {
        await notificationsApi.register({ token });
      }
    } catch {
      // Push sync is best-effort and must never block login
    }
  }, []);

  const login = useCallback(
    async (credentials) => {
      const res = await authApi.login(credentials);
      const admin = res?.admin ?? null;
      qc.setQueryData(AUTH_QUERY_KEY, admin);
      void syncPushOnLogin();
      return admin;
    },
    [qc, syncPushOnLogin]
  );

  const logout = useCallback(async () => {
    try {
      const token = await getExistingFcmTokenSilently();
      if (token) {
        await notificationsApi.unregister({ token }).catch(() => {});
        await deleteLocalFcmToken();
      }
    } catch {
      // Continue logout even if push unregister fails
    }

    try {
      await authApi.logout();
    } catch {
      // Clear local session state even if server call fails
    } finally {
      qc.setQueryData(AUTH_QUERY_KEY, null);
      qc.clear();
    }
  }, [qc]);

  const value = useMemo(
    () => ({
      admin: meQuery.data ?? null,
      isAuthenticated: Boolean(meQuery.data),
      isLoading: meQuery.isLoading,
      isError: meQuery.isError,
      error: meQuery.error,
      refetchSession: meQuery.refetch,
      login,
      logout,
    }),
    [
      meQuery.data,
      meQuery.isLoading,
      meQuery.isError,
      meQuery.error,
      meQuery.refetch,
      login,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
