/**
 * Runtime environment configuration and startup validation.
 * Only public VITE_* variables are read here; never store secrets in frontend env.
 */

const rawEnv = import.meta.env || {};

const PLACEHOLDER_VALUES = new Set([
  '',
  'your-firebase-api-key',
  'your-project.firebaseapp.com',
  'your-project-id',
  '123456789012',
  '1:123456789012:web:abcdef123456',
  'your-public-vapid-key',
]);

function readVar(key, fallback = '') {
  const value = rawEnv[key];
  return typeof value === 'string' ? value.trim() : fallback;
}

export const env = {
  apiUrl: readVar('VITE_API_URL', rawEnv.MODE === 'test' ? '/api/v1' : ''),
  siteName: readVar('VITE_SITE_NAME', 'Devendra Mukati Portfolio Admin'),
  firebase: {
    apiKey: readVar('VITE_FIREBASE_API_KEY'),
    authDomain: readVar('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: readVar('VITE_FIREBASE_PROJECT_ID'),
    messagingSenderId: readVar('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    appId: readVar('VITE_FIREBASE_APP_ID'),
    vapidKey: readVar('VITE_FIREBASE_VAPID_KEY'),
  },
  appVersion: rawEnv.VITE_APP_VERSION || '1.0.0',
  mode: rawEnv.MODE || 'development',
};

/**
 * Validate required environment variables at startup.
 * @returns {string[]} List of missing/invalid variable descriptions.
 */
export function getEnvErrors() {
  const errors = [];
  if (!env.apiUrl) {
    errors.push(
      'VITE_API_URL is missing. Set it to /api/v1 (proxy mode) or https://your-backend.onrender.com/api/v1.'
    );
  }
  return errors;
}

/**
 * Whether all public Firebase Web Push variables are configured (non-placeholder).
 */
export const isFirebaseConfigured = Boolean(
  env.firebase.apiKey &&
    !PLACEHOLDER_VALUES.has(env.firebase.apiKey) &&
    env.firebase.projectId &&
    !PLACEHOLDER_VALUES.has(env.firebase.projectId) &&
    env.firebase.messagingSenderId &&
    !PLACEHOLDER_VALUES.has(env.firebase.messagingSenderId) &&
    env.firebase.appId &&
    !PLACEHOLDER_VALUES.has(env.firebase.appId) &&
    env.firebase.vapidKey &&
    !PLACEHOLDER_VALUES.has(env.firebase.vapidKey)
);

/**
 * Derive the normalized API base URL (ending at /api/v1) and root origin for /health & /ready.
 */
export function getApiBaseUrl() {
  const clean = env.apiUrl.replace(/\/+$/, '');
  if (!clean) return '/api/v1';
  return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;
}

export function getBackendOriginUrl() {
  const base = getApiBaseUrl();
  if (base.startsWith('/')) return '';
  return base.replace(/\/api\/v1$/, '');
}
