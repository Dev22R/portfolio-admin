import { apiRequest } from '@/lib/apiClient';

/**
 * Portfolio home status API (/api/v1/admin/status & public /status fallback).
 */
export const statusApi = {
  /**
   * Fetch current status. Tries /admin/status first, falling back to public /status if needed.
   */
  async getStatus() {
    try {
      return await apiRequest('/admin/status', { method: 'GET' });
    } catch (err) {
      if (err?.status === 404) {
        return apiRequest('/status', { method: 'GET' });
      }
      throw err;
    }
  },

  /**
   * @param {{ currentCompany: string, currentRole: string, openToWorkText: string }} payload
   */
  updateDetails(payload) {
    return apiRequest('/admin/status', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  /**
   * @param {{ openToWork: boolean }} payload
   */
  toggleOpenToWork(payload) {
    return apiRequest('/admin/status/open-to-work', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
