import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { SplashScreen } from '@/components/SplashScreen';

/**
 * Route guard that verifies httpOnly cookie session via /auth/me.
 * Preserves the intended return path when redirecting to /login.
 */
export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <SplashScreen />;
  }

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    const loginPath =
      returnTo && returnTo !== '/' ? `/login?redirect=${encodeURIComponent(returnTo)}` : '/login';
    return <Navigate to={loginPath} replace />;
  }

  return <Outlet />;
}
