import { getApiBaseUrl, getBackendOriginUrl } from './env';

/**
 * Structured API error preserving backend error code, message, HTTP status, and requestId.
 */
export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {{ status?: number, code?: string, requestId?: string | null, details?: unknown }} [meta]
   */
  constructor(message, meta = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = meta.status ?? 0;
    this.code = meta.code ?? 'REQUEST_FAILED';
    this.requestId = meta.requestId ?? null;
    this.details = meta.details ?? null;
  }
}

let refreshPromise = null;
let unauthorizedHandler = null;
const coldStartListeners = new Set();
let activeSlowRequests = 0;

/**
 * Register a callback invoked when a 401 cannot be recovered via /auth/refresh.
 * @param {(() => void) | null} fn
 */
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

/**
 * Subscribe to cold-start waking-up state (>5s pending API request).
 * @param {(isWaking: boolean) => void} listener
 * @returns {() => void}
 */
export function subscribeColdStart(listener) {
  coldStartListeners.add(listener);
  return () => coldStartListeners.delete(listener);
}

function notifyColdStart(isWaking) {
  for (const listener of coldStartListeners) {
    listener(isWaking);
  }
}

/**
 * Single-flight refresh token request. Concurrent 401s share one POST /auth/refresh call.
 * @returns {Promise<boolean>}
 */
export async function refreshSessionOnce() {
  if (refreshPromise) return refreshPromise;

  const base = getApiBaseUrl();
  refreshPromise = fetch(`${base}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
    },
  })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

/**
 * Reset internal single-flight state (useful in unit tests).
 */
export function __resetApiClientForTests() {
  refreshPromise = null;
  activeSlowRequests = 0;
}

/**
 * Core HTTP client for all backend API requests.
 * - Uses httpOnly cookies (`credentials: 'include'`)
 * - Sends `X-Requested-With: XMLHttpRequest` CSRF header
 * - Retries once after single-flight `/auth/refresh` on 401
 * - Triggers cold-start banner after 5s wait
 *
 * @template T
 * @param {string} path - API path relative to /api/v1 (e.g. '/admin/messages')
 * @param {RequestInit & { timeoutMs?: number, skipAuthRefresh?: boolean }} [options]
 * @param {boolean} [retried=false]
 * @returns {Promise<T>}
 */
export async function apiRequest(path, options = {}, retried = false) {
  const {
    timeoutMs = 25000,
    skipAuthRefresh = false,
    headers: customHeaders,
    body,
    signal: externalSignal,
    ...restOptions
  } = options;

  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${base}${normalizedPath}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let markedSlow = false;
  const coldStartTimer = setTimeout(() => {
    markedSlow = true;
    activeSlowRequests += 1;
    if (activeSlowRequests === 1) {
      notifyColdStart(true);
    }
  }, 5000);

  const forwardAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', forwardAbort, { once: true });
    }
  }

  let response;
  try {
    response = await fetch(url, {
      credentials: 'include',
      ...restOptions,
      body,
      signal: controller.signal,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        'X-Requested-With': 'XMLHttpRequest',
        ...(customHeaders || {}),
      },
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError(
        'Request timed out. The server may still be waking up — please retry.',
        { status: 0, code: 'TIMEOUT' }
      );
    }
    throw new ApiError('Network error. Check your internet connection.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timeoutId);
    clearTimeout(coldStartTimer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', forwardAbort);
    }
    if (markedSlow) {
      activeSlowRequests = Math.max(0, activeSlowRequests - 1);
      if (activeSlowRequests === 0) {
        notifyColdStart(false);
      }
    }
  }

  // Handle 401 with single-flight refresh (skip for login/forgot/reset/refresh/logout)
  const isAuthMutation =
    normalizedPath === '/auth/login' ||
    normalizedPath === '/auth/refresh' ||
    normalizedPath === '/auth/logout' ||
    normalizedPath === '/auth/forgot-password' ||
    normalizedPath === '/auth/reset-password';

  if (response.status === 401 && !retried && !skipAuthRefresh && !isAuthMutation) {
    const refreshed = await refreshSessionOnce();
    if (refreshed) {
      return apiRequest(path, options, true);
    }
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new ApiError('Your session has expired. Please sign in again.', {
      status: 401,
      code: 'UNAUTHORIZED',
      requestId: response.headers?.get('x-request-id') || null,
    });
  }

  if (response.status === 401 && retried && unauthorizedHandler) {
    unauthorizedHandler();
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errObj = payload?.error || {};
    const requestId =
      errObj.requestId ||
      payload?.requestId ||
      response.headers?.get('x-request-id') ||
      null;
    throw new ApiError(
      errObj.message || payload?.message || `Request failed (${response.status})`,
      {
        status: response.status,
        code: errObj.code || `HTTP_${response.status}`,
        requestId,
        details: errObj.details ?? null,
      }
    );
  }

  return payload;
}

/**
 * Probe backend health/ready endpoints (/health, /ready).
 * @param {'/health' | '/ready'} endpoint
 */
export async function probeBackendHealth(endpoint) {
  const origin = getBackendOriginUrl();
  const url = `${origin}${endpoint}`;
  const start = performance.now();
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  const latencyMs = Math.round(performance.now() - start);
  const data = await res.json().catch(() => ({}));
  return {
    ok: res.ok,
    status: res.status,
    latencyMs,
    data,
  };
}
