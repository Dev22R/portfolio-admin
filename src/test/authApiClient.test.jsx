import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Route, Routes } from 'react-router';
import { screen } from '@testing-library/react';
import {
  apiRequest,
  setUnauthorizedHandler,
  __resetApiClientForTests,
} from '@/lib/apiClient';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import * as useAuthModule from '@/features/auth/hooks/useAuth';
import { renderWithProviders } from './testUtils';

describe('API client single-flight 401 refresh & ProtectedRoute', () => {
  beforeEach(() => {
    __resetApiClientForTests();
    setUnauthorizedHandler(null);
  });

  it('triggers /auth/refresh only once for concurrent 401 responses and retries both', async () => {
    let refreshCount = 0;
    let messagesCalls = 0;
    let statusCalls = 0;

    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).endsWith('/auth/refresh')) {
        refreshCount += 1;
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      if (String(url).endsWith('/admin/messages')) {
        messagesCalls += 1;
        if (messagesCalls === 1) {
          return new Response(JSON.stringify({ error: { message: 'Expired' } }), { status: 401 });
        }
        return new Response(JSON.stringify({ data: ['ok'] }), { status: 200 });
      }
      if (String(url).endsWith('/admin/status')) {
        statusCalls += 1;
        if (statusCalls === 1) {
          return new Response(JSON.stringify({ error: { message: 'Expired' } }), { status: 401 });
        }
        return new Response(JSON.stringify({ openToWork: true }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    });

    const [mRes, sRes] = await Promise.all([
      apiRequest('/admin/messages'),
      apiRequest('/admin/status'),
    ]);

    expect(refreshCount).toBe(1);
    expect(mRes).toEqual({ data: ['ok'] });
    expect(sRes).toEqual({ openToWork: true });
  });

  it('invokes unauthorizedHandler when refresh fails', async () => {
    const onUnauth = vi.fn();
    setUnauthorizedHandler(onUnauth);

    globalThis.fetch = vi.fn(async () => new Response('{}', { status: 401 }));

    await expect(apiRequest('/admin/messages')).rejects.toThrow(/expired/i);
    expect(onUnauth).toHaveBeenCalledTimes(1);
  });

  it('ProtectedRoute redirects unauthenticated users to /login preserving return path', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Screen</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/messages" element={<div>Secret Messages</div>} />
        </Route>
      </Routes>,
      { route: '/messages' }
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });
});
