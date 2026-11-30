import { apiRequest } from '@/lib/apiClient';

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

/**
 * Email delivery logs and stats API (/api/v1/admin/emails).
 */
export const emailsApi = {
  /**
   * @param {{ page?: number, limit?: number, type?: string, status?: string, search?: string, from?: string, to?: string }} [params]
   */
  list(params = {}) {
    return apiRequest(`/admin/emails${buildQuery(params)}`, {
      method: 'GET',
    });
  },

  /**
   * @param {{ from?: string, to?: string }} [params]
   */
  stats(params = {}) {
    return apiRequest(`/admin/emails/stats${buildQuery(params)}`, {
      method: 'GET',
    });
  },

  /**
   * @param {string} id
   */
  detail(id) {
    return apiRequest(`/admin/emails/${encodeURIComponent(id)}`, {
      method: 'GET',
    });
  },
};
