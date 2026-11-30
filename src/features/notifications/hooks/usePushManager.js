import { useCallback, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import {
  deleteLocalFcmToken,
  getExistingFcmTokenSilently,
  getPushCapability,
  requestFcmToken,
  subscribeForegroundPush,
} from '@/lib/firebase';
import { useToast } from '@/components/ui/Toast';
import { notificationsApi } from '../api/notificationsApi';
import { isRecentLocalMessageAction } from '@/features/messages/hooks/useMessages';

export const DEVICES_QUERY_KEY = ['notifications', 'devices'];

/**
 * Manages Web Push capability, device registration, foreground FCM messages,
 * and unread badge/document title updates.
 */
export function usePushDevices(enabled = true) {
  return useQuery({
    queryKey: DEVICES_QUERY_KEY,
    queryFn: () => notificationsApi.devices(),
    enabled,
  });
}

export function usePushCapability() {
  const [capability, setCapability] = useState({
    supported: false,
    reason: null,
    permission: 'default',
    iosNeedsInstall: false,
    checked: false,
  });

  const refresh = useCallback(async () => {
    const res = await getPushCapability();
    setCapability({ ...res, checked: true });
    return res;
  }, []);

  useEffect(() => {
    let active = true;
    getPushCapability().then((res) => {
      if (active) {
        setCapability({ ...res, checked: true });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return { capability, refreshCapability: refresh };
}

export function useEnablePushMutation(onSuccessCallback) {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: async (deviceLabel) => {
      const token = await requestFcmToken();
      await notificationsApi.register({
        token,
        ...(deviceLabel ? { deviceLabel } : {}),
      });
      await notificationsApi.updatePreferences({ enabled: true }).catch(() => {});
      return token;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DEVICES_QUERY_KEY });
      showToast({
        title: 'Push notifications enabled',
        description: 'This device will receive new portfolio message alerts.',
        variant: 'success',
      });
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err) => {
      showToast({
        title: 'Could not enable push notifications',
        description: err?.message || 'Please check browser notification permissions.',
        variant: 'error',
      });
    },
  });
}

export function useTogglePushPreferenceMutation() {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: async (enabled) => {
      if (!enabled) {
        const token = await getExistingFcmTokenSilently();
        if (token) {
          await notificationsApi.unregister({ token }).catch(() => {});
          await deleteLocalFcmToken();
        }
      } else {
        const token = await requestFcmToken();
        await notificationsApi.register({ token });
      }
      return notificationsApi.updatePreferences({ enabled });
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: DEVICES_QUERY_KEY });
      showToast({
        title: res?.enabled ? 'Notifications turned on' : 'Notifications turned off',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Failed to update notification setting',
        description: err?.message || 'Please try again.',
        variant: 'error',
      });
    },
  });
}

export function useSendTestPushMutation() {
  const { showToast } = useToast();

  return useMutation({
    mutationFn: () => notificationsApi.sendTest(),
    onSuccess: (res) => {
      showToast({
        title: 'Test notification sent',
        description: `Delivered to ${res?.sentCount ?? 0} device(s).`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Test notification failed',
        description: err?.message || 'Ensure at least one device is registered.',
        variant: 'error',
      });
    },
  });
}

/**
 * Listens to foreground FCM messages and SW broadcasts when authenticated,
 * updates unread badge/tab title immediately, shows an in-app toast when appropriate,
 * and invalidates messages queries.
 */
export function useForegroundPushListener(isAuthenticated) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let unsubscribe = () => {};
    let active = true;

    const syncUnreadCount = (rawCount) => {
      const parsed = Number(rawCount);
      if (Number.isFinite(parsed) && parsed >= 0) {
        qc.setQueryData(['messages', 'unread-count'], (old) => ({
          ...(old || {}),
          meta: { ...(old?.meta || {}), unreadCount: parsed },
          pagination: { ...(old?.pagination || {}), total: parsed },
        }));
      }
      qc.invalidateQueries({ queryKey: ['messages'] });
    };

    const onSwMessage = (event) => {
      if (event?.data?.type === 'MESSAGES_CHANGED') {
        syncUnreadCount(event.data.unreadCount);
      }
    };

    if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }

    subscribeForegroundPush((payload) => {
      if (!active) return;
      const data = payload?.data || {};

      if (data.type === 'messages_changed') {
        syncUnreadCount(data.unreadCount);
        // Suppress duplicate toast on the acting device (5s window) and in silent mode
        if (!isRecentLocalMessageAction() && data.title && data.body) {
          showToast({
            title: data.title,
            description: data.body,
            variant: 'info',
            actionLabel: 'View',
            onAction: () => navigate('/messages'),
            duration: 5000,
          });
        }
        return;
      }

      const senderName = data.senderName || data.name || '';
      const title = senderName ? `New message from ${senderName}` : data.title || 'New message';
      const body = data.body || 'Tap View to open your inbox.';

      qc.invalidateQueries({ queryKey: ['messages'] });
      showToast({
        title,
        description: body,
        variant: 'info',
        actionLabel: 'View',
        onAction: () => navigate('/messages'),
        duration: 6500,
      });
    }).then((unsub) => {
      if (active) {
        unsubscribe = unsub;
      } else {
        unsub();
      }
    });

    return () => {
      active = false;
      unsubscribe();
      if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, [isAuthenticated, navigate, qc, showToast]);
}
