import { apiRequest } from '@/lib/apiClient';

/**
 * Push notifications API (/api/v1/admin/notifications).
 */
export const notificationsApi = {
  /**
   * @param {{ token: string, deviceLabel?: string }} payload
   */
  register(payload) {
    return apiRequest('/admin/notifications/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * @param {{ token: string }} payload
   */
  unregister(payload) {
    return apiRequest('/admin/notifications/unregister', {
      method: 'DELETE',
      body: JSON.stringify(payload),
    });
  },

  devices() {
    return apiRequest('/admin/notifications/devices', { method: 'GET' });
  },

  sendTest() {
    return apiRequest('/admin/notifications/test', { method: 'POST' });
  },

  /**
   * @param {{ enabled: boolean }} payload
   */
  updatePreferences(payload) {
    return apiRequest('/admin/notifications/preferences', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
