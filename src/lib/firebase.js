import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, getToken, deleteToken, isSupported, onMessage } from 'firebase/messaging';
import { env, isFirebaseConfigured } from './env';
import { isIosDevice, isStandalonePwa } from './utils';

let messagingInstance = null;

/**
 * Determine current browser push capability and permission state.
 * @returns {Promise<{ supported: boolean, reason: string | null, permission: NotificationPermission | 'unsupported', iosNeedsInstall: boolean }>}
 */
export async function getPushCapability() {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return {
      supported: false,
      reason: 'This browser does not support Web Push notifications.',
      permission: 'unsupported',
      iosNeedsInstall: false,
    };
  }

  const iosNeedsInstall = isIosDevice() && !isStandalonePwa();
  if (iosNeedsInstall) {
    return {
      supported: false,
      reason: 'Add to Home Screen to enable notifications on iPhone/iPad (iOS 16.4+).',
      permission: Notification.permission,
      iosNeedsInstall: true,
    };
  }

  if (!isFirebaseConfigured) {
    return {
      supported: false,
      reason: 'Firebase Web Push environment variables are not configured.',
      permission: Notification.permission,
      iosNeedsInstall: false,
    };
  }

  try {
    const supported = await isSupported();
    if (!supported) {
      return {
        supported: false,
        reason: 'Firebase Cloud Messaging is not supported in this browser.',
        permission: Notification.permission,
        iosNeedsInstall: false,
      };
    }
  } catch {
    return {
      supported: false,
      reason: 'Unable to initialize messaging support check.',
      permission: Notification.permission,
      iosNeedsInstall: false,
    };
  }

  return {
    supported: true,
    reason: null,
    permission: Notification.permission,
    iosNeedsInstall: false,
  };
}

async function getMessagingInstance() {
  if (messagingInstance) return messagingInstance;
  if (!isFirebaseConfigured) return null;
  const supported = await isSupported().catch(() => false);
  if (!supported) return null;

  const app = getApps().length ? getApps()[0] : initializeApp({
    apiKey: env.firebase.apiKey,
    authDomain: env.firebase.authDomain,
    projectId: env.firebase.projectId,
    messagingSenderId: env.firebase.messagingSenderId,
    appId: env.firebase.appId,
  });

  messagingInstance = getMessaging(app);
  return messagingInstance;
}

/**
 * Request notification permission (if needed) and return the FCM registration token.
 * @returns {Promise<string>}
 */
export async function requestFcmToken() {
  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();

  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Notifications are blocked in your browser settings.'
        : 'Notification permission was dismissed.'
    );
  }

  const messaging = await getMessagingInstance();
  if (!messaging) {
    throw new Error('Firebase Messaging is unavailable.');
  }

  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
    scope: '/',
  });

  const token = await getToken(messaging, {
    vapidKey: env.firebase.vapidKey,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    throw new Error('Could not obtain a push token from Firebase.');
  }

  return token;
}

/**
 * Get an existing FCM token silently (only when permission is already granted).
 * @returns {Promise<string | null>}
 */
export async function getExistingFcmTokenSilently() {
  if (typeof window === 'undefined' || !('Notification' in window)) return null;
  if (Notification.permission !== 'granted' || !isFirebaseConfigured) return null;
  try {
    return await requestFcmToken();
  } catch {
    return null;
  }
}

/**
 * Delete the local FCM token from Firebase.
 */
export async function deleteLocalFcmToken() {
  try {
    const messaging = await getMessagingInstance();
    if (messaging) {
      await deleteToken(messaging);
    }
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Subscribe to foreground FCM messages.
 * @param {(payload: any) => void} callback
 * @returns {Promise<() => void>}
 */
export async function subscribeForegroundPush(callback) {
  const messaging = await getMessagingInstance();
  if (!messaging) return () => {};
  return onMessage(messaging, callback);
}
